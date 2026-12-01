// Req 4.17 (added 2026-12-01): a simulated capture never joins a real smoke. The reviewers' case: a
// real code pasted into the Simulator's Inbox, added, then a record "of the same smoke" gave
// "Probably here: 30.22° N, 39.94° W" from a real 45.5° and a simulated 14.9°.

import { fireEvent } from '@testing-library/react';
import { describe, expect, it } from 'vitest';
import { canonicalOf, INCIDENT_ID } from '../../test-support/incident-fixtures';
import { mountSimulation, noiseFree, scenesOfTheApp } from '../../test-support/simulation-driver';

const DEG = Math.PI / 180;

describe('a simulated capture and a real smoke (Req 4.17)', () => {
  it('opens a smoke of its own, with the reason, and asks nothing; no position from the two kinds', async () => {
    const scenes = noiseFree(scenesOfTheApp());
    const first = scenes[0];
    const station = first?.scene.stations[0];
    const startUtcMs = station === undefined ? 0 : (first?.scripts[station.id]?.startUtcMs ?? 0);
    const m = mountSimulation({ scenes });
    await m.settle();
    // A real code (an Incident id that does not begin with Z), taken a minute before the Simulator's clock.
    const real = canonicalOf(
      5,
      INCIDENT_ID,
      { azimuthRad: 45.5 * DEG, azimuthSigmaRad: 2 * DEG, timeUtcMs: startUtcMs - 60_000 },
      'received',
    );
    await m.click(/Add a sighting someone sent me/);
    fireEvent.change(m.getByLabelText('Paste the link or the code'), {
      target: { value: real.code },
    });
    await m.click('Read the code');
    await m.click('Add it');
    expect(m.container.textContent).toContain('New smoke opened: 1 sighting');

    // Record from here: the open smoke is real, the capture is simulated.
    await m.openSight();
    await m.toLive();
    await m.press('freeze');
    await m.press('capture');
    expect(m.queryByTestId('confirm-smoke')).toBeNull();
    expect(m.queryByTestId('smoke-screen')).not.toBeNull();
    expect(m.container.textContent).toContain(
      'A simulated sighting cannot join real ones: it starts its own smoke.',
    );
    expect(m.container.textContent).not.toContain('Probably here');
    // The open smoke is the new one, of one sighting; the real one is listed apart.
    expect(m.text('smoke-state')).toMatch(/^1 of 2 places/);
    expect(m.getByTestId('other-smokes').textContent).toContain('(1 sighting)');
  });
});
