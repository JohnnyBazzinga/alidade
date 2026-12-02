// Where two sightings cross, in front of or behind their observers (Req 6.13, 6.14; 2026-12-02,
// after the field test of 2026-12-01). Synthetic places only: offsets in metres from 30° N, 40° W.

import type { Bearing } from '@alidade/core';
import { describe, expect, it } from 'vitest';
import { bearingOf, offsetFromOrigin } from '../../test-support/incident-fixtures';
import { pointingAt } from '../../test-support/geometry-fixtures';
import { crossingOfPair, signedRangesM } from './crossing-behind';

const deg = (d: number) => (d * Math.PI) / 180;
const at = (n: number, eastM: number, northM: number, azimuthDeg: number, change = {}): Bearing =>
  bearingOf(n, {
    observer: offsetFromOrigin(eastM, northM),
    azimuthRad: deg(azimuthDeg),
    ...change,
  });

describe('crossingOfPair (Req 6.13)', () => {
  it('forward: two observers that both aim at one target cross in front of both', () => {
    const target = offsetFromOrigin(0, 3000);
    const a = pointingAt('a', offsetFromOrigin(-800, 0), target);
    const b = pointingAt('b', offsetFromOrigin(800, 0), target);
    expect(crossingOfPair(a, b)).toBe('forward');
    const ranges = signedRangesM(a, b);
    expect(ranges).not.toBeNull();
    expect(ranges?.fromFirstM).toBeGreaterThan(3000);
    expect(ranges?.fromSecondM).toBeGreaterThan(3000);
  });

  it('behind: the field case, A at the origin with 176.9° and B 103 m east, 64.5 m north with 143.4°', () => {
    const a = at(1, 0, 0, 176.9);
    const b = at(2, 103, 64.5, 143.4);
    expect(crossingOfPair(a, b)).toBe('behind');
    // The analysis of the recordings: the lines meet about 220 m behind A (219.5 m on the sphere) and 193 m behind B.
    const ranges = signedRangesM(a, b);
    expect(ranges?.fromFirstM).toBeCloseTo(-219.5, 0);
    expect(ranges?.fromSecondM).toBeCloseTo(-193, -1);
  });

  it('behind: the verdict is the same for the second sighting of the field case, 146.0°', () => {
    expect(crossingOfPair(at(1, 0, 0, 176.9), at(2, 103, 64.5, 146.0))).toBe('behind');
  });

  it('a crossing behind one observer only is not "behind": it is forward for the other', () => {
    // A looks south, B is 300 m east and 500 m south of A and looks east-south-east: the lines meet
    // 327 m south of A (ahead of A) and 346 m behind B: signed ranges (+, -) are not both negative.
    const a = at(1, 0, 0, 180);
    const b = at(2, 300, -500, 120);
    const ranges = signedRangesM(a, b);
    expect(ranges?.fromFirstM).toBeGreaterThan(0);
    expect(ranges?.fromSecondM).toBeLessThan(0);
    expect(crossingOfPair(a, b)).toBe('forward');
  });

  it('near parallel: lines under the poor-geometry limit of 20° are not judged', () => {
    // 10° apart, 300 m apart: they meet far away, in front or behind.
    expect(crossingOfPair(at(1, 0, 0, 180), at(2, 300, 0, 190))).toBe('parallel');
    expect(crossingOfPair(at(1, 0, 0, 180), at(2, 300, 0, 170))).toBe('parallel');
  });

  it('opposite directions on near the same line count as parallel, not as a crossing', () => {
    expect(crossingOfPair(at(1, 0, 0, 0), at(2, 0, 400, 185))).toBe('parallel');
  });

  it('one place: observers within their combined position uncertainty are not judged', () => {
    // 8 m and 8 m: combined 11.3 m. 5 m apart, with directions 40° apart.
    expect(crossingOfPair(at(1, 0, 0, 176.9), at(2, 3, 4, 143.4))).toBe('same_place');
    // Just beyond the combined uncertainty the pair is judged.
    expect(crossingOfPair(at(1, 0, 0, 176.9), at(2, 103, 64.5, 143.4))).toBe('behind');
  });

  it('one place: the position accuracy of both counts', () => {
    const wide = { positionAccuracyM: 100 };
    expect(crossingOfPair(at(1, 0, 0, 176.9, wide), at(2, 103, 64.5, 143.4, wide))).toBe(
      'same_place',
    );
  });

  it('swapping the two sightings keeps the verdict (cases above)', () => {
    const pairs: readonly (readonly [Bearing, Bearing])[] = [
      [at(1, 0, 0, 176.9), at(2, 103, 64.5, 143.4)],
      [at(1, 0, 0, 180), at(2, 300, -500, 120)],
      [at(1, 0, 0, 180), at(2, 300, 0, 190)],
      [at(1, 0, 0, 176.9), at(2, 3, 4, 143.4)],
      [at(1, -800, 0, 20), at(2, 800, 0, 340)],
    ];
    for (const [a, b] of pairs) expect(crossingOfPair(b, a)).toBe(crossingOfPair(a, b));
  });
});
