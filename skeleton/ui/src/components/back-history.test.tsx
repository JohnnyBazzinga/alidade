// The phone's own Back (Req 23.2 to 23.5; Vigia Req 22.20, design D26.12): the entries of the
// history follow the views, a pop that is the user's runs the last view's handler, and the pops
// that the app asks for do not. Ported from Vigia's test of 2026-11-28.

import { act, cleanup, render } from '@testing-library/react';
import { afterEach, describe, expect, it } from 'vitest';
import { createHistoryPage, type BackPage } from '../adapters/page/page-history';
import { createFakeHistoryPage, type FakeHistoryPage } from '../test-support/fake-history-page';
import {
  BackHistoryProvider,
  createBackHistory,
  useBackViews,
  type BackView,
} from './back-history';

afterEach(cleanup);

/** Lets the controller's deferred step run. */
const tick = async (): Promise<void> => {
  await Promise.resolve();
  await Promise.resolve();
};

function setup(deferPops = false) {
  const fake = createFakeHistoryPage();
  fake.history.deferPops = deferPops;
  const page = createHistoryPage(fake.history, fake.events);
  const controller = createBackHistory(page);
  const log: string[] = [];
  const view = (key: string, onBack?: () => void): BackView => ({
    key,
    onBack: onBack ?? (() => log.push(key)),
  });
  return { fake, page, controller, log, view };
}

describe('the controller', () => {
  it('pushes nothing while no view is open', async () => {
    const { fake } = setup();
    await tick();
    expect(fake.history.moves).toEqual([]);
  });

  it('pushes one entry for a view, and none for a tab change that registers nothing', async () => {
    const { fake, controller, view } = setup();
    controller.register(view('sight'));
    await tick();
    expect(fake.history.moves).toEqual(['push']);
    expect(fake.history.index).toBe(1);
  });

  it('runs the last view\u2019s handler on the user\u2019s Back, and pops nothing more', async () => {
    const { fake, controller, log, view } = setup();
    controller.register(view('share'));
    controller.register(view('qr'));
    await tick();
    expect(fake.history.index).toBe(2);
    fake.history.userBack();
    expect(log).toEqual(['qr']);
    expect(fake.history.moves).toEqual(['push', 'push', 'back']);
    expect(fake.history.index).toBe(1);
  });

  it('pops the entry when the view closes on screen, and the next Back runs no handler', async () => {
    const { fake, controller, log, view } = setup();
    const off = controller.register(view('sight'));
    await tick();
    off();
    await tick();
    expect(fake.history.index).toBe(0);
    expect(log).toEqual([]);
    fake.history.userBack();
    expect(log).toEqual([]);
    expect(fake.history.index).toBe(0);
  });

  it('pops both entries when two views close together, and runs no handler for them', async () => {
    const { fake, controller, log, view } = setup();
    const offs = [controller.register(view('sight')), controller.register(view('question'))];
    await tick();
    for (const off of offs) off();
    await tick();
    expect(fake.history.index).toBe(0);
    expect(log).toEqual([]);
  });

  it('leaves the history alone when a view closes and another opens in the same step', async () => {
    const { fake, controller, view } = setup();
    const off = controller.register(view('share'));
    await tick();
    off();
    controller.register(view('inbox'));
    await tick();
    expect(fake.history.moves).toEqual(['push']);
    expect(fake.history.index).toBe(1);
  });

  it('waits for a pending pop before it pushes, as an asynchronous browser needs', async () => {
    const { fake, controller, log, view } = setup(true);
    const off = controller.register(view('share'));
    await tick();
    off();
    await tick();
    expect(fake.history.pendingPops).toHaveLength(1);
    controller.register(view('privacy'));
    await tick();
    expect(fake.history.moves).toEqual(['push', 'back']);
    fake.history.flushPops();
    await tick();
    expect(fake.history.moves).toEqual(['push', 'back', 'push']);
    expect(fake.history.index).toBe(1);
    expect(log).toEqual([]);
  });

  it('does nothing on a pop when no view is open: the app is being left', async () => {
    const { fake, controller, log, view } = setup();
    controller.register(view('sight'))();
    await tick();
    fake.history.userBack();
    fake.history.userBack();
    expect(log).toEqual([]);
  });

  it('a page that refuses the push leaves no entry to pop, and the Back is the browser\u2019s', async () => {
    const { fake, controller, log, view } = setup();
    fake.history.pushFailing = true;
    controller.register(view('sight'));
    await tick();
    fake.history.userBack();
    expect(log).toEqual([]);
  });

  it('a handler that throws does not break the controller', async () => {
    const { fake, controller, log, view } = setup();
    controller.register(
      view('sight', () => {
        throw new Error('boom');
      }),
    );
    controller.register(view('question'));
    await tick();
    fake.history.userBack();
    expect(log).toEqual(['question']);
  });

  it('stops listening when disposed', async () => {
    const { fake, controller, view } = setup();
    controller.register(view('sight'));
    await tick();
    controller.dispose();
    expect(fake.events.popListeners.size).toBe(0);
  });
});

describe('the hook', () => {
  function Probe({
    views,
    page,
  }: {
    readonly views: readonly BackView[];
    readonly page: BackPage;
  }) {
    return (
      <BackHistoryProvider page={page}>
        <Inner views={views} />
      </BackHistoryProvider>
    );
  }
  function Inner({ views }: { readonly views: readonly BackView[] }) {
    useBackViews(views);
    return null;
  }
  const pageOf = (): { fake: FakeHistoryPage; page: BackPage } => {
    const fake = createFakeHistoryPage();
    return { fake, page: createHistoryPage(fake.history, fake.events) };
  };

  it('registers the views it is given, keeps the entries already pushed, and unregisters on unmount', async () => {
    const { fake, page } = pageOf();
    const log: string[] = [];
    const v = (key: string): BackView => ({ key, onBack: () => log.push(key) });
    const { rerender, unmount } = render(<Probe page={page} views={[v('share')]} />);
    await act(tick);
    rerender(<Probe page={page} views={[v('share'), v('privacy')]} />);
    await act(tick);
    expect(fake.history.moves).toEqual(['push', 'push']);
    act(() => fake.history.userBack());
    expect(log).toEqual(['privacy']);
    rerender(<Probe page={page} views={[v('share')]} />);
    await act(tick);
    expect(fake.history.index).toBe(1);
    unmount();
    await act(tick);
    expect(fake.history.index).toBe(0);
  });

  it('calls the latest handler, not the one of the render that registered', async () => {
    const { fake, page } = pageOf();
    const log: string[] = [];
    const { rerender } = render(
      <Probe page={page} views={[{ key: 'sight', onBack: () => log.push('old') }]} />,
    );
    await act(tick);
    rerender(<Probe page={page} views={[{ key: 'sight', onBack: () => log.push('new') }]} />);
    act(() => fake.history.userBack());
    expect(log).toEqual(['new']);
  });

  it('does nothing without a provider', () => {
    function Alone() {
      useBackViews([{ key: 'sight', onBack: () => undefined }]);
      return null;
    }
    expect(() => render(<Alone />)).not.toThrow();
  });
});

describe('a popstate that lands on a fragment (Req 23.6, 2026-12-02)', () => {
  it('is not the user’s Back: the view on screen stays and keeps its entry', async () => {
    const fake = createFakeHistoryPage();
    let fragment = '';
    const page: BackPage = {
      ...createHistoryPage(fake.history, fake.events),
      fragment: () => fragment,
    };
    const controller = createBackHistory(page);
    const log: string[] = [];
    controller.register({ key: 'sheet', onBack: () => log.push('sheet') });
    await tick();
    expect(fake.history.index).toBe(1);
    // A link is opened in the page: an entry with the fragment, and its popstate.
    fragment = 'code';
    fake.history.index += 1;
    for (const listener of [...fake.events.popListeners]) listener();
    expect(log).toEqual([]);
    // The app cleans the address; the next popstate is a Back again.
    fragment = '';
    fake.history.userBack();
    expect(log).toEqual(['sheet']);
  });

  it('a page that does not tell its fragment is as it was', async () => {
    const { fake, controller, log, view } = setup();
    controller.register(view('sheet'));
    await tick();
    fake.history.userBack();
    expect(log).toEqual(['sheet']);
  });
});
