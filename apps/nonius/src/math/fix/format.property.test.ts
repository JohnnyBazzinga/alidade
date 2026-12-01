import fc from 'fast-check';
import { describe, expect, it } from 'vitest';
import { propertyRuns } from '../../test-support/fast-check-setup';
import { distanceText } from './format';

const METRES_PER_NAUTICAL_MILE = 1852;

/** The step of the rounding of Req 11.3 as amended 2026-12-01: 1 under 100 km, 10, then 100 from 1 000 km. */
const stepOf = (lengthM: number): number =>
  lengthM < 100_000 ? 1 : lengthM < 1_000_000 ? 10 : 100;

/**
 * Generator: distances in metres from 0 to 20 000 km (a half circumference of the sphere), drawn
 * on a logarithmic scale as well as uniformly, so that the metre and kilometre scales are met
 * as often as the thousands of kilometres. Not drawn: negative and non-finite lengths (an
 * example test of `format.test.ts` covers them).
 */
const distanceArb = fc.oneof(
  fc.double({ min: 0, max: 20_000_000, noNaN: true }),
  fc.double({ min: 0, max: 7, noNaN: true }).map((e) => 10 ** e),
);

const NUMBERS = /^(\d+) km \((\d+) nautical miles?\)$/;

describe('distanceText (Req 11.3)', () => {
  // P-11.3a: each printed number is within one step of the exact conversion into its own unit.
  it('prints each unit within one step of the exact conversion', () => {
    fc.assert(
      fc.property(distanceArb, (lengthM) => {
        const r = distanceText(lengthM);
        if (!r.ok) throw new Error(r.reason);
        const m = NUMBERS.exec(r.value);
        if (m === null) throw new Error(`unexpected words: ${r.value}`);
        const step = stepOf(lengthM);
        expect(Math.abs(Number(m[1]) - lengthM / 1000)).toBeLessThanOrEqual(step);
        expect(Math.abs(Number(m[2]) - lengthM / METRES_PER_NAUTICAL_MILE)).toBeLessThanOrEqual(
          step,
        );
      }),
      { numRuns: propertyRuns() },
    );
  });

  // P-11.3b: a distance that is not 0 never shows 0 in either unit; 0 shows 0 in both.
  it('never shows 0 for a distance that is not 0', () => {
    fc.assert(
      fc.property(distanceArb, (lengthM) => {
        const r = distanceText(lengthM);
        if (!r.ok) throw new Error(r.reason);
        const m = NUMBERS.exec(r.value);
        if (m === null) throw new Error(`unexpected words: ${r.value}`);
        if (lengthM > 0) {
          expect(Number(m[1])).toBeGreaterThan(0);
          expect(Number(m[2])).toBeGreaterThan(0);
        } else {
          expect([Number(m[1]), Number(m[2])]).toEqual([0, 0]);
        }
      }),
      { numRuns: propertyRuns() },
    );
  });
});
