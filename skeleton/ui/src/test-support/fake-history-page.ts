// A fake of the browser's history and its `popstate` target (Req 23; test support, copied from
// Vigia's `fake-browser.ts` as UI D20 says: test support is copied, not exported). It is the part
// the Page adapter uses: `pushState`, `back`, `addEventListener('popstate')`, with a `back()` that is
// synchronous or deferred as a browser's is, and calls that throw.

import type { HistoryLike, PopEventsLike } from '../adapters/page/page-history';

export interface FakeHistoryPage {
  readonly history: HistoryLike & {
    /** The page's position in the stack of entries. */
    index: number;
    /** Every `pushState` and `back`, in order. */
    readonly moves: ('push' | 'back')[];
    /** With this on, `back` only queues its pop; `flushPops` performs the oldest. */
    deferPops: boolean;
    readonly pendingPops: (() => void)[];
    flushPops(): void;
    pushFailing: boolean;
    backFailing: boolean;
    /** The user's Back button or edge swipe: as `back`. */
    userBack(): void;
  };
  readonly events: PopEventsLike & { readonly popListeners: Set<() => void> };
}

export function createFakeHistoryPage(): FakeHistoryPage {
  const popListeners = new Set<() => void>();
  const history: FakeHistoryPage['history'] = {
    index: 0,
    moves: [],
    deferPops: false,
    pendingPops: [],
    pushFailing: false,
    backFailing: false,
    flushPops() {
      const next = history.pendingPops.shift();
      if (next !== undefined) next();
    },
    pushState(this: unknown) {
      // A method called off its object is what a real `history` refuses.
      if (this !== history) throw new TypeError('Illegal invocation');
      history.moves.push('push');
      if (history.pushFailing) throw new Error('denied');
      // A push while a pop is queued would cut off the entry the pop is about to land on.
      if (history.pendingPops.length > 0) throw new Error('pushState while a back is pending');
      history.index += 1;
    },
    back(this: unknown) {
      if (this !== history) throw new TypeError('Illegal invocation');
      history.moves.push('back');
      if (history.backFailing) throw new Error('denied');
      if (history.index === 0) return;
      const pop = (): void => {
        history.index -= 1;
        for (const listener of [...popListeners]) listener();
      };
      if (history.deferPops) history.pendingPops.push(pop);
      else pop();
    },
    userBack() {
      history.back();
    },
  };
  const events: FakeHistoryPage['events'] = {
    popListeners,
    addEventListener(this: unknown, _type, listener) {
      if (this !== events) throw new TypeError('Illegal invocation');
      popListeners.add(listener);
    },
    removeEventListener(this: unknown, _type, listener) {
      if (this !== events) throw new TypeError('Illegal invocation');
      popListeners.delete(listener);
    },
  };
  return { history, events };
}
