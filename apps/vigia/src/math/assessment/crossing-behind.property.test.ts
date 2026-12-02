// P-6.13: swapping two sightings never changes the verdict on where they cross (Req 6.13).
// Generator domain: observers within 5 000 m east and north of 30° N, 40° W; azimuths in
// [0°, 360°); position accuracy in [0, 50] m. It excludes every position near a pole.

import fc from 'fast-check';
import { describe, it } from 'vitest';
import { bearingOf, offsetFromOrigin } from '../../test-support/incident-fixtures';
import { crossingOfPair } from './crossing-behind';

const sightingArb = fc.record({
  eastM: fc.double({ min: -5000, max: 5000, noNaN: true }),
  northM: fc.double({ min: -5000, max: 5000, noNaN: true }),
  azimuthRad: fc.double({ min: 0, max: 2 * Math.PI - 1e-9, noNaN: true }),
  positionAccuracyM: fc.double({ min: 0, max: 50, noNaN: true }),
});

describe('crossingOfPair properties', () => {
  // P-6.13 (Req 6.13): the verdict does not depend on the order of the two sightings.
  it('swapping the two sightings never changes the verdict', () => {
    fc.assert(
      fc.property(sightingArb, sightingArb, (p, q) => {
        const a = bearingOf(1, { observer: offsetFromOrigin(p.eastM, p.northM), ...p });
        const b = bearingOf(2, { observer: offsetFromOrigin(q.eastM, q.northM), ...q });
        return crossingOfPair(a, b) === crossingOfPair(b, a);
      }),
      { numRuns: 500, seed: 20261202 },
    );
  });
});
