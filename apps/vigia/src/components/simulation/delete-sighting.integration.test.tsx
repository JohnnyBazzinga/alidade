// Req 4.14 (added 2026-12-01, the lead's fault on a real phone): he took two sightings, deleted them
// on the Sightings tab, took a new one, and was asked "Is this the same smoke as before?" with
// nothing left. Run through the Simulation shell, with the same keys.

import { fireEvent, within } from '@testing-library/react';
import { describe, expect, it } from 'vitest';
import { HOME_TITLE } from '../../math/texts';
import { mountSimulation, noiseFree, scenesOfTheApp } from '../../test-support/simulation-driver';

type Harness = ReturnType<typeof mountSimulation>;

async function deleteEverySighting(m: Harness): Promise<void> {
  await m.tab('Sightings');
  for (let guard = 0; guard < 5 && m.queryAllByTestId('sighting-row').length > 0; guard += 1) {
    const row = m.getAllByTestId('sighting-row')[0] as HTMLElement;
    await m.settle(() => fireEvent.click(within(row).getByRole('button', { name: 'Delete' })));
    await m.click('Delete this sighting');
  }
  await m.tab('Smoke');
}

describe('deleting the last sighting deletes the smoke (Req 4.14)', () => {
  it('the Smoke screen is its first view, with no smoke in "Details and limits" and none listed', async () => {
    const m = mountSimulation({ scenes: noiseFree(scenesOfTheApp()) });
    await m.settle();
    await m.sight('west', 'crosshair', 'new');
    await deleteEverySighting(m);
    expect(m.getByTestId('home-title').textContent).toBe(HOME_TITLE);
    expect(m.queryByTestId('details-and-limits')).toBeNull();
    expect(m.queryByTestId('other-smokes')).toBeNull();
    expect(m.container.textContent).not.toContain('0 sightings, 0 used');
  });

  it('the next capture starts a smoke with no question', async () => {
    const m = mountSimulation({ scenes: noiseFree(scenesOfTheApp()) });
    await m.settle();
    await m.sight('west', 'crosshair', 'new');
    await deleteEverySighting(m);
    // The Simulator is still on its captured sighting: "Take another", then the same four steps.
    await m.openSight();
    await m.press('again');
    // "Take another" goes back to live at once when the sensors are already running.
    if (m.container.querySelector('[data-control="start"]') !== null) await m.toLive();
    else await m.ticks(20);
    await m.press('freeze');
    await m.press('capture');
    expect(m.queryByTestId('confirm-smoke')).toBeNull();
    expect(m.queryByTestId('smoke-screen')).not.toBeNull();
    await m.tab('Sightings');
    expect(m.queryAllByTestId('sighting-row')).toHaveLength(1);
  });

  it('"A different smoke" by mistake is repaired by deleting the wrong smoke: nothing ghostly is left to open', async () => {
    const m = mountSimulation({ scenes: noiseFree(scenesOfTheApp()) });
    await m.settle();
    await m.sight('west', 'crosshair', 'new');
    await m.click(/^Sight it from the East post/);
    await m.chooseStation('west');
    await m.toLive();
    await m.press('freeze');
    await m.press('capture');
    await m.click('A different smoke');
    // Two smokes on West; the open one is the new one. Delete it from "Details and limits".
    expect(m.queryByTestId('other-smokes')).not.toBeNull();
    await m.click('Details and limits');
    await m.click('Delete this smoke');
    await m.click('Delete this smoke');
    // The other smoke is left, not open, with its one sighting; opening it gives it back.
    const list = m.getByTestId('other-smokes');
    expect(list.textContent).toContain('(1 sighting)');
    await m.settle(() =>
      fireEvent.click(within(list).getByRole('button', { name: /^Open the smoke started / })),
    );
    expect(m.queryByTestId('other-smokes')).toBeNull();
    expect(m.getByTestId('smoke-state').textContent).toMatch(/^1 of 2 places/);
  });
});
