// Where two sightings cross: in front of both observers, or behind them (Req 6.13).
//
// Two lines of sight that both point away from the place where they cross cannot be sightings of
// one target. The cause is nearly always a compass that was off when the sightings were taken, not
// the place of the observers, so the app says so (design §7.6). This is a pure test of geometry on
// the Local plane of the first observer; it computes no Fix and no ellipse (Req 1.6).

import {
  angularDifference,
  POOR_GEOMETRY_CROSSING_RAD,
  projectToLocalPlane,
  type Bearing,
} from '@alidade/core';

/**
 * - `forward`: the lines cross in front of at least one observer.
 * - `behind`: the lines cross behind both observers.
 * - `parallel`: the lines cross at less than Core's poor-geometry limit; the crossing is not judged.
 * - `same_place`: the observers are within their combined position uncertainty; not judged.
 * - `unknown`: a position could not be projected; not judged.
 */
export type CrossingVerdict = 'forward' | 'behind' | 'parallel' | 'same_place' | 'unknown';

export interface SignedRanges {
  /** From the first observer along its line to the crossing; negative when behind. */
  readonly fromFirstM: number;
  readonly fromSecondM: number;
}

/**
 * The signed ranges from each observer to the crossing of the two lines, or `null` when the lines
 * are parallel to rounding or a position cannot be projected.
 */
export function signedRangesM(first: Bearing, second: Bearing): SignedRanges | null {
  const projected = projectToLocalPlane(first.observer, second.observer);
  if (!projected.ok) return null;
  const dxM = projected.value.eastM;
  const dyM = projected.value.northM;
  const ax = Math.sin(first.azimuthRad);
  const ay = Math.cos(first.azimuthRad);
  const bx = Math.sin(second.azimuthRad);
  const by = Math.cos(second.azimuthRad);
  const determinant = ax * by - ay * bx;
  if (Math.abs(determinant) < 1e-12) return null;
  const fromFirstM = (dxM * by - dyM * bx) / determinant;
  const fromSecondM = (dxM * ay - dyM * ax) / determinant;
  if (!Number.isFinite(fromFirstM) || !Number.isFinite(fromSecondM)) return null;
  return { fromFirstM, fromSecondM };
}

/** The 1-sigma distance between two observers' positions: the combined position uncertainty. */
function combinedPositionSigmaM(first: Bearing, second: Bearing): number {
  return Math.hypot(first.positionAccuracyM, second.positionAccuracyM);
}

/** The acute angle between two lines of sight, in [0, π/2]. */
function crossingAngleRad(first: Bearing, second: Bearing): number | null {
  const difference = angularDifference(first.azimuthRad, second.azimuthRad);
  if (!difference.ok) return null;
  const differenceRad = Math.abs(difference.value);
  return Math.min(differenceRad, Math.PI - differenceRad);
}

/**
 * Where the lines of two sightings cross. The verdict does not depend on the order of the two
 * (Req 6.13). The limit for "nearly parallel" is Core's `POOR_GEOMETRY_CROSSING_RAD`, not a new one.
 */
export function crossingOfPair(first: Bearing, second: Bearing): CrossingVerdict {
  const projected = projectToLocalPlane(first.observer, second.observer);
  if (!projected.ok) return 'unknown';
  const separationM = Math.hypot(projected.value.eastM, projected.value.northM);
  if (separationM <= combinedPositionSigmaM(first, second)) return 'same_place';
  const crossingRad = crossingAngleRad(first, second);
  if (crossingRad === null) return 'unknown';
  if (crossingRad < POOR_GEOMETRY_CROSSING_RAD) return 'parallel';
  const ranges = signedRangesM(first, second);
  if (ranges === null) return 'unknown';
  return ranges.fromFirstM < 0 && ranges.fromSecondM < 0 ? 'behind' : 'forward';
}
