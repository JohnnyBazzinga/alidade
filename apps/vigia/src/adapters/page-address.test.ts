// The Page adapter (Req 1.3, 10.3, design §6): the page's address and fragment, the replacement of
// the address without the fragment, and the change of the fragment.

import { describe, expect, it } from 'vitest';
import { createFakePage } from '../test-support/fake-browser';
import { createPage } from './page-address';

function pageOf(href?: string) {
  const fake = createFakePage(href);
  return { fake, page: createPage(fake.location, fake.history, fake.events) };
}

describe('address and fragment', () => {
  it('address() is the whole address, with query and fragment', () => {
    const { page } = pageOf('https://app.example.test/p?q=1#ABC');
    expect(page.address()).toBe('https://app.example.test/p?q=1#ABC');
  });

  it('fragment() is the text after the # and nothing before it', () => {
    expect(pageOf('https://app.example.test/#ABC-DEF').page.fragment()).toBe('ABC-DEF');
    expect(pageOf('https://app.example.test/').page.fragment()).toBe('');
    expect(pageOf('https://app.example.test/#').page.fragment()).toBe('');
  });

  it('reads the location again each time', () => {
    const { fake, page } = pageOf('https://app.example.test/');
    fake.location.setRaw('https://app.example.test/#NEW', '#NEW');
    expect(page.fragment()).toBe('NEW');
    expect(page.address()).toBe('https://app.example.test/#NEW');
  });
});

describe('replaceAddress (Req 10.3)', () => {
  it('replaces the history entry with the address, no state and no title', () => {
    const { fake, page } = pageOf('https://app.example.test/p?q=1#SECRET');
    page.replaceAddress('https://app.example.test/p?q=1');
    expect(fake.history.calls).toEqual([
      { state: null, unused: '', url: 'https://app.example.test/p?q=1' },
    ]);
  });

  it('never passes a fragment on, even when asked to', () => {
    const { fake, page } = pageOf();
    page.replaceAddress('https://app.example.test/p#SECRET');
    expect(fake.history.calls).toEqual([
      { state: null, unused: '', url: 'https://app.example.test/p' },
    ]);
  });

  it('a history that throws does not throw out of the adapter', () => {
    const { fake, page } = pageOf();
    fake.history.failing = true;
    expect(() => page.replaceAddress('https://app.example.test/')).not.toThrow();
    expect(fake.history.calls).toHaveLength(1);
  });

  // The lead's decision after task group 12: the adapter says whether the code has left the
  // address, so that the Inbox sheet can say so when it has not.
  it('reports that the fragment is gone when the history replaced the address', () => {
    const { fake, page } = pageOf('https://app.example.test/p#SECRET');
    expect(page.replaceAddress('https://app.example.test/p')).toBe(true);
    expect(page.fragment()).toBe('');
    expect(fake.location.hashWrites).toEqual([]);
  });

  it('falls back to clearing the fragment through the location when the history throws', () => {
    const { fake, page } = pageOf('https://app.example.test/p#SECRET');
    fake.history.failing = true;
    expect(page.replaceAddress('https://app.example.test/p')).toBe(true);
    expect(fake.location.hashWrites).toEqual(['']);
    expect(page.fragment()).toBe('');
    expect(page.address()).not.toContain('SECRET');
  });

  it('reports that the fragment is still there when both the history and the location refuse', () => {
    const { fake, page } = pageOf('https://app.example.test/p#SECRET');
    fake.history.failing = true;
    fake.location.hashFailing = true;
    expect(() => page.replaceAddress('https://app.example.test/p')).not.toThrow();
    expect(page.replaceAddress('https://app.example.test/p')).toBe(false);
    expect(page.fragment()).toBe('SECRET');
  });

  it('clears through the location when the history call returns but the fragment remains', () => {
    const { fake, page } = pageOf('https://app.example.test/p#SECRET');
    fake.history.ignoring = true;
    expect(page.replaceAddress('https://app.example.test/p')).toBe(true);
    expect(fake.location.hashWrites).toEqual(['']);
  });
});

describe('onFragmentChange', () => {
  it('calls the listener on hashchange, and not after it is unsubscribed', () => {
    const { fake, page } = pageOf();
    let heard = 0;
    const off = page.onFragmentChange(() => {
      heard += 1;
    });
    fake.events.dispatch();
    fake.events.dispatch();
    expect(heard).toBe(2);
    off();
    fake.events.dispatch();
    expect(heard).toBe(2);
    expect(fake.events.listeners.size).toBe(0);
  });

  it('a listener that throws does not stop the others', () => {
    const { fake, page } = pageOf();
    let heard = 0;
    page.onFragmentChange(() => {
      throw new Error('bad listener');
    });
    page.onFragmentChange(() => {
      heard += 1;
    });
    expect(() => fake.events.dispatch()).not.toThrow();
    expect(heard).toBe(1);
  });
});

describe('the history of the views (Req 22.20)', () => {
  it('pushEntry pushes one entry and leaves the address as it is', () => {
    const { fake, page } = pageOf('https://app.example.test/p?q=1');
    expect(page.pushEntry()).toBe(true);
    expect(fake.history.entries).toEqual([
      'https://app.example.test/p?q=1',
      'https://app.example.test/p?q=1',
    ]);
    expect(fake.history.index).toBe(1);
    expect(page.address()).toBe('https://app.example.test/p?q=1');
  });

  it('goBack goes one entry back', () => {
    const { fake, page } = pageOf();
    page.pushEntry();
    page.pushEntry();
    expect(page.goBack()).toBe(true);
    expect(fake.history.index).toBe(1);
    expect(fake.history.moves).toEqual(['push', 'push', 'back']);
  });

  it('calls the listener of onPop on every pop, the user\u2019s or its own, and not after unsubscribing', () => {
    const { fake, page } = pageOf();
    let pops = 0;
    const off = page.onPop(() => (pops += 1));
    page.pushEntry();
    page.pushEntry();
    fake.history.userBack();
    page.goBack();
    expect(pops).toBe(2);
    off();
    page.pushEntry();
    fake.history.userBack();
    expect(pops).toBe(2);
    expect(fake.events.popListeners.size).toBe(0);
  });

  it('a history that refuses does not throw out of the adapter, and says so', () => {
    const { fake, page } = pageOf();
    fake.history.pushFailing = true;
    expect(page.pushEntry()).toBe(false);
    fake.history.pushFailing = false;
    page.pushEntry();
    fake.history.backFailing = true;
    expect(page.goBack()).toBe(false);
    expect(fake.history.index).toBe(1);
  });

  it('a listener that throws does not stop the others', () => {
    const { fake, page } = pageOf();
    const seen: string[] = [];
    page.onPop(() => {
      throw new Error('boom');
    });
    page.onPop(() => seen.push('second'));
    page.pushEntry();
    fake.history.userBack();
    expect(seen).toEqual(['second']);
  });
});
