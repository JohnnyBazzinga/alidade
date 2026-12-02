import { describe, expect, it } from 'vitest';
import { imageLayout } from './image-layout';

const SOURCE = { widthSourcePx: 720, heightSourcePx: 1280 };
const ELEMENT = { widthPx: 390, heightPx: 844 };

function near(a: number, b: number, tolerance = 1e-9): boolean {
  return Math.abs(a - b) <= tolerance;
}

describe('imageLayout (Req 5.1), 720 × 1280 source in a 390 × 844 element, by hand', () => {
  it('cover: scale 844/1280 = 0.659375, 474.75 × 844, left -42.375', () => {
    const result = imageLayout(SOURCE, ELEMENT, 'cover');
    expect(result.ok).toBe(true);
    if (!result.ok) return;
    const l = result.value;
    expect(near(l.scalePxPerSourcePx, 0.659375)).toBe(true);
    expect(near(l.displayedWidthPx, 474.75)).toBe(true);
    expect(near(l.displayedHeightPx, 844)).toBe(true);
    expect(near(l.leftPx, -42.375)).toBe(true);
    expect(near(l.topPx, 0)).toBe(true);
    expect(l.fit).toBe('cover');
  });

  it('contain: scale 390/720 = 0.541666…, 390 × 693.333…, top 75.333…', () => {
    const result = imageLayout(SOURCE, ELEMENT, 'contain');
    expect(result.ok).toBe(true);
    if (!result.ok) return;
    const l = result.value;
    expect(near(l.scalePxPerSourcePx, 390 / 720)).toBe(true);
    expect(near(l.displayedWidthPx, 390)).toBe(true);
    expect(near(l.displayedHeightPx, 1280 * (390 / 720))).toBe(true);
    expect(near(l.leftPx, 0)).toBe(true);
    expect(near(l.topPx, (844 - 1280 * (390 / 720)) / 2)).toBe(true);
    expect(near(l.topPx, 75.33333333333333)).toBe(true);
  });

  it('puts the centre of the source at the centre of the element', () => {
    for (const fit of ['cover', 'contain'] as const) {
      const result = imageLayout(SOURCE, ELEMENT, fit);
      if (!result.ok) throw new Error('layout');
      const l = result.value;
      expect(near(l.leftPx + l.displayedWidthPx / 2, 195)).toBe(true);
      expect(near(l.topPx + l.displayedHeightPx / 2, 422)).toBe(true);
    }
  });

  it('names each size that is NaN, infinite or not positive', () => {
    const cases: [object, object, string][] = [
      [{ ...SOURCE, widthSourcePx: Number.NaN }, ELEMENT, 'sourceWidthSourcePx'],
      [{ ...SOURCE, heightSourcePx: 0 }, ELEMENT, 'sourceHeightSourcePx'],
      [SOURCE, { ...ELEMENT, widthPx: -1 }, 'elementWidthPx'],
      [SOURCE, { ...ELEMENT, heightPx: Infinity }, 'elementHeightPx'],
    ];
    for (const [source, element, field] of cases) {
      expect(imageLayout(source as typeof SOURCE, element as typeof ELEMENT, 'cover')).toEqual({
        ok: false,
        reason: 'invalid_number',
        field,
      });
    }
    expect(imageLayout(SOURCE, ELEMENT, 'stretch' as 'cover')).toEqual({
      ok: false,
      reason: 'invalid_number',
      field: 'fit',
    });
  });

  it('fails instead of returning an infinite scale', () => {
    const result = imageLayout(
      { widthSourcePx: Number.MIN_VALUE, heightSourcePx: Number.MIN_VALUE },
      { widthPx: Number.MAX_VALUE, heightPx: Number.MAX_VALUE },
      'cover',
    );
    expect(result.ok).toBe(false);
  });
});

// Req 12.12 (d), added 2026-12-02: the zoom is applied once, here, and a tap at distance d from the
// centre at factor z is the scene point at distance d / z at 1×.
describe('imageLayout with a zoom factor (Req 12.12)', () => {
  it('multiplies the displayed size by the factor about the centre, and says which factor', () => {
    const one = imageLayout(SOURCE, ELEMENT, 'cover', 1);
    const four = imageLayout(SOURCE, ELEMENT, 'cover', 4);
    if (!one.ok || !four.ok) throw new Error('layout');
    expect(four.value.zoomFactor).toBe(4);
    expect(one.value.zoomFactor).toBe(1);
    expect(near(four.value.displayedWidthPx, 4 * one.value.displayedWidthPx)).toBe(true);
    expect(near(four.value.displayedHeightPx, 4 * one.value.displayedHeightPx)).toBe(true);
    expect(near(four.value.scalePxPerSourcePx, 4 * one.value.scalePxPerSourcePx)).toBe(true);
    // The centre of the image stays at the centre of the element.
    expect(near(four.value.leftPx + four.value.displayedWidthPx / 2, 390 / 2)).toBe(true);
    expect(near(four.value.topPx + four.value.displayedHeightPx / 2, 844 / 2)).toBe(true);
  });

  it('is 1× when no factor is given', () => {
    const made = imageLayout(SOURCE, ELEMENT, 'cover');
    expect(made.ok && made.value.zoomFactor).toBe(1);
  });

  it.each([0, -2, Number.NaN, Number.POSITIVE_INFINITY])('refuses the factor %s', (factor) => {
    const made = imageLayout(SOURCE, ELEMENT, 'cover', factor);
    expect(made).toMatchObject({ ok: false, reason: 'invalid_number', field: 'zoomFactor' });
  });
});
