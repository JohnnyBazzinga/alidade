// Req 14.12 (added 2026-12-01): the Emergency screen chooses its simulation warning and the label
// of its Copy from the sightings of the smoke, not from the running mode.

import { describe, expect, it } from 'vitest';
import { SIMULATION_TEXT } from '../math/texts';
import { START_UTC_MS } from '../test-support/fake-environment';
import { pointingAt, postPosition, TARGET } from '../test-support/geometry-fixtures';
import {
  canonicalOf,
  INCIDENT_ID,
  SIMULATION_INCIDENT_ID,
} from '../test-support/incident-fixtures';
import { renderScreen } from '../test-support/render-screen';
import { EmergencyScreen } from './EmergencyScreen';

const bearing = (n: number) =>
  pointingAt(`bearing-${n}`, postPosition('west'), TARGET, 0, {
    timeUtcMs: START_UTC_MS - 1000 * n,
  });

/** A smoke of the given kind on a phone in the given mode: a capture, or a code opened as a smoke. */
async function showSmoke(mode: 'device' | 'simulation', smokeIs: 'real' | 'simulated') {
  const s = renderScreen(<EmergencyScreen />, { mode });
  const own = smokeIs === (mode === 'device' ? 'real' : 'simulated');
  if (own) {
    await s.settle(() => void s.store.capture(bearing(1), 'new'));
  } else {
    const code = canonicalOf(
      5,
      smokeIs === 'real' ? INCIDENT_ID : SIMULATION_INCIDENT_ID,
      { timeUtcMs: START_UTC_MS - 60_000 },
      'received',
    ).code;
    await s.settle(() => {
      s.store.paste(code);
      s.store.addFromInbox(code, true);
    });
  }
  const text = (s.getByLabelText('Text for the emergency call').textContent ?? '').split('\n');
  return { s, firstLine: text[0] ?? '' };
}

describe("the simulation warning follows the smoke's sightings (Req 14.12)", () => {
  it('a simulated smoke on a phone: the SIMULATION line and "Copy the simulation text"', async () => {
    const { s, firstLine } = await showSmoke('device', 'simulated');
    expect(firstLine).toBe(SIMULATION_TEXT);
    expect(s.queryByRole('button', { name: 'Copy the simulation text' })).not.toBeNull();
  });

  it('a real smoke in the Simulator: neither the line nor the label', async () => {
    const { s, firstLine } = await showSmoke('simulation', 'real');
    expect(firstLine).not.toBe(SIMULATION_TEXT);
    expect(s.queryByRole('button', { name: 'Copy the simulation text' })).toBeNull();
    expect(s.queryByRole('button', { name: 'Copy the text' })).not.toBeNull();
  });

  it('a simulated smoke in the Simulator: as before', async () => {
    const { firstLine } = await showSmoke('simulation', 'simulated');
    expect(firstLine).toBe(SIMULATION_TEXT);
  });

  it('a real smoke on a phone: as before', async () => {
    const { s, firstLine } = await showSmoke('device', 'real');
    expect(firstLine).not.toBe(SIMULATION_TEXT);
    expect(s.queryByRole('button', { name: 'Copy the text' })).not.toBeNull();
  });
});
