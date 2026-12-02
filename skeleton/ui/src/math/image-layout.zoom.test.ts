// Req 12.12 (d) (added 2026-12-02): a tap on the zoomed image is the scene point it covers. These
// are the example that fails without the zoom in the layout, by hand, and the cases of the
// field-of-view ends. The property is in `image-layout.zoom.property.test.ts`.

import { describe, expect, it } from 'vitest';
import { fromDeg } from './degrees';
import { pointToRayOffset } from './image-geometry';
import { imageLayout } from './image-layout';
import { FIXTURE_CALIBRATION } from '../test-support/session-fixtures';

const SOURCE = { widthSourcePx: 720, heightSourcePx: 1280 };
const ELEMENT = { widthPx: 390, heightPx: 844 };

function offsetAt(zoomFactor: number, xPx: number, yPx: number) {
  const layout = imageLayout(SOURCE, ELEMENT, 'cover', zoomFactor);
  if (!layout.ok) throw new Error(layout.reason);
  const offset = pointToRayOffset(layout.value, FIXTURE_CALIBRATION, { xPx, yPx });
  if (!offset.ok) throw new Error(offset.reason);
  return offset.value;
}

describe('a tap at distance d at zoom z is the scene point at d / z at 1×', () => {
  const cx = 390 / 2;
  const cy = 844 / 2;

  it.each([2, 4])(
    'x%i: the point 100 px right of the centre is the point 100 / z px right at 1×',
    (z) => {
      const zoomed = offsetAt(z, cx + 100, cy);
      const plain = offsetAt(1, cx + 100 / z, cy);
      expect(Math.abs(zoomed.rightRad - plain.rightRad)).toBeLessThan(1e-9);
      expect(Math.abs(zoomed.upRad - plain.upRad)).toBeLessThan(1e-9);
      // And it is not the point 100 px right at 1×, which is what the layout gave before the zoom.
      expect(Math.abs(zoomed.rightRad - offsetAt(1, cx + 100, cy).rightRad)).toBeGreaterThan(1e-3);
    },
  );

  it('the centre is the same ray at every factor', () => {
    for (const z of [1, 2, 4]) {
      const offset = offsetAt(z, cx, cy);
      expect(Math.abs(offset.rightRad)).toBeLessThan(1e-12);
      expect(Math.abs(offset.upRad)).toBeLessThan(1e-12);
    }
  });

  it('by hand: at 4× a tap 100 px up is atan(25 / F), with F the focal length at 1×', () => {
    // The 70° diagonal of the displayed 474.75 × 844 px image gives F at 1×.
    const f1 = Math.hypot(474.75, 844) / 2 / Math.tan(fromDeg(70) / 2);
    const four = offsetAt(4, cx, cy - 100);
    expect(Math.abs(four.upRad - Math.atan(25 / f1))).toBeLessThan(1e-9);
  });
});
