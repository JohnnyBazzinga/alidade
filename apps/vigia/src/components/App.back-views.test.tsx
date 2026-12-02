// Req 22.20 (g) (added 2026-12-02, the reviewers' flow audit, item 2): the phone's Back undoes the
// last thing opened, and nothing more. Each case is run twice, once with the phone's Back (the fake
// page's `userBack`) and once with the view's own control, and must end in the same place with the
// history where it was before the view opened.

import { act, cleanup, fireEvent, render, within } from '@testing-library/react';
import { afterEach, describe, expect, it } from 'vitest';
import { App } from '../App';
import { SHARE_QR_LABEL } from '../math/texts';
import { createFakeEnvironment } from '../test-support/fake-environment';
import { FakeMapLibre } from '../test-support/fake-maplibre';
import { postsIncident } from '../test-support/geometry-fixtures';
import { canonicalOf } from '../test-support/incident-fixtures';
import { storedWith } from '../test-support/render-screen';
import { createVigiaStore } from './store';

afterEach(cleanup);

/** A smoke that this phone does not have, to be waiting in the Inbox ("the same smoke?"). */
const OTHER_SMOKE_ID = 'N8QR4PXWB5';

function mount(options: { readonly href?: string } = {}) {
  const fake = createFakeEnvironment({
    map: new FakeMapLibre(),
    storedItems: storedWith([postsIncident(['west', 'east'])]),
    ...options,
  });
  const store = createVigiaStore(fake.environment);
  store.start();
  const utils = render(
    <App environment={fake.environment} store={store} hasDeviceOrientation={false} />,
  );
  const settle = () =>
    act(async () => {
      for (let i = 0; i < 6; i += 1) await Promise.resolve();
    });
  const history = fake.page.history;
  /** The phone's Back. */
  const back = async () => {
    await act(async () => history.userBack());
    await settle();
  };
  const tap = async (name: string | RegExp) => {
    fireEvent.click(utils.getByRole('button', { name }));
    await settle();
  };
  const tab = async (name: string) => {
    fireEvent.click(utils.getByRole('tab', { name }));
    await settle();
  };
  const has = (testId: string) => utils.queryByTestId(testId) !== null;
  /** A panel that is closed is kept in the page, hidden. */
  const shown = (testId: string) => {
    const el = utils.queryByTestId(testId);
    return el !== null && !el.hasAttribute('hidden');
  };
  return { ...utils, fake, store, history, settle, back, tap, tab, has, shown };
}

type Page = ReturnType<typeof mount>;

/** Waits for a sighting from another smoke, and opens the Inbox from the Smoke screen. */
async function openInboxWithOtherSmoke(a: Page): Promise<void> {
  const { code } = canonicalOf(5, OTHER_SMOKE_ID, {}, 'received');
  a.store.paste(code);
  await a.settle();
  await a.tap(/sighting waiting/i);
  expect(a.has('inbox-sheet')).toBe(true);
}

describe('the Inbox’s confirmations (g1)', () => {
  it.each([
    ['"Add it to this smoke?"', 'It is the same smoke as the one I have open'],
    ['the different-smoke confirmation', 'It is a different smoke'],
  ])('%s: Back returns to the card and the Inbox stays', async (_name, answer) => {
    const a = mount();
    await openInboxWithOtherSmoke(a);
    const before = a.history.index;
    await a.tap(answer);
    expect(a.has('confirm-view')).toBe(true);
    expect(a.history.index).toBe(before + 1);
    await a.back();
    expect(a.has('confirm-view')).toBe(false);
    expect(a.has('inbox-sheet')).toBe(true);
    expect(a.history.index).toBe(before);
    // One more Back closes the Inbox, as Close does.
    await a.back();
    expect(a.has('inbox-sheet')).toBe(false);
    expect(a.has('smoke-screen')).toBe(true);
  });

  it.each([
    ['"Add it to this smoke?"', 'It is the same smoke as the one I have open'],
    ['the different-smoke confirmation', 'It is a different smoke'],
  ])('%s: "Not now" does the same, and leaves the history where Back does', async (_n, answer) => {
    const a = mount();
    await openInboxWithOtherSmoke(a);
    const before = a.history.index;
    await a.tap(answer);
    await a.tap(/^(Cancel|Not now)$/);
    expect(a.has('confirm-view')).toBe(false);
    expect(a.has('inbox-sheet')).toBe(true);
    expect(a.history.index).toBe(before);
  });
});

describe('Details and limits, Data and mode (g2)', () => {
  it.each([
    ['Details and limits', 'details-and-limits', /^Details and limits$/],
    ['Data and mode', 'data-and-mode', /Data and mode/],
  ])(
    '%s: Back closes it and stays in the app; its own tile does the same',
    async (_n, id, name) => {
      const a = mount();
      await a.tap(name);
      expect(a.shown(id)).toBe(true);
      expect(a.history.index).toBe(1);
      await a.back();
      expect(a.shown(id)).toBe(false);
      expect(a.has('smoke-screen')).toBe(true);
      expect(a.history.index).toBe(0);

      await a.tap(name);
      expect(a.shown(id)).toBe(true);
      await a.tap(name);
      expect(a.shown(id)).toBe(false);
      expect(a.history.index).toBe(0);
    },
  );
});

describe('every confirmation of a deletion (g2)', () => {
  it('"Delete everything on this phone": Back closes the question, then the panel, and the app stays', async () => {
    const a = mount();
    await a.tap(/Data and mode/);
    await a.tap('Delete everything on this phone');
    expect(a.has('delete-all-dialog')).toBe(true);
    expect(a.history.index).toBe(2);
    await a.back();
    expect(a.has('delete-all-dialog')).toBe(false);
    expect(a.shown('data-and-mode')).toBe(true);
    await a.back();
    expect(a.shown('data-and-mode')).toBe(false);
    expect(a.has('smoke-screen')).toBe(true);
    expect(a.history.index).toBe(0);
    // Nothing was deleted by going back.
    expect(a.store.getSnapshot().state.incidents).toHaveLength(1);
  });

  it('"Delete everything on this phone": "Keep them" is the same, and closing the panel closes the question', async () => {
    const a = mount();
    await a.tap(/Data and mode/);
    await a.tap('Delete everything on this phone');
    await a.tap('Keep them');
    expect(a.has('delete-all-dialog')).toBe(false);
    expect(a.history.index).toBe(1);
    await a.tap('Delete everything on this phone');
    await a.tap(/Data and mode/);
    expect(a.shown('data-and-mode')).toBe(false);
    expect(a.history.index).toBe(0);
    await a.tap(/Data and mode/);
    expect(a.has('delete-all-dialog')).toBe(false);
  });

  it('"Delete this smoke": Back closes the question, then the panel', async () => {
    const a = mount();
    await a.tap(/^Details and limits$/);
    await a.tap('Delete this smoke');
    expect(screenText(a)).toContain('Delete this smoke and its');
    expect(a.history.index).toBe(2);
    await a.back();
    expect(screenText(a)).not.toContain('Delete this smoke and its');
    expect(a.shown('details-and-limits')).toBe(true);
    await a.back();
    expect(a.shown('details-and-limits')).toBe(false);
    expect(a.history.index).toBe(0);
    expect(a.store.getSnapshot().state.incidents).toHaveLength(1);
  });

  it('"Delete this smoke": "Keep it" is the same', async () => {
    const a = mount();
    await a.tap(/^Details and limits$/);
    await a.tap('Delete this smoke');
    await a.tap('Keep it');
    expect(screenText(a)).not.toContain('Delete this smoke and its');
    expect(a.history.index).toBe(1);
  });

  it('"Delete this sighting": Back is "Keep it"', async () => {
    const a = mount();
    await a.tab('Sightings');
    expect(a.history.index).toBe(1);
    const row = a.getAllByTestId('sighting-row')[0] as HTMLElement;
    fireEvent.click(within(row).getByRole('button', { name: 'Delete' }));
    await a.settle();
    expect(screenText(a)).toContain('Delete this sighting from this phone?');
    expect(a.history.index).toBe(2);
    await a.back();
    expect(screenText(a)).not.toContain('Delete this sighting from this phone?');
    expect(a.has('sightings-screen')).toBe(true);
    expect(a.getAllByTestId('sighting-row')).toHaveLength(2);
    expect(a.history.index).toBe(1);

    fireEvent.click(
      within(a.getAllByTestId('sighting-row')[0] as HTMLElement).getByRole('button', {
        name: 'Delete',
      }),
    );
    await a.settle();
    await a.tap('Keep it');
    expect(screenText(a)).not.toContain('Delete this sighting from this phone?');
    expect(a.history.index).toBe(1);
  });
});

function screenText(a: Page): string {
  return a.container.textContent ?? '';
}

describe('the Share sheet’s inner views (g3)', () => {
  const openShare = async (a: Page) => {
    await a.tab('Sightings');
    const row = a.getAllByTestId('sighting-row')[0] as HTMLElement;
    fireEvent.click(within(row).getByRole('button', { name: 'Share' }));
    await a.settle();
    expect(a.has('share-sheet')).toBe(true);
  };

  it('the QR view: Back returns to the Share sheet, and a second Back closes the sheet', async () => {
    const a = mount();
    await openShare(a);
    await a.tap(SHARE_QR_LABEL);
    expect(a.has('qr-view')).toBe(true);
    await a.back();
    expect(a.has('qr-view')).toBe(false);
    expect(a.has('share-sheet')).toBe(true);
    await a.back();
    expect(a.has('share-sheet')).toBe(false);
    expect(a.has('sightings-screen')).toBe(true);
  });

  it('“Other ways (no connection)”, opened, is a view: Back closes it, then the sheet', async () => {
    const a = mount();
    await openShare(a);
    const details = a.getByTestId('share-text') as HTMLDetailsElement;
    expect(details.open).toBe(false);
    details.open = true;
    fireEvent(details, new Event('toggle'));
    await a.settle();
    const before = a.history.index;
    await a.back();
    expect((a.getByTestId('share-text') as HTMLDetailsElement).open).toBe(false);
    expect(a.has('share-sheet')).toBe(true);
    expect(a.history.index).toBe(before - 1);
    await a.back();
    expect(a.has('share-sheet')).toBe(false);
  });

  it('the QR view opened after “Other ways”: Back returns to the sheet (with “Other ways” closed), the next closes the sheet', async () => {
    const a = mount();
    await openShare(a);
    const details = a.getByTestId('share-text') as HTMLDetailsElement;
    details.open = true;
    fireEvent(details, new Event('toggle'));
    await a.settle();
    await a.tap(SHARE_QR_LABEL);
    await a.back();
    expect(a.has('share-sheet')).toBe(true);
    expect((a.getByTestId('share-text') as HTMLDetailsElement).open).toBe(false);
    await a.back();
    expect(a.has('share-sheet')).toBe(false);
  });
});

describe('the Sight screen returns to the tab it was opened from (g4)', () => {
  it('Emergency → "Sight the smoke" → the phone’s Back is Emergency, not Smoke', async () => {
    const a = mount({});
    await a.tab('Emergency');
    // With a smoke open the Emergency tab offers the text, not "Sight the smoke": use one with none.
    a.store.dispatch({ kind: 'deleteAll' });
    await a.settle();
    await a.tap('Sight the smoke');
    expect(a.has('sight-screen')).toBe(true);
    await a.back();
    expect(a.has('emergency-screen')).toBe(true);
    expect(a.has('smoke-screen')).toBe(false);
  });

  it('Emergency → "Sight the smoke" → the screen’s own Back is Emergency too', async () => {
    const a = mount({});
    a.store.dispatch({ kind: 'deleteAll' });
    await a.tab('Emergency');
    await a.tap('Sight the smoke');
    await a.tap('Back');
    expect(a.has('emergency-screen')).toBe(true);
    // And then Back is the Smoke tab (g5).
    await a.back();
    expect(a.has('smoke-screen')).toBe(true);
  });

  it('from the Smoke tab it is the Smoke tab, as before', async () => {
    const a = mount();
    await a.tap('Sight the smoke');
    await a.back();
    expect(a.has('smoke-screen')).toBe(true);
  });
});

describe('the tabs (g5)', () => {
  it.each(['Sightings', 'Map', 'Emergency'])(
    '%s: the phone’s Back goes to the Smoke tab, the next one is the browser’s',
    async (name) => {
      const a = mount();
      await a.tab(name);
      expect(a.has('smoke-screen')).toBe(false);
      expect(a.history.index).toBe(1);
      await a.back();
      expect(a.has('smoke-screen')).toBe(true);
      expect(a.history.index).toBe(0);
      // Nothing is open: a Back is the browser's and the controller has no entry to pop.
      const moves = a.history.moves.length;
      await a.back();
      expect(a.has('smoke-screen')).toBe(true);
      expect(a.history.moves.slice(moves)).toEqual(['back']);
    },
  );

  it('the tab bar’s Smoke tab is the same, and leaves no entry behind', async () => {
    const a = mount();
    await a.tab('Sightings');
    await a.tab('Smoke');
    expect(a.has('smoke-screen')).toBe(true);
    expect(a.history.index).toBe(0);
  });

  it('a view opened from a tab returns to the tab, and then Back goes to Smoke', async () => {
    const a = mount();
    await a.tab('Sightings');
    const row = a.getAllByTestId('sighting-row')[0] as HTMLElement;
    fireEvent.click(within(row).getByRole('button', { name: 'Share' }));
    await a.settle();
    await a.back();
    expect(a.has('sightings-screen')).toBe(true);
    await a.back();
    expect(a.has('smoke-screen')).toBe(true);
  });
});

describe('a link opened in the page that is already open (g6)', () => {
  /**
   * What a browser does when the user opens a link with a fragment in the open page: a new history
   * entry with the fragment, a `popstate`, then a `hashchange`, which the HTML history step queues
   * as a task of its own; or, in a browser that reports no `popstate` for it, the `hashchange` alone.
   */
  function openLink(a: Page, code: string, popstate: 'before' | 'none'): void {
    const base = 'https://app.example.test/';
    const { history, location, events } = a.fake.page;
    history.entries.length = history.index + 1;
    history.entries.push(`${base}#${code}`);
    history.index += 1;
    location.setRaw(`${base}#${code}`, `#${code}`);
    const pop = () => {
      for (const listener of [...events.popListeners]) listener();
    };
    act(() => {
      if (popstate === 'before') pop();
      events.dispatch();
    });
  }

  const orders = ['before', 'none'] as const;

  it.each(orders)(
    'from the Smoke tab (popstate %s): the Inbox opens, and the first Back closes it',
    async (order) => {
      const a = mount();
      const { code } = canonicalOf(6, OTHER_SMOKE_ID, {}, 'received');
      openLink(a, code, order);
      await a.settle();
      expect(a.has('inbox-sheet')).toBe(true);
      await a.back();
      expect(a.has('inbox-sheet')).toBe(false);
      expect(a.has('smoke-screen')).toBe(true);
    },
  );

  it.each(orders)(
    'with a view already open, the Sight screen (popstate %s): the first Back closes the Inbox',
    async (order) => {
      const a = mount();
      await a.tap('Sight the smoke');
      const { code } = canonicalOf(6, OTHER_SMOKE_ID, {}, 'received');
      openLink(a, code, order);
      await a.settle();
      expect(a.has('inbox-sheet')).toBe(true);
      await a.back();
      expect(a.has('inbox-sheet')).toBe(false);
    },
  );

  it.each(orders)(
    'with the Inbox already open (popstate %s): the first Back closes it',
    async (order) => {
      const a = mount();
      await openInboxWithOtherSmoke(a);
      const { code } = canonicalOf(7, OTHER_SMOKE_ID, {}, 'received');
      openLink(a, code, order);
      await a.settle();
      expect(a.has('inbox-sheet')).toBe(true);
      await a.back();
      expect(a.has('inbox-sheet')).toBe(false);
    },
  );
});
