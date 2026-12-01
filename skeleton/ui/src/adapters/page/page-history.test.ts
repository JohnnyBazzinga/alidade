// The Page adapter of the phone's own Back (Req 23.1, 23.3, 23.5): the history entries of the views
// and `popstate`, from the browser's history and event target passed in, with calls that throw.

import { describe, expect, it, vi } from 'vitest';
import { createFakeHistoryPage } from '../../test-support/fake-history-page';
import { createHistoryPage } from './page-history';

describe('createHistoryPage (Req 23.1)', () => {
  it('pushes an entry and goes back, calling the methods on their own objects', () => {
    const fake = createFakeHistoryPage();
    const page = createHistoryPage(fake.history, fake.events);
    expect(page.pushEntry()).toBe(true);
    expect(fake.history.index).toBe(1);
    expect(page.goBack()).toBe(true);
    expect(fake.history.index).toBe(0);
    expect(fake.history.moves).toEqual(['push', 'back']);
  });

  it('tells the listener of every pop, the user\u2019s or its own, until it is removed', () => {
    const fake = createFakeHistoryPage();
    const page = createHistoryPage(fake.history, fake.events);
    const listener = vi.fn();
    const off = page.onPop(listener);
    page.pushEntry();
    fake.history.userBack();
    expect(listener).toHaveBeenCalledTimes(1);
    page.pushEntry();
    page.goBack();
    expect(listener).toHaveBeenCalledTimes(2);
    off();
    expect(fake.events.popListeners.size).toBe(0);
  });

  it('says false when the browser refuses a push or a back, and throws nothing', () => {
    const fake = createFakeHistoryPage();
    const page = createHistoryPage(fake.history, fake.events);
    fake.history.pushFailing = true;
    expect(page.pushEntry()).toBe(false);
    fake.history.backFailing = true;
    expect(page.goBack()).toBe(false);
  });

  it('does not let a throwing listener out of the event', () => {
    const fake = createFakeHistoryPage();
    const page = createHistoryPage(fake.history, fake.events);
    page.onPop(() => {
      throw new Error('boom');
    });
    page.pushEntry();
    expect(() => fake.history.userBack()).not.toThrow();
  });
});
