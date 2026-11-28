import { wrapPi } from '@alidade/core';
import fc from 'fast-check';
import { describe, expect, it } from 'vitest';
import { DIAL_RESERVE_PX } from '../components/dial';
import { cappedRuns } from '../test-support/fast-check-setup';
import { checkProperty, ErrorTracker } from '../test-support/property-report';
import { bezelTurnDeg, dialLensSidePx } from './dial';
import type { LiveAzimuth } from './session/session';

const TWO_PI = 2 * Math.PI;
const RESERVES: readonly number[] = [
  DIAL_RESERVE_PX.live,
  DIAL_RESERVE_PX.prompt,
  DIAL_RESERVE_PX.frozen,
];

/**
 * Domain: an azimuth in [0, 2π), the ends drawn (0 and the largest double below 2π) one draw in
 * eight; one draw in eight a non-finite azimuth (NaN, ±Infinity); and a north of the three kinds.
 * Excludes: nothing else; failed readings are not LiveAzimuth values and are the caller's `null`.
 */
const azimuthCase: fc.Arbitrary<{ north: LiveAzimuth['northReference']; azimuthRad: number }> =
  fc.record({
    north: fc.constantFrom('true', 'magnetic', 'relative'),
    azimuthRad: fc.oneof(
      { weight: 5, arbitrary: fc.double({ min: 0, max: TWO_PI, noNaN: true, maxExcluded: true }) },
      { weight: 1, arbitrary: fc.constantFrom(0, TWO_PI - Number.EPSILON * 4) },
      { weight: 1, arbitrary: fc.constantFrom(Number.NaN, Infinity, -Infinity) },
    ),
  });

// P-22.1 (Req 22.18 (a)): on a true or magnetic north the bezel turns by minus the azimuth in
// degrees within 1e-9, and its north tick, the point (0, -1) turned by that angle about the
// centre, lies at the screen angle -azimuth within 1e-9 rad, wrapped; on a Relative north, with no
// azimuth or a non-finite one, the turn is null.
describe('P-22.1 bezelTurnDeg', () => {
  it('turns by minus the azimuth on a true or magnetic north, and not at all otherwise', () => {
    const tracker = new ErrorTracker();
    checkProperty(
      'P-22.1',
      fc.property(azimuthCase, ({ north, azimuthRad }) => {
        const turnDeg = bezelTurnDeg({ northReference: north, azimuthRad });
        if (north === 'relative' || !Number.isFinite(azimuthRad)) return turnDeg === null;
        if (turnDeg === null) return false;
        const expectedDeg = -(azimuthRad * 180) / Math.PI;
        tracker.record('turn |turnDeg + azimuthDeg|', Math.abs(turnDeg - expectedDeg), '1e-9');
        // The screen has y down; a clockwise turn by t takes (x, y) to
        // (x cos t - y sin t, x sin t + y cos t). The tick starts at (0, -1), straight up.
        const t = (turnDeg * Math.PI) / 180;
        const x = Math.sin(t);
        const y = -Math.cos(t);
        // Screen angle clockwise from up: atan2(x, -y). North lies at -azimuth.
        const tickRad = Math.atan2(x, -y);
        const wrapped = wrapPi(tickRad + azimuthRad);
        const errRad = wrapped.ok ? Math.abs(wrapped.value) : Number.NaN;
        tracker.record('tick |wrapPi(tick + azimuth)|', errRad, '1e-9');
        return Math.abs(turnDeg - expectedDeg) <= 1e-9 && errRad <= 1e-9;
      }),
      tracker,
      { numRuns: cappedRuns(10_000) },
    );
  });

  it('gives null for no azimuth', () => {
    expect(bezelTurnDeg(null)).toBeNull();
  });
});

/**
 * Domain: width in [200, 4096] and height in [300, 4096] CSS px, the ends drawn one draw in four
 * each; a reserve from DIAL_RESERVE_PX; a second width and height at least as large (the first
 * plus a non-negative step, up to the same upper bounds, 0 drawn). Excludes: a non-finite or
 * negative input (examples of their own).
 */
const lensCase = fc
  .record({
    widthPx: fc.oneof(
      { weight: 3, arbitrary: fc.double({ min: 200, max: 4096, noNaN: true }) },
      { weight: 1, arbitrary: fc.constantFrom(200, 4096) },
    ),
    heightPx: fc.oneof(
      { weight: 3, arbitrary: fc.double({ min: 300, max: 4096, noNaN: true }) },
      { weight: 1, arbitrary: fc.constantFrom(300, 4096) },
    ),
    reservePx: fc.constantFrom(...RESERVES),
    stepWidth: fc.double({ min: 0, max: 1, noNaN: true }),
    stepHeight: fc.double({ min: 0, max: 1, noNaN: true }),
    otherReservePx: fc.constantFrom(...RESERVES),
  })
  .map((c) => ({
    ...c,
    widerPx: c.widthPx + c.stepWidth * (4096 - c.widthPx),
    tallerPx: c.heightPx + c.stepHeight * (4096 - c.heightPx),
  }));

function side(widthPx: number, heightPx: number, reservePx: number): number {
  const result = dialLensSidePx(widthPx, heightPx, reservePx);
  return result.ok ? result.value : Number.NaN;
}

// P-22.2 (Req 22.17): the lens's side lies in [min(width - 40, 160), 350], equals
// min(width - 40, 350, max(160, height - reserve)), does not decrease when the width or the height
// grows, and does not grow with the reserve.
describe('P-22.2 dialLensSidePx', () => {
  it('is bounded, equal to the formula, monotone in the viewport and anti-monotone in the reserve', () => {
    checkProperty(
      'P-22.2',
      fc.property(lensCase, (c) => {
        const s = side(c.widthPx, c.heightPx, c.reservePx);
        const formula = Math.min(c.widthPx - 40, 350, Math.max(160, c.heightPx - c.reservePx));
        const low = Math.min(c.widthPx - 40, 160);
        const reserveOrdered = c.reservePx <= c.otherReservePx;
        const smallR = reserveOrdered ? c.reservePx : c.otherReservePx;
        const largeR = reserveOrdered ? c.otherReservePx : c.reservePx;
        return (
          s >= low &&
          s <= 350 &&
          Math.abs(s - formula) <= 1e-9 &&
          side(c.widerPx, c.heightPx, c.reservePx) >= s &&
          side(c.widthPx, c.tallerPx, c.reservePx) >= s &&
          side(c.widthPx, c.heightPx, largeR) <= side(c.widthPx, c.heightPx, smallR)
        );
      }),
      new ErrorTracker(),
      { numRuns: cappedRuns(10_000) },
    );
  });

  it('names the field for a non-finite or negative input', () => {
    expect(dialLensSidePx(Number.NaN, 800, 380)).toMatchObject({
      ok: false,
      reason: 'invalid_number',
      field: 'viewportWidthPx',
    });
    expect(dialLensSidePx(390, -1, 380)).toMatchObject({
      ok: false,
      reason: 'invalid_number',
      field: 'viewportHeightPx',
    });
    expect(dialLensSidePx(390, 800, Infinity)).toMatchObject({
      ok: false,
      reason: 'invalid_number',
      field: 'reservePx',
    });
  });
});
