// Req 17.12 (added 2026-12-02, the reviewers' flow audit): the Simulator keeps its work in the
// session storage of the tab, under a key of its own: the scene, the phone in hand, each phone's
// state and Inbox. A reload is a second shell over the same keeper; the guide's progress is worked
// out from the phones, so it comes back with them.

import { cleanup, within } from '@testing-library/react';
import { afterEach, describe, expect, it } from 'vitest';
import { createMemorySessionKeeper, SIMULATOR_KEY } from '../../adapters/storage';
import { mountSimulation, noiseFree, scenesOfTheApp } from '../../test-support/simulation-driver';

afterEach(cleanup);

type Harness = ReturnType<typeof mountSimulation>;

const options = (keeper = createMemorySessionKeeper()) => ({
  scenes: noiseFree(scenesOfTheApp()),
  keeper,
});

const step = (m: Harness): string => m.getByTestId('reviewer-step').textContent ?? '';
const listed = async (m: Harness): Promise<number> => {
  await m.tab('Sightings');
  const n = m.queryAllByTestId('sighting-row').length;
  await m.tab('Smoke');
  return n;
};

describe('a reload brings the Simulator back as it was (Req 17.12)', () => {
  it('a sighting at the West post, reload: the sighting is there and the guide is at step 2', async () => {
    const keeper = createMemorySessionKeeper();
    const first = mountSimulation(options(keeper));
    await first.settle();
    expect(step(first)).toMatch(/^Step 1 of 4/);
    await first.sight('west', 'crosshair', 'new');
    expect(step(first)).toMatch(/^Step 2 of 4/);
    first.unmount();

    const second = mountSimulation(options(keeper));
    await second.settle();
    expect(await listed(second)).toBe(1);
    expect(step(second)).toMatch(/^Step 2 of 4/);
  });

  it('keeps the scene and the phone in hand', async () => {
    const keeper = createMemorySessionKeeper();
    const first = mountSimulation(options(keeper));
    await first.settle();
    await first.chooseScene('three-posts');
    await first.chooseStation('side');
    first.unmount();

    const second = mountSimulation(options(keeper));
    await second.settle();
    expect((second.getByLabelText('Scene') as HTMLSelectElement).value).toBe('three-posts');
    expect((second.getByLabelText('You hold the phone at') as HTMLSelectElement).value).toBe(
      'side',
    );
  });

  it('keeps each phone’s own store and its Inbox: a sighting sent to East waits there after a reload', async () => {
    const keeper = createMemorySessionKeeper();
    const first = mountSimulation(options(keeper));
    await first.settle();
    await first.sight('west', 'crosshair', 'new');
    await first.shareOwnSightingTo('the phone at the east post');
    await first.chooseStation('east');
    expect(first.queryByText(/1 sighting waiting/)).not.toBeNull();
    first.unmount();

    const second = mountSimulation(options(keeper));
    await second.settle();
    expect((second.getByLabelText('You hold the phone at') as HTMLSelectElement).value).toBe(
      'east',
    );
    expect(second.queryByText(/1 sighting waiting/)).not.toBeNull();
    expect(step(second)).toMatch(/^Step 4 of 4/);
    await second.chooseStation('west');
    expect(await listed(second)).toBe(1);
  });

  it('the time of the Simulator does not run back: a sighting kept is not "from the future"', async () => {
    const keeper = createMemorySessionKeeper();
    const first = mountSimulation(options(keeper));
    await first.settle();
    await first.sight('west', 'crosshair', 'new');
    await first.sight('east', 'crosshair', 'new');
    first.unmount();
    const second = mountSimulation(options(keeper));
    await second.settle();
    await second.chooseStation('east');
    expect(await listed(second)).toBe(1);
  });

  it('a change of scene starts again on every phone, and a reload after it keeps the new, empty scene', async () => {
    const keeper = createMemorySessionKeeper();
    const first = mountSimulation(options(keeper));
    await first.settle();
    await first.sight('west', 'crosshair', 'new');
    await first.chooseScene('three-posts');
    expect(await listed(first)).toBe(0);
    first.unmount();

    const second = mountSimulation(options(keeper));
    await second.settle();
    expect((second.getByLabelText('Scene') as HTMLSelectElement).value).toBe('three-posts');
    expect(await listed(second)).toBe(0);
  });

  it('writes under its own key, and nothing else', async () => {
    const keeper = createMemorySessionKeeper();
    const m = mountSimulation(options(keeper));
    await m.settle();
    await m.sight('west', 'crosshair', 'new');
    const text = keeper.read(SIMULATOR_KEY);
    expect(text).not.toBeNull();
    expect(SIMULATOR_KEY).toBe('vigia.simulator');
    expect(keeper.read('vigia.state')).toBeNull();
  });
});

describe('a kept Simulator that cannot be read is dropped with one line (Req 17.12)', () => {
  const notice = 'The saved simulator could not be read, so it starts again.';
  it.each([
    ['not json', 'not json'],
    ['an array', '[]'],
    ['another version', '{"version":99}'],
    [
      'a scene the catalogue has not',
      JSON.stringify({ version: 1, sceneId: 'nope', stationId: 'west', clockUtcMs: 1, phones: {} }),
    ],
    [
      'phones of the wrong shape',
      JSON.stringify({
        version: 1,
        sceneId: 'two-posts',
        stationId: 'west',
        clockUtcMs: 1,
        phones: 5,
      }),
    ],
    [
      'a state that is not text',
      JSON.stringify({
        version: 1,
        sceneId: 'two-posts',
        stationId: 'west',
        clockUtcMs: 1,
        phones: { west: { state: 5, inbox: [] } },
      }),
    ],
  ])('%s: a first visit, the notice, and no crash', async (_name, text) => {
    const keeper = createMemorySessionKeeper();
    keeper.write(SIMULATOR_KEY, text);
    const m = mountSimulation(options(keeper));
    await m.settle();
    expect(step(m)).toMatch(/^Step 1 of 4/);
    expect(within(m.getByTestId('phone-in-hand')).getByTestId('simulator-notice').textContent).toBe(
      notice,
    );
    expect(await listed(m)).toBe(0);
  });

  it('no notice on a first visit, and none on a good reload', async () => {
    const keeper = createMemorySessionKeeper();
    const first = mountSimulation(options(keeper));
    await first.settle();
    expect(first.queryByTestId('simulator-notice')).toBeNull();
    await first.sight('west', 'crosshair', 'new');
    first.unmount();
    const second = mountSimulation(options(keeper));
    await second.settle();
    expect(second.queryByTestId('simulator-notice')).toBeNull();
  });
});
