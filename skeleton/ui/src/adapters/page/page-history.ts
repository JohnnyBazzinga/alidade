// The Page adapter of the phone's own Back (Req 23.1, design D26.12 of Vigia, moved here on
// 2026-12-01): the history entries of the views and `popstate`. It takes the browser's history and
// event target as arguments and reads no global (Req 1.2).

export interface HistoryLike {
  pushState(state: unknown, unused: string, url?: string | null): void;
  back(): void;
}

export interface PopEventsLike {
  addEventListener(type: 'popstate', listener: () => void): void;
  removeEventListener(type: 'popstate', listener: () => void): void;
}

/** What the controller of the views' entries needs of a page. */
export interface BackPage {
  /**
   * Pushes one history entry with the same address and no state: the phone's own Back pops it.
   * Returns whether the browser accepted it.
   */
  pushEntry(): boolean;
  /** Goes one entry back. Returns whether the call was accepted; the pop arrives as `onPop`. */
  goBack(): boolean;
  /** Calls the listener on every `popstate`, the user's or the one `goBack` causes. */
  onPop(listener: () => void): () => void;
  /**
   * The text after `#` of the page's address, when the page has one to tell (Req 23.6): a
   * `popstate` that lands on an address that holds one is a navigation to a fragment, not the
   * user's Back.
   */
  fragment?(): string;
}

export function createHistoryPage(history: HistoryLike, events: PopEventsLike): BackPage {
  return {
    pushEntry() {
      try {
        history.pushState(null, '');
        return true;
      } catch {
        return false;
      }
    },
    goBack() {
      try {
        history.back();
        return true;
      } catch {
        return false;
      }
    },
    onPop(listener) {
      const wrapped = (): void => {
        try {
          listener();
        } catch {
          // A listener's failure is its own.
        }
      };
      events.addEventListener('popstate', wrapped);
      return () => {
        events.removeEventListener('popstate', wrapped);
      };
    },
  };
}
