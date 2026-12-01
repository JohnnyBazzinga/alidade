// Req 22.27 (added 2026-12-01, item 8): the second tap of a double tap does not reach the control
// of the view that the first tap opened. Two quick taps on "The same smoke" saved the sighting and
// opened the Inbox; two taps on a Sightings row's Share opened "What leaves this phone". The tap
// guard has a clock the test moves.

import { createTapGuard } from '@alidade/ui';
import { fireEvent, within } from '@testing-library/react';
import { describe, expect, it } from 'vitest';
import { mountSimulation, noiseFree, scenesOfTheApp } from '../../test-support/simulation-driver';

function guarded() {
  let nowMs = 10_000;
  const guard = createTapGuard({ windowMs: 350, now: () => nowMs });
  const m = mountSimulation({ scenes: noiseFree(scenesOfTheApp()), tapGuard: guard });
  return {
    m,
    advance(ms: number) {
      nowMs += ms;
    },
  };
}

describe('two quick taps (Req 22.27)', () => {
  it('"The same smoke" then the control under it: the sighting is saved, and the Inbox is not opened', async () => {
    const { m, advance } = guarded();
    await m.settle();
    await m.sight('west', 'crosshair', 'new');
    advance(1000);
    await m.click(/^Sight it from the East post/);
    advance(1000);
    await m.chooseStation('west');
    await m.toLive();
    await m.press('freeze');
    await m.press('capture');
    advance(1000);
    const same = m.getByRole('button', { name: 'The same smoke' });
    await m.settle(() => fireEvent.click(same));
    expect(m.queryByTestId('smoke-screen')).not.toBeNull();
    advance(120);
    // The second tap of the double tap lands on the next view's control at the same place.
    await m.settle(() =>
      fireEvent.click(m.getByRole('button', { name: /Add a sighting someone sent me/ })),
    );
    expect(m.queryByTestId('inbox-sheet')).toBeNull();
    expect(m.queryByTestId('smoke-screen')).not.toBeNull();
    advance(300);
    // A tap after the window is taken.
    await m.settle(() =>
      fireEvent.click(m.getByRole('button', { name: /Add a sighting someone sent me/ })),
    );
    expect(m.queryByTestId('inbox-sheet')).not.toBeNull();
  });

  it('a Sightings row\'s Share, then "What leaves this phone": the privacy page is not opened', async () => {
    const { m, advance } = guarded();
    await m.settle();
    await m.sight('west', 'crosshair', 'new');
    advance(1000);
    await m.tab('Sightings');
    advance(1000);
    const row = m.getAllByTestId('sighting-row')[0] as HTMLElement;
    await m.settle(() => fireEvent.click(within(row).getByRole('button', { name: 'Share' })));
    expect(m.queryByTestId('share-sheet')).not.toBeNull();
    advance(100);
    await m.settle(() =>
      fireEvent.click(m.getByRole('button', { name: 'What leaves this phone' })),
    );
    expect(m.queryByTestId('privacy-page')).toBeNull();
    expect(m.queryByTestId('share-sheet')).not.toBeNull();
    advance(400);
    await m.settle(() =>
      fireEvent.click(m.getByRole('button', { name: 'What leaves this phone' })),
    );
    expect(m.queryByTestId('privacy-page')).not.toBeNull();
  });

  it('with no guard, as in the other tests, every tap is taken', async () => {
    const m = mountSimulation({ scenes: noiseFree(scenesOfTheApp()) });
    await m.settle();
    await m.sight('west', 'crosshair', 'new');
    await m.tab('Sightings');
    const row = m.getAllByTestId('sighting-row')[0] as HTMLElement;
    await m.settle(() => fireEvent.click(within(row).getByRole('button', { name: 'Share' })));
    await m.settle(() =>
      fireEvent.click(m.getByRole('button', { name: 'What leaves this phone' })),
    );
    expect(m.queryByTestId('privacy-page')).not.toBeNull();
  });
});
