// Req 4.15 (added 2026-12-01): the line under the question that names the smoke the answer is
// about, "The smoke open now: toward 345.1° true, 2 sightings, the last 3 min ago (1 received)".

import { describe, expect, it } from 'vitest';
import { directionText } from '../fix/format';
import { NOW_UTC_MS } from '../../test-support/incident-fixtures';
import { postsIncident } from '../../test-support/geometry-fixtures';
import { openSmokeLine } from './open-smoke-line';
import type { Incident } from './incident-state';

const received = (incident: Incident, n: number): Incident => ({
  ...incident,
  entries: incident.entries.map((e, i) =>
    i < n
      ? {
          ...e,
          sighting: { ...e.sighting, origin: 'received' as const, receivedUtcMs: NOW_UTC_MS },
        }
      : e,
  ),
});

describe('openSmokeLine (Req 4.15)', () => {
  it('names the direction of the newest sighting, the count and the age of the newest', () => {
    const incident = postsIncident(['west', 'east']);
    // postsIncident times: sighting 1 at now - 1 min, sighting 2 at now - 2 min; sighting 1 is newest.
    const newestMs = Math.max(...incident.entries.map((e) => e.sighting.bearing.timeUtcMs));
    const newest = incident.entries.find((e) => e.sighting.bearing.timeUtcMs === newestMs) ?? null;
    const direction =
      newest === null
        ? null
        : directionText(
            newest.sighting.bearing.azimuthRad,
            newest.sighting.bearing.azimuthSigmaRad,
          );
    expect(direction !== null && direction.ok).toBe(true);
    const azimuthText = direction !== null && direction.ok ? direction.value.split(' ± ')[0] : '';
    expect(openSmokeLine(incident, newestMs + 3 * 60_000)).toBe(
      `The smoke open now: toward ${azimuthText} true, 2 sightings, the last 3 min ago`,
    );
  });

  it('says "1 sighting", and "less than a minute ago" for a fresh one', () => {
    const only = postsIncident(['west']);
    const line = openSmokeLine(only, (only.entries[0]?.sighting.bearing.timeUtcMs ?? 0) + 5_000);
    expect(line).toMatch(
      /^The smoke open now: toward \d+\.\d° true, 1 sighting, the last less than a minute ago$/,
    );
  });

  it('adds "(N received)" only when some were received, N counting them', () => {
    const incident = postsIncident(['west', 'east']);
    expect(openSmokeLine(incident, NOW_UTC_MS)).not.toContain('received');
    expect(openSmokeLine(received(incident, 1), NOW_UTC_MS)).toMatch(/\(1 received\)$/);
    expect(openSmokeLine(received(incident, 2), NOW_UTC_MS)).toMatch(/\(2 received\)$/);
  });

  it('is null for a smoke with no sighting: there is nothing to name', () => {
    expect(openSmokeLine({ ...postsIncident(['west']), entries: [] }, NOW_UTC_MS)).toBeNull();
  });
});
