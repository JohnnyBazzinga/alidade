// "Sight it from here": the distances from where the other person stood and from their line of
// sight, in words (Req 4.22, design §7.10). It uses no ellipse and no solve: two positions and an
// azimuth, on the Local plane of the other observer.

import {
  greatCircleDistanceM,
  projectToLocalPlane,
  type Bearing,
  type Position,
} from '@alidade/core';
import { lengthTextNearest } from './format';

/**
 * Under this distance to the side of the other person's line the geometry is poor whatever the
 * smoke's distance: a third of 600 m, which is twice the nearest the advice ever asks anyone to
 * stand to the smoke (`ADVICE_MIN_DISTANCE_M`). Unit: m. Basis: the lead's instruction of 2026-12-02,
 * after the field test, applying the rule "a third of the smoke's distance or more" (Req 7.4).
 */
export const SIDEWAYS_MIN_M = 200;

const MOVE_FARTHER =
  'Move farther to the side: about a third of the smoke\u2019s distance or more.';

/**
 * The line for "Sight it from here" when this phone's `own` position and the `received` sighting
 * are known: how far this phone is from where they stood, and how far to the side of their line.
 * `null` when a number cannot be used (the caller keeps its fixed line).
 */
export function sightFromHereLine(own: Position, received: Bearing): string | null {
  const distance = greatCircleDistanceM(received.observer, own);
  const projected = projectToLocalPlane(received.observer, own);
  if (!distance.ok || !projected.ok) return null;
  const sidewaysM = Math.abs(
    projected.value.eastM * Math.cos(received.azimuthRad) -
      projected.value.northM * Math.sin(received.azimuthRad),
  );
  const distanceText = lengthTextNearest(distance.value);
  const sidewaysText = lengthTextNearest(sidewaysM);
  if (!distanceText.ok || !sidewaysText.ok) return null;
  const line = `You are ${distanceText.value} from where they stood, ${sidewaysText.value} to the side of their line.`;
  return sidewaysM < SIDEWAYS_MIN_M ? `${line} ${MOVE_FARTHER}` : line;
}
