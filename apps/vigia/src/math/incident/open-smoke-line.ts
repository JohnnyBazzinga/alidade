// The line under the question after a capture (Req 4.15, 2026-12-01): which smoke "the same smoke"
// would add to. The direction is that of the smoke's newest Sighting, the age is that of the same
// one, and the received ones are counted apart. Pure.

import { ageText } from '../civil-time';
import { directionText } from '../fix/format';
import type { Incident, SightingEntry } from './incident-state';

/**
 * "The smoke open now: toward 345.1° true, 2 sightings, the last 3 min ago (1 received)", or `null`
 * for a smoke with no Sighting (there is nothing to name) or whose newest Sighting has a direction
 * that cannot be written.
 */
export function openSmokeLine(incident: Incident, nowUtcMs: number): string | null {
  let newest: SightingEntry | null = null;
  for (const entry of incident.entries) {
    if (newest === null || entry.sighting.bearing.timeUtcMs >= newest.sighting.bearing.timeUtcMs) {
      newest = entry;
    }
  }
  if (newest === null) return null;
  const { azimuthRad, azimuthSigmaRad, timeUtcMs } = newest.sighting.bearing;
  const direction = directionText(azimuthRad, azimuthSigmaRad);
  if (!direction.ok) return null;
  const count = incident.entries.length;
  const receivedCount = incident.entries.filter((e) => e.sighting.origin === 'received').length;
  const counted = `${count} ${count === 1 ? 'sighting' : 'sightings'}`;
  const azimuthText = direction.value.split(' ± ')[0] ?? direction.value;
  const received = receivedCount > 0 ? ` (${receivedCount} received)` : '';
  return `The smoke open now: toward ${azimuthText} true, ${counted}, the last ${ageText(nowUtcMs - timeUtcMs)}${received}`;
}
