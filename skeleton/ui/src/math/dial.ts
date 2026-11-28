// The dial's arithmetic (Req 22.17, 22.18 (a)), pure so that its properties run in the `math`
// project: the bezel's turn and the lens's side. `components/dial.tsx` draws them.

import { err, ok, type UiResult } from '../result';
import { toDeg } from './degrees';
import type { LiveAzimuth } from './session/session';

/** The lens's side at most, in CSS px: the design's 350 at 390 wide; and at least. */
export const DIAL_LENS_MAX_PX = 350;
export const DIAL_LENS_MIN_PX = 160;
/** The space the page keeps at each side of the lens, in CSS px (`100vw - 40px`). */
export const DIAL_SIDE_MARGIN_PX = 40;

/**
 * The bezel's turn in degrees, clockwise on the screen: minus the azimuth, so that the north tick
 * lies at the screen angle `-azimuth`. `null` on a Relative north (none is known), with no azimuth,
 * or with a non-finite one.
 */
export function bezelTurnDeg(azimuth: LiveAzimuth | null): number | null {
  if (azimuth === null || azimuth.northReference === 'relative') return null;
  if (!Number.isFinite(azimuth.azimuthRad)) return null;
  return -toDeg(azimuth.azimuthRad);
}

/**
 * The lens's side in CSS px: `min(width - 40, 350, max(160, height - reserve))`, the number that
 * `dialLensSize` writes as CSS. `invalid_number` naming the first field that is not finite and
 * non-negative.
 */
export function dialLensSidePx(
  viewportWidthPx: number,
  viewportHeightPx: number,
  reservePx: number,
): UiResult<number> {
  const fields: readonly (readonly [string, number])[] = [
    ['viewportWidthPx', viewportWidthPx],
    ['viewportHeightPx', viewportHeightPx],
    ['reservePx', reservePx],
  ];
  for (const [field, value] of fields) {
    if (!Number.isFinite(value) || value < 0) return err('invalid_number', { field });
  }
  return ok(
    Math.min(
      viewportWidthPx - DIAL_SIDE_MARGIN_PX,
      DIAL_LENS_MAX_PX,
      Math.max(DIAL_LENS_MIN_PX, viewportHeightPx - reservePx),
    ),
  );
}
