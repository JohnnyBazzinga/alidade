// P-12.12 (Req 12.12 (d), added 2026-12-02): for every zoom factor in {1, 2, 4} and every tap on
// the visible image, the Ray offset of the tap equals the offset at 1× of the corresponding scene
// point, the point at distance d / z from the centre on the same ray from it, within 1e-9 rad.
//
// Generator domain: elements 200 to 1200 CSS px on each side; the 720 × 1280 source of the fixture
// calibration (70° diagonal), fitted by `cover` or `contain`; a tap anywhere on the part of the
// zoomed image that is inside the element (for `contain` the bars at 1× are not image, and at 4×
// they are mostly gone). It excludes a tap outside the image, which Requirement 5.4 refuses.

import fc from 'fast-check';
import { describe, it } from 'vitest';
import { propertyRuns } from '../test-support/fast-check-setup';
import { checkProperty, ErrorTracker } from '../test-support/property-report';
import { FIXTURE_CALIBRATION } from '../test-support/session-fixtures';
import { pointToRayOffset } from './image-geometry';
import { imageLayout } from './image-layout';

const SOURCE = { widthSourcePx: 720, heightSourcePx: 1280 };

describe('P-12.12 a tap at zoom z is the scene point at d / z at 1×', () => {
  it('holds within 1e-9 rad, for every factor, fit and tap on the visible image', () => {
    const tracker = new ErrorTracker();
    checkProperty(
      'P-12.12',
      fc.property(
        fc.integer({ min: 200, max: 1200 }),
        fc.integer({ min: 200, max: 1200 }),
        fc.constantFrom('cover', 'contain'),
        fc.constantFrom(1, 2, 4),
        fc.double({ min: 0, max: 1, noNaN: true }),
        fc.double({ min: 0, max: 1, noNaN: true }),
        (widthPx, heightPx, fit, zoomFactor, u, v) => {
          const element = { widthPx, heightPx };
          const zoomed = imageLayout(SOURCE, element, fit, zoomFactor);
          const plain = imageLayout(SOURCE, element, fit, 1);
          if (!zoomed.ok || !plain.ok) return false;
          const l = zoomed.value;
          const x0 = Math.max(0, l.leftPx);
          const x1 = Math.min(widthPx, l.leftPx + l.displayedWidthPx);
          const y0 = Math.max(0, l.topPx);
          const y1 = Math.min(heightPx, l.topPx + l.displayedHeightPx);
          const p = { xPx: x0 + u * (x1 - x0), yPx: y0 + v * (y1 - y0) };
          const cx = widthPx / 2;
          const cy = heightPx / 2;
          const scenePoint = {
            xPx: cx + (p.xPx - cx) / zoomFactor,
            yPx: cy + (p.yPx - cy) / zoomFactor,
          };
          const got = pointToRayOffset(l, FIXTURE_CALIBRATION, p);
          const want = pointToRayOffset(plain.value, FIXTURE_CALIBRATION, scenePoint);
          if (!got.ok || !want.ok) return false;
          const error = Math.max(
            Math.abs(got.value.rightRad - want.value.rightRad),
            Math.abs(got.value.upRad - want.value.upRad),
          );
          tracker.record('offset error [rad]', error, '1e-9', `z=${zoomFactor} ${fit}`);
          return error <= 1e-9;
        },
      ),
      tracker,
      { numRuns: propertyRuns() },
    );
  });
});
