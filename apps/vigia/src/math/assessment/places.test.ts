// Places, and sightings from one place that disagree (Req 6.16, 6.17, 6.18; 2026-12-02). Synthetic
// places only: offsets in metres from 30° N, 40° W.

import type { Bearing } from '@alidade/core';
import { describe, expect, it } from 'vitest';
import { PLACE_FLOOR_M } from '../../defaults';
import { bearingOf, offsetFromOrigin } from '../../test-support/incident-fixtures';
import { placesOf, repeatDisagreement, repeatDisagreementText } from './places';

const deg = (d: number) => (d * Math.PI) / 180;
const at = (
  n: number,
  eastM: number,
  northM: number,
  azimuthDeg = 90,
  change: Partial<Bearing> = {},
) =>
  bearingOf(n, {
    observer: offsetFromOrigin(eastM, northM),
    azimuthRad: deg(azimuthDeg),
    ...change,
  });

describe('placesOf (Req 6.16)', () => {
  it('counts one place for sightings within the floor of 15 m, and two for 20 m', () => {
    expect(PLACE_FLOOR_M).toBe(15);
    expect(placesOf([at(1, 0, 0), at(2, 10, 0)], PLACE_FLOOR_M)).toHaveLength(1);
    expect(placesOf([at(1, 0, 0), at(2, 20, 0)], PLACE_FLOOR_M)).toHaveLength(2);
  });

  it('uses the combined position uncertainty when it is larger than the floor', () => {
    // 30 m accuracies: combined 42.4 m. 40 m apart is one place, 50 m apart is two.
    const wide = { positionAccuracyM: 30 };
    expect(placesOf([at(1, 0, 0, 90, wide), at(2, 40, 0, 90, wide)], PLACE_FLOOR_M)).toHaveLength(
      1,
    );
    expect(placesOf([at(1, 0, 0, 90, wide), at(2, 50, 0, 90, wide)], PLACE_FLOOR_M)).toHaveLength(
      2,
    );
  });

  it('the field case: five sightings at two places are two places', () => {
    const groups = placesOf(
      [at(1, 0, 0), at(2, 103, 64.5), at(3, 104, 65), at(4, 102, 64), at(5, 103, 63)],
      PLACE_FLOOR_M,
    );
    expect(groups.map((g) => g.length).sort()).toEqual([1, 4]);
  });

  it('links in a chain: A near B, B near C, A not near C is one place', () => {
    expect(placesOf([at(1, 0, 0), at(2, 12, 0), at(3, 24, 0)], PLACE_FLOOR_M)).toHaveLength(1);
  });

  it('the order of the sightings does not change the groups', () => {
    const list = [at(1, 0, 0), at(2, 500, 0), at(3, 5, 0), at(4, 505, 0), at(5, 1000, 0)];
    const sizes = (l: readonly Bearing[]) =>
      placesOf(l, PLACE_FLOOR_M)
        .map((g) => g.length)
        .sort();
    expect(sizes([...list].reverse())).toEqual(sizes(list));
    expect(sizes(list)).toEqual([1, 2, 2]);
  });

  it('no sighting: no place', () => {
    expect(placesOf([], PLACE_FLOOR_M)).toEqual([]);
  });
});

describe('repeatDisagreement (Req 6.17)', () => {
  const sigma = deg(2.1);
  const withSigma = { azimuthSigmaRad: sigma };

  it('finds two sightings from one place that differ by more than three combined sigmas (44°)', () => {
    const found = repeatDisagreement([at(1, 0, 0, 143.4), at(2, 3, 0, 187.4)], PLACE_FLOOR_M);
    expect(found).not.toBeNull();
    expect(found?.differenceRad).toBeCloseTo(deg(44), 6);
    expect(repeatDisagreementText(found?.differenceRad ?? 0)).toBe(
      'Two sightings from the same place differ by 44°: a compass changed between them. Hide the one you doubt.',
    );
  });

  it('the limit is three times the combined sigma: 3 · sqrt(2) · 2.1° = 8.91°', () => {
    const limitDeg = 3 * Math.SQRT2 * ((sigma * 180) / Math.PI);
    const pair = (secondDeg: number) => [
      at(1, 0, 0, 100, withSigma),
      at(2, 0, 0, secondDeg, withSigma),
    ];
    expect(repeatDisagreement(pair(100 + limitDeg - 0.05), PLACE_FLOOR_M)).toBeNull();
    expect(repeatDisagreement(pair(100 + limitDeg + 0.05), PLACE_FLOOR_M)).not.toBeNull();
  });

  it('takes the difference across north: 359° and 1° differ by 2°, not 358°', () => {
    expect(repeatDisagreement([at(1, 0, 0, 359), at(2, 0, 0, 1)], PLACE_FLOOR_M)).toBeNull();
  });

  it('says nothing for sightings at two places that differ a lot (the lines are meant to differ)', () => {
    expect(repeatDisagreement([at(1, 0, 0, 100), at(2, 500, 0, 190)], PLACE_FLOOR_M)).toBeNull();
  });

  it('names the pair that differs most when there are several', () => {
    const found = repeatDisagreement(
      [at(1, 0, 0, 100), at(2, 2, 0, 130), at(3, 4, 0, 170)],
      PLACE_FLOOR_M,
    );
    expect(found?.differenceRad).toBeCloseTo(deg(70), 6);
  });

  it('swapping the sightings does not change the difference', () => {
    const a = at(1, 0, 0, 100);
    const b = at(2, 2, 0, 150);
    expect(repeatDisagreement([b, a], PLACE_FLOOR_M)?.differenceRad).toBeCloseTo(
      repeatDisagreement([a, b], PLACE_FLOOR_M)?.differenceRad ?? Number.NaN,
      12,
    );
  });
});
