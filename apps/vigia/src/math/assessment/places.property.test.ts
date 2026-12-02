// P-6.16: the places of a set of sightings do not depend on the order of the set (Req 6.16).
// P-6.17: the repeat disagreement does not depend on the order either (Req 6.17).
// Generator domain: 0 to 8 observers within 200 m east and north of 30° N, 40° W in steps of 0.1 m
// (no subnormal offsets: `destinationPosition` is not asked for a distance of 1e-300 m), azimuths in
// [0, 2π), position accuracies in [0, 30] m. It excludes every position near a pole.

import fc from 'fast-check';
import { describe, it } from 'vitest';
import { PLACE_FLOOR_M } from '../../defaults';
import { bearingOf, offsetFromOrigin } from '../../test-support/incident-fixtures';
import { placesOf, repeatDisagreement } from './places';

const bearingArb = fc
  .record({
    eastM: fc.integer({ min: -2000, max: 2000 }).map((n) => n / 10 + 0),
    northM: fc.integer({ min: -2000, max: 2000 }).map((n) => n / 10 + 0),
    azimuthRad: fc.double({ min: 0, max: 2 * Math.PI - 1e-9, noNaN: true }),
    positionAccuracyM: fc.double({ min: 0, max: 30, noNaN: true }),
  })
  .map((p) => bearingOf(1, { observer: offsetFromOrigin(p.eastM, p.northM), ...p }));

const listArb = fc.array(bearingArb, { minLength: 0, maxLength: 8 });

describe('places properties', () => {
  // P-6.16 (Req 6.16): the sizes of the places are the same for any order of the sightings.
  it('the groups do not depend on the order of the sightings', () => {
    fc.assert(
      fc.property(listArb, fc.integer({ min: 0, max: 1000 }), (list, shift) => {
        const k = list.length === 0 ? 0 : shift % list.length;
        const rotated = [...list.slice(k), ...list.slice(0, k)].reverse();
        const sizes = (l: typeof list) =>
          placesOf(l, PLACE_FLOOR_M)
            .map((g) => g.length)
            .sort((a, b) => a - b)
            .join(',');
        return sizes(list) === sizes(rotated);
      }),
      { numRuns: 500, seed: 20261202 },
    );
  });

  // P-6.17 (Req 6.17): the largest difference is the same for any order.
  it('the repeat disagreement does not depend on the order of the sightings', () => {
    fc.assert(
      fc.property(listArb, (list) => {
        const a = repeatDisagreement(list, PLACE_FLOOR_M)?.differenceRad ?? null;
        const b = repeatDisagreement([...list].reverse(), PLACE_FLOOR_M)?.differenceRad ?? null;
        return a === b || (a !== null && b !== null && Math.abs(a - b) < 1e-12);
      }),
      { numRuns: 500, seed: 20261202 },
    );
  });
});
