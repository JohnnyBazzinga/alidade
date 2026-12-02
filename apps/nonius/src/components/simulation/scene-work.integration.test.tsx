// Req 13.12 (added 2026-12-02, the reviewers' flow audit): each scene of the Simulator has its own
// work (its sights, its index error and its Sight time), saved together, and the scene in hand is
// saved with them. A reload (a new shell over the same storage) shows the same scene with the
// same work; a change of scene deletes nothing, and changing back restores it.

import { cleanup } from '@testing-library/react';
import { afterEach, describe, expect, it } from 'vitest';
import { createMemoryStorage, SIMULATION_KEY } from '../../adapters/storage';
import { mountSimulation } from '../../test-support/simulation-driver';

afterEach(cleanup);

/** The count in the Sights tab's header, "SIGHTS · 1 TAKEN". */
const taken = (m: ReturnType<typeof mountSimulation>): string | null =>
  /(\d+) taken/i.exec(m.container.textContent ?? '')?.[1] ?? null;

describe('a reload keeps the scene in hand and its work (Req 13.12)', () => {
  it('"10 minutes", one sight recorded, reload: the same scene, the same sight, 1 taken', async () => {
    const storage = createMemoryStorage();
    const first = mountSimulation({ storage });
    await first.choose('Scene', 'too-close-10min');
    await first.sight();
    await first.tab('Sights');
    expect(taken(first)).toBe('1');
    first.unmount();

    const second = mountSimulation({ storage });
    expect(second.q.getByLabelText<HTMLSelectElement>('Scene').value).toBe('too-close-10min');
    await second.tab('Sights');
    expect(taken(second)).toBe('1');
    // Choosing the same scene again changes nothing.
    await second.choose('Scene', 'too-close-10min');
    expect(taken(second)).toBe('1');
  });

  it('keeps the Sight time of the scene across a reload', async () => {
    const storage = createMemoryStorage();
    const first = mountSimulation({ storage });
    await first.nextSightTime();
    const shown = first.sightTimeShown();
    expect(shown).toMatch(/^2\//);
    first.unmount();

    const second = mountSimulation({ storage });
    expect(second.sightTimeShown()).toBe(shown);
  });
});

describe('a change of scene deletes nothing (Req 13.12)', () => {
  it('sights in "Good day", to "Disagrees", back: the sights are there, and no question was asked', async () => {
    const m = mountSimulation();
    await m.sight();
    await m.tab('Sights');
    expect(taken(m)).toBe('1');

    await m.choose('Scene', 'one-disagrees');
    expect(m.q.queryByRole('button', { name: /yes|delete|start again/i })).toBeNull();
    expect(taken(m)).toBe('0');

    await m.choose('Scene', 'good-day');
    expect(taken(m)).toBe('1');
  });

  it('the index error of a scene stays with the scene', async () => {
    const m = mountSimulation();
    await m.tab('Sights');
    expect(m.q.queryByRole('button', { name: 'Remove the index error' })).not.toBeNull();
    await m.choose('Scene', 'uncalibrated');
    expect(m.q.queryByRole('button', { name: 'Remove the index error' })).toBeNull();
    await m.choose('Scene', 'good-day');
    expect(m.q.queryByRole('button', { name: 'Remove the index error' })).not.toBeNull();
  });
});

describe('a saved simulation that cannot be read is dropped (Req 13.12)', () => {
  it.each(['not json', '{"scenes": 5}', '[]', '{"version": 99}'])(
    'starts as a first visit over %s',
    async (garbage) => {
      const storage = createMemoryStorage();
      storage.write(garbage);
      const m = mountSimulation({ storage });
      expect(m.q.getByLabelText<HTMLSelectElement>('Scene').value).toBe('good-day');
      await m.tab('Sights');
      expect(taken(m)).toBe('0');
    },
  );

  it('the simulation key is its own: the phone’s key is never read', () => {
    expect(SIMULATION_KEY).toBe('nonius.simulation.state');
  });
});
