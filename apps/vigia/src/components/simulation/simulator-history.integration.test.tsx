// Req 22.20 (f) as amended 2026-12-02 (the reviewers' flow audit): the Simulator has the history of
// the phone in hand, on the page's own history. Each view that opens is one entry; the browser's
// Back runs that view's own control; a change of phone drops the views of the phone left; only
// Back from the first view of the Smoke tab leaves the page. The fake page's `history` is the
// browser's: its `userBack()` is the Back button, `index` the entry the page is on.

import { cleanup } from '@testing-library/react';
import { afterEach, describe, expect, it } from 'vitest';
import { createPage } from '../../adapters/page-address';
import { createFakePage } from '../../test-support/fake-browser';
import { mountSimulation, noiseFree, scenesOfTheApp } from '../../test-support/simulation-driver';

afterEach(cleanup);

function mounted() {
  const fake = createFakePage();
  const m = mountSimulation({
    scenes: noiseFree(scenesOfTheApp()),
    history: createPage(fake.location, fake.history, fake.events),
  });
  /** The phone's Back, and the microtasks of the controller after it. */
  const back = () => m.settle(() => fake.history.userBack());
  return { m, fake, back };
}

describe('the Simulator’s Back (Req 22.20 (f))', () => {
  it('pushes nothing on the Smoke tab: Back from its first view is the browser’s, and leaves', async () => {
    const { m, fake } = mounted();
    await m.settle();
    expect(fake.history.moves).toEqual([]);
    expect(m.queryByTestId('smoke-screen')).not.toBeNull();
  });

  it('the Sight screen is one entry, and Back returns to the Smoke tab and keeps the phone’s work', async () => {
    const { m, fake, back } = mounted();
    await m.settle();
    await m.sight('west', 'crosshair', 'new');
    expect(fake.history.index).toBe(0);
    await m.openSight();
    expect(fake.history.index).toBe(1);
    await back();
    expect(m.queryByTestId('smoke-screen')).not.toBeNull();
    expect(fake.history.index).toBe(0);
    // "Sight it from the East post" took the phone in hand to East; West kept its sighting.
    await m.chooseStation('west');
    await m.tab('Sightings');
    expect(m.queryAllByTestId('sighting-row')).toHaveLength(1);
  });

  it('landing → simulator → sight → "Send this sighting" → Back: the sheet closes, the sighting stays, the page is not left', async () => {
    const { m, fake, back } = mounted();
    await m.settle();
    await m.sight('west', 'crosshair', 'new');
    await m.click(/Send this sighting/);
    expect(m.queryByTestId('share-sheet')).not.toBeNull();
    expect(fake.history.index).toBe(1);
    await back();
    expect(m.queryByTestId('share-sheet')).toBeNull();
    expect(m.queryByTestId('smoke-screen')).not.toBeNull();
    expect(fake.history.index).toBe(0);
    await m.tab('Sightings');
    expect(m.queryAllByTestId('sighting-row')).toHaveLength(1);
  });

  it('closing a view with its own control pops its entry, so one more Back is the browser’s', async () => {
    const { m, fake } = mounted();
    await m.settle();
    await m.sight('west', 'crosshair', 'new');
    await m.click(/Send this sighting/);
    expect(fake.history.index).toBe(1);
    await m.click('Close');
    expect(fake.history.index).toBe(0);
    expect(m.queryByTestId('share-sheet')).toBeNull();
  });

  it('a change of phone drops the views of the phone left, and their entries', async () => {
    const { m, fake } = mounted();
    await m.settle();
    await m.sight('west', 'crosshair', 'new');
    await m.click(/Send this sighting/);
    expect(fake.history.index).toBe(1);
    await m.chooseStation('east');
    expect(m.queryByTestId('share-sheet')).toBeNull();
    expect(fake.history.index).toBe(0);
  });

  it('the Sight screen, which a change of phone keeps, keeps its one entry', async () => {
    const { m, fake, back } = mounted();
    await m.settle();
    await m.openSight();
    await m.chooseStation('east');
    expect(m.queryByTestId('sighting-screen')).not.toBeNull();
    expect(fake.history.index).toBe(1);
    await back();
    expect(m.queryByTestId('smoke-screen')).not.toBeNull();
  });

  it('with no history handed in, the history is off, as before the amendment', async () => {
    const m = mountSimulation({ scenes: noiseFree(scenesOfTheApp()) });
    await m.settle();
    await m.openSight();
    expect(m.queryByTestId('sighting-screen')).not.toBeNull();
  });
});

describe('the Simulator’s views inside views (Req 22.20 (g), 2026-12-02)', () => {
  it('a tab other than Smoke: Back goes to the Smoke tab, and the next Back is the browser’s', async () => {
    const { m, fake, back } = mounted();
    await m.settle();
    await m.tab('Sightings');
    expect(fake.history.index).toBe(1);
    await back();
    expect(m.queryByTestId('smoke-screen')).not.toBeNull();
    expect(fake.history.index).toBe(0);
  });

  it('"Delete this sighting": Back is "Keep it", and the sighting stays', async () => {
    const { m, fake, back } = mounted();
    await m.settle();
    await m.sight('west', 'crosshair', 'new');
    await m.tab('Sightings');
    await m.click('Delete');
    expect(fake.history.index).toBe(2);
    await back();
    expect(m.queryByText(/Delete this sighting from this phone\?/)).toBeNull();
    expect(m.queryAllByTestId('sighting-row')).toHaveLength(1);
    expect(fake.history.index).toBe(1);
  });

  it('"Data and mode": Back closes the panel; its own tile does the same', async () => {
    const { m, fake, back } = mounted();
    await m.settle();
    await m.sight('west', 'crosshair', 'new');
    await m.settle(() => m.getByTestId('data-tile').click());
    expect(m.getByTestId('data-and-mode').hasAttribute('hidden')).toBe(false);
    await back();
    expect(m.getByTestId('data-and-mode').hasAttribute('hidden')).toBe(true);
    expect(fake.history.index).toBe(0);
  });

  it('the Inbox’s confirmation: Back returns to the card, then the Inbox closes', async () => {
    const { m, fake, back } = mounted();
    await m.settle();
    await m.sight('west', 'crosshair', 'new');
    await m.shareOwnSightingTo('the phone at the east post');
    await m.chooseStation('east');
    await m.sight('east', 'crosshair', 'new');
    await m.click(/sighting waiting/);
    expect(m.queryByTestId('inbox-sheet')).not.toBeNull();
    const before = fake.history.index;
    await m.click('It is the same smoke as the one I have open');
    expect(m.queryByTestId('confirm-view')).not.toBeNull();
    await back();
    expect(m.queryByTestId('confirm-view')).toBeNull();
    expect(m.queryByTestId('inbox-sheet')).not.toBeNull();
    expect(fake.history.index).toBe(before);
    await back();
    expect(m.queryByTestId('inbox-sheet')).toBeNull();
  });
});
