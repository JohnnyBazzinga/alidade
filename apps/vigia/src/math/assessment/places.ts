// Places: the sightings that were taken at one spot, and two of them that disagree (Req 6.16 to
// 6.18). Pure geometry on the Bearings; no Fix, no solve, and Core's weighting is not changed:
// the repeats of one place still count as independent in the Fix, and the app says so in words.

import { angularDifference, greatCircleDistanceM, type Bearing } from '@alidade/core';

/** Whether two observers are at one place: within the larger of their combined position sigma and the floor. */
function samePlace(first: Bearing, second: Bearing, floorM: number): boolean {
  const distance = greatCircleDistanceM(first.observer, second.observer);
  if (!distance.ok) return false;
  const combinedSigmaM = Math.hypot(first.positionAccuracyM, second.positionAccuracyM);
  return distance.value <= Math.max(combinedSigmaM, floorM);
}

/**
 * The places of the Bearings: groups of Bearings linked by `samePlace`, transitively. The groups
 * are in the order of their first Bearing and keep the order of the input within each group.
 */
export function placesOf(
  bearings: readonly Bearing[],
  floorM: number,
): readonly (readonly Bearing[])[] {
  const groupOf: number[] = bearings.map((_, i) => i);
  const root = (i: number): number => {
    let r = i;
    while (groupOf[r] !== r) r = groupOf[r] ?? r;
    return r;
  };
  for (let i = 0; i < bearings.length; i += 1) {
    for (let j = i + 1; j < bearings.length; j += 1) {
      const a = bearings[i];
      const b = bearings[j];
      if (a !== undefined && b !== undefined && samePlace(a, b, floorM)) {
        const ri = root(i);
        const rj = root(j);
        if (ri !== rj) groupOf[Math.max(ri, rj)] = Math.min(ri, rj);
      }
    }
  }
  const groups = new Map<number, Bearing[]>();
  bearings.forEach((bearing, i) => {
    const r = root(i);
    groups.set(r, [...(groups.get(r) ?? []), bearing]);
  });
  return [...groups.values()];
}

export interface RepeatDisagreement {
  /** The size of the difference in azimuth, in radians, in [0, π]. */
  readonly differenceRad: number;
}

/**
 * The pair of Bearings from one place whose azimuths differ most, when that difference is more
 * than three times their combined 1-sigma (Req 6.17); `null` when no pair does. The difference is
 * `angularDifference`, never a subtraction. No Bearing is named as the wrong one.
 */
export function repeatDisagreement(
  bearings: readonly Bearing[],
  floorM: number,
): RepeatDisagreement | null {
  let worstRad: number | null = null;
  for (const group of placesOf(bearings, floorM)) {
    for (let i = 0; i < group.length; i += 1) {
      for (let j = i + 1; j < group.length; j += 1) {
        const a = group[i];
        const b = group[j];
        if (a === undefined || b === undefined) continue;
        const difference = angularDifference(a.azimuthRad, b.azimuthRad);
        if (!difference.ok) continue;
        const differenceRad = Math.abs(difference.value);
        const limitRad = 3 * Math.hypot(a.azimuthSigmaRad, b.azimuthSigmaRad);
        if (differenceRad > limitRad && (worstRad === null || differenceRad > worstRad)) {
          worstRad = differenceRad;
        }
      }
    }
  }
  return worstRad === null ? null : { differenceRad: worstRad };
}

/** The warning for `repeatDisagreement` (Req 6.17), with the whole degrees of the difference. */
export function repeatDisagreementText(differenceRad: number): string {
  const degrees = Number.isFinite(differenceRad) ? Math.round((differenceRad * 180) / Math.PI) : 0;
  return `Two sightings from the same place differ by ${degrees}°: a compass changed between them. Hide the one you doubt.`;
}

/** The line under the ellipse when a place holds more than one used Sighting (Req 6.18). */
export const REPEATS_SHARE_ERROR_TEXT =
  'Several sightings from one place share one compass error: the area may be larger than shown.';
