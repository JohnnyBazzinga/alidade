// The codes waiting in the Inbox survive a reload of the tab (Req 10.3 as amended 2026-12-02, the
// reviewers' flow audit): open `/vigia/#<code>`, tap Close, reload: the code is still waiting. A
// second store over the same keeper is the reload; the fragment is gone from the address then.

import { describe, expect, it } from 'vitest';
import {
  createInboxKeep,
  createMemorySessionKeeper,
  WAITING_KEY,
  type SessionKeeper,
} from '../adapters/storage';
import { createFakeEnvironment } from '../test-support/fake-environment';
import { canonicalOf, INCIDENT_ID } from '../test-support/incident-fixtures';
import { createVigiaStore } from './store';

const linkOf = (code: string) => `https://app.example.test/p#${code}`;

/** A store started over `keeper`, as a page start; `href` is the address it was opened with. */
function started(keeper: SessionKeeper, href = 'https://app.example.test/p') {
  const fake = createFakeEnvironment({ href, inboxKeep: createInboxKeep(keeper, WAITING_KEY) });
  const store = createVigiaStore(fake.environment);
  store.start();
  return { ...fake, store };
}

describe('a code waiting in the Inbox is kept until it is added or ignored (Req 10.3)', () => {
  it('a link opened, then a reload with no fragment: the sighting is still waiting', () => {
    const keeper = createMemorySessionKeeper();
    const { code } = canonicalOf(3, INCIDENT_ID, {}, 'received');
    const first = started(keeper, linkOf(code));
    expect(first.store.getSnapshot().inbox.map((i) => i.code)).toEqual([code]);
    first.store.stop();

    const second = started(keeper);
    expect(second.store.getSnapshot().inbox.map((i) => i.code)).toEqual([code]);
    // Restoring is not a new arrival: the sheet is not opened by it.
    expect(second.store.getSnapshot().linkArrivals).toBe(0);
  });

  it('Ignore removes it: the next reload finds nothing', () => {
    const keeper = createMemorySessionKeeper();
    const { code } = canonicalOf(3, INCIDENT_ID, {}, 'received');
    const first = started(keeper, linkOf(code));
    first.store.ignore(code);
    expect(keeper.read(WAITING_KEY)).toBeNull();
    expect(started(keeper).store.getSnapshot().inbox).toEqual([]);
  });

  it('Add removes it, and a code that is still waiting stays', () => {
    const keeper = createMemorySessionKeeper();
    const one = canonicalOf(3, INCIDENT_ID, {}, 'received').code;
    const other = canonicalOf(4, INCIDENT_ID, {}, 'received').code;
    const first = started(keeper, linkOf(one));
    first.store.paste(other);
    expect(first.store.addFromInbox(one, true).ok).toBe(true);
    const second = started(keeper);
    expect(second.store.getSnapshot().inbox.map((i) => i.code)).toEqual([other]);
  });

  it('"Delete everything on this phone" removes the key', () => {
    const keeper = createMemorySessionKeeper();
    const { code } = canonicalOf(3, INCIDENT_ID, {}, 'received');
    const first = started(keeper, linkOf(code));
    expect(keeper.read(WAITING_KEY)).not.toBeNull();
    first.store.dispatch({ kind: 'deleteAll' });
    expect(keeper.read(WAITING_KEY)).toBeNull();
  });

  it('a kept code that does not decode is dropped without a word, and the page starts', () => {
    const keeper = createMemorySessionKeeper();
    keeper.write(WAITING_KEY, JSON.stringify(['not a code', 12]));
    const s = started(keeper).store.getSnapshot();
    expect(s.inbox).toEqual([]);
    expect(s.notices).toEqual([]);
    expect(s.receiveFailure).toBeNull();
  });

  it('with no keeper the Inbox is memory only, as before', () => {
    const { code } = canonicalOf(3, INCIDENT_ID, {}, 'received');
    const fake = createFakeEnvironment({ href: linkOf(code) });
    const store = createVigiaStore(fake.environment);
    store.start();
    expect(store.getSnapshot().inbox).toHaveLength(1);
  });
});
