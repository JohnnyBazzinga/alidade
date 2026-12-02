// The session keeper (Req 10.3 and 17.12, 2026-12-02): text under keys in the session of the tab,
// which never throws, and the Inbox's keep over it.

import { describe, expect, it } from 'vitest';
import { createFakeStorage } from '../test-support/fake-browser';
import {
  createInboxKeep,
  createMemorySessionKeeper,
  createSessionKeeper,
  createSessionKeeperFromHost,
  WAITING_KEY,
} from './storage';

describe('the session keeper', () => {
  it('keeps text under a key, reads it back and removes it', () => {
    const fake = createFakeStorage();
    const keeper = createSessionKeeper(fake);
    expect(keeper.read('k')).toBeNull();
    expect(keeper.write('k', 'text')).toBe(true);
    expect(keeper.read('k')).toBe('text');
    keeper.remove('k');
    expect(keeper.read('k')).toBeNull();
  });

  it('never throws: a storage that denies reads null, refuses a write and ignores a remove', () => {
    const fake = createFakeStorage();
    fake.failing = { getItem: 'SecurityError', setItem: 'QuotaExceededError', removeItem: 'x' };
    const keeper = createSessionKeeper(fake);
    expect(keeper.read('k')).toBeNull();
    expect(keeper.write('k', 'text')).toBe(false);
    expect(() => keeper.remove('k')).not.toThrow();
  });

  it('falls back to memory when the host has no session storage or throws reading it', () => {
    const none = createSessionKeeperFromHost({});
    none.write('k', 'v');
    expect(none.read('k')).toBe('v');
    const hostile = createSessionKeeperFromHost({
      get sessionStorage(): never {
        throw new Error('denied');
      },
    });
    hostile.write('k', 'v');
    expect(hostile.read('k')).toBe('v');
  });

  it('uses the browser’s storage when the host has one, under the key given and no other', () => {
    const fake = createFakeStorage();
    const keeper = createSessionKeeperFromHost({ sessionStorage: fake });
    keeper.write('vigia.simulator', '{}');
    expect([...fake.items.keys()]).toEqual(['vigia.simulator']);
  });
});

describe('the Inbox’s keep', () => {
  it('keeps the codes as a list and an empty list removes the key', () => {
    const keeper = createMemorySessionKeeper();
    const keep = createInboxKeep(keeper, WAITING_KEY);
    expect(keep.read()).toEqual([]);
    keep.write(['A', 'B']);
    expect(keep.read()).toEqual(['A', 'B']);
    keep.write([]);
    expect(keeper.read(WAITING_KEY)).toBeNull();
  });

  it.each(['not json', '{"a":1}', '5', 'null'])('reads nothing from %s', (text) => {
    const keeper = createMemorySessionKeeper();
    keeper.write(WAITING_KEY, text);
    expect(createInboxKeep(keeper, WAITING_KEY).read()).toEqual([]);
  });

  it('drops what is not text from a list', () => {
    const keeper = createMemorySessionKeeper();
    keeper.write(WAITING_KEY, '["A", 5, null, "B"]');
    expect(createInboxKeep(keeper, WAITING_KEY).read()).toEqual(['A', 'B']);
  });
});
