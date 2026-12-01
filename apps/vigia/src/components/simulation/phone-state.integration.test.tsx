// Req 17.11 (added 2026-12-01, the three reviewers' walk): the state of a screen belongs to one
// simulated phone. Changing "You hold the phone at" drops a pending capture and its question, an
// open Share sheet, the Inbox's confirmation, a confirmation of "Delete everything", and the
// Emergency screen's consent and "Copied"; nothing is saved by the change, and every phone keeps
// its own store. Each test is a sequence the reviewers walked, run through the Simulation shell.

import { fireEvent, within } from '@testing-library/react';
import { describe, expect, it } from 'vitest';
import { mountSimulation, noiseFree, scenesOfTheApp } from '../../test-support/simulation-driver';

type Harness = ReturnType<typeof mountSimulation>;

async function twoPhones(): Promise<Harness> {
  const m = mountSimulation({ scenes: noiseFree(scenesOfTheApp()) });
  await m.settle();
  await m.sight('west', 'crosshair', 'new');
  await m.sight('east', 'crosshair', 'new');
  return m;
}

/** How many sightings the phone in hand lists on its Sightings tab. */
async function sightingsListed(m: Harness): Promise<number> {
  await m.tab('Sightings');
  const n = m.queryAllByTestId('sighting-row').length;
  await m.tab('Smoke');
  return n;
}

/** On the Sight screen of the phone in hand: Start, Freeze and Capture, without the answer. */
async function captureOnly(m: Harness): Promise<void> {
  await m.toLive();
  await m.press('freeze');
  await m.press('capture');
}

describe('a pending capture belongs to the phone where it was taken (Req 17.11)', () => {
  it('West records, East has no smoke: selecting East saves nothing there and leaves no question', async () => {
    const m = mountSimulation({ scenes: noiseFree(scenesOfTheApp()) });
    await m.settle();
    await m.sight('west', 'crosshair', 'new');
    // "Sight it from the East post" changes the phone in hand and opens its Sight screen.
    await m.click(/^Sight it from the East post/);
    // Back to West, and record: West has a smoke open, so the question is asked.
    await m.chooseStation('west');
    await captureOnly(m);
    expect(m.queryByTestId('confirm-smoke')).not.toBeNull();

    await m.chooseStation('east');
    expect(m.queryByTestId('confirm-smoke')).toBeNull();
    await m.click('Back');
    // East has nothing: its first view, with no "Sighting saved" and no sighting of West's.
    expect(m.queryByTestId('home-title')).not.toBeNull();
    expect(m.queryByTestId('saved-head')).toBeNull();
    expect(await sightingsListed(m)).toBe(0);
    // And West kept its one sighting: the capture was never saved.
    await m.chooseStation('west');
    expect(await sightingsListed(m)).toBe(1);
  });

  it('East already has a smoke open: the question does not stay up for East, and East gets nothing', async () => {
    // Three posts, so that West still has a post to sight from (and its Sight screen is reachable).
    const m = mountSimulation({ scenes: noiseFree(scenesOfTheApp()) });
    await m.settle();
    await m.openSight();
    await m.chooseScene('three-posts');
    await m.click('Back');
    await m.sight('west', 'crosshair', 'new');
    await m.sight('east', 'crosshair', 'new');
    // East's smoke screen: the card goes to the Side post's Sight screen.
    await m.click(/^Sight it from the Side post/);
    await m.chooseStation('west');
    await captureOnly(m);
    expect(m.queryByTestId('confirm-smoke')).not.toBeNull();

    await m.chooseStation('east');
    expect(m.queryByTestId('confirm-smoke')).toBeNull();
    expect(m.queryByRole('button', { name: 'The same smoke' })).toBeNull();
    await m.click('Back');
    expect(await sightingsListed(m)).toBe(1);
    await m.chooseStation('west');
    expect(await sightingsListed(m)).toBe(1);
  });
});

describe('a confirmation acts on the phone where it was asked (Req 17.11)', () => {
  it('"Delete everything" asked on West is gone on East, East keeps its sighting, and West is not emptied', async () => {
    const m = await twoPhones();
    await m.chooseStation('west');
    await m.settle(() => fireEvent.click(m.getAllByTestId('data-tile')[0] as HTMLElement));
    await m.click('Delete everything on this phone');
    expect(m.queryByTestId('delete-all-dialog')).not.toBeNull();

    await m.chooseStation('east');
    expect(m.queryByTestId('delete-all-dialog')).toBeNull();
    // Nothing on East was asked or done: its own sighting is still listed.
    expect(await sightingsListed(m)).toBe(1);
    await m.chooseStation('west');
    expect(m.queryByTestId('delete-all-dialog')).toBeNull();
    expect(await sightingsListed(m)).toBe(1);
  });
});

describe('open sheets belong to the phone that opened them (Req 17.11)', () => {
  it('a Share sheet left open on West is not on East, which would say "no longer on this phone"', async () => {
    const m = await twoPhones();
    await m.chooseStation('west');
    await m.tab('Sightings');
    await m.click('Share');
    expect(m.queryByTestId('share-sheet')).not.toBeNull();

    await m.chooseStation('east');
    expect(m.queryByTestId('share-sheet')).toBeNull();
    expect(m.container.textContent).not.toContain('no longer on this phone');
  });

  it('the join confirmation of West is not on East, which would say the text is not a sighting code', async () => {
    const m = await twoPhones();
    await m.chooseStation('east');
    await m.shareOwnSightingTo('the phone at the west post');
    await m.chooseStation('west');
    await m.click(/Add a sighting someone sent me/);
    const card = m.getAllByTestId('inbox-card')[0] as HTMLElement;
    await m.settle(() =>
      fireEvent.click(
        within(card).getByRole('button', { name: 'It is the same smoke as the one I have open' }),
      ),
    );
    expect(m.queryByTestId('confirm-view')).not.toBeNull();

    await m.chooseStation('east');
    expect(m.queryByTestId('confirm-view')).toBeNull();
    expect(m.queryByTestId('inbox-sheet')).toBeNull();
    expect(m.container.textContent).not.toContain('does not look like a sighting code');
  });
});

describe("the Emergency screen is the phone in hand's own (Req 17.11)", () => {
  it('East includes its last sighting and copies; West shows the switch off and no "Copied"', async () => {
    const m = await twoPhones();
    await m.chooseStation('east');
    await m.tab('Emergency');
    await m.settle(() =>
      fireEvent.click(m.getByRole('switch', { name: 'Include where I took my last sighting' })),
    );
    await m.click('Copy the simulation text');
    expect(m.container.textContent).toContain('Copied. Paste it or read it out.');

    await m.chooseStation('west');
    const sw = m.getByRole('switch', { name: 'Include where I took my last sighting' });
    expect(sw.getAttribute('aria-checked')).toBe('false');
    expect(m.container.textContent).not.toContain('Copied. Paste it or read it out.');
  });
});

describe('a change of scene starts the screens clean as well (Req 17.11)', () => {
  it('a question pending on the Sight screen is dropped by a new scene, and nothing is saved', async () => {
    const m = mountSimulation({ scenes: noiseFree(scenesOfTheApp()) });
    await m.settle();
    await m.sight('west', 'crosshair', 'new');
    await m.click(/^Sight it from the East post/);
    await m.chooseStation('west');
    await captureOnly(m);
    expect(m.queryByTestId('confirm-smoke')).not.toBeNull();

    await m.chooseScene('three-posts');
    expect(m.queryByTestId('confirm-smoke')).toBeNull();
    // The new scene's phones are new: the Smoke screen has nothing on it.
    await m.click('Back');
    expect(m.queryByTestId('home-title')).not.toBeNull();
    expect(m.queryByTestId('saved-head')).toBeNull();
  });
});
