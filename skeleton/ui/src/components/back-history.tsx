// The phone's own Back (Req 23; Vigia Req 22.20, design D26.12, moved here on 2026-12-01 when Nonius
// needed it too). A view that opens registers itself; the controller keeps one history entry for
// each registered view. The browser's Back pops the last one and runs that view's own handler; a
// view closed on screen has its entry popped by the controller, and those pops run no handler.
// `history` is touched through the Page adapter alone.

import { createContext, useContext, useEffect, useMemo, useRef, type ReactNode } from 'react';
import type { BackPage } from '../adapters/page/page-history';

/** A view that the phone's Back closes: `onBack` is the handler of the view's own control. */
export interface BackView {
  readonly key: string;
  readonly onBack: () => void;
}

export interface BackHistory {
  /** Registers a view (after those already open); returns the function that unregisters it. */
  register(view: BackView): () => void;
  /** Brings the entries to the views once more and stops listening. */
  dispose(): void;
}

export function createBackHistory(page: BackPage): BackHistory {
  const open: BackView[] = [];
  /** The entries this controller pushed and has not seen popped. */
  let entries = 0;
  /** The pops that this controller asked for and has not yet heard: they run no handler. */
  let silent = 0;
  let scheduled = false;
  let stopListening: (() => void) | null = null;

  const sync = (): void => {
    scheduled = false;
    // A browser's `back()` is asynchronous: a push before the pop lands would be cut off.
    if (silent > 0) return;
    while (entries < open.length) {
      if (!page.pushEntry()) return;
      entries += 1;
    }
    while (entries > open.length) {
      silent += 1;
      entries -= 1;
      if (!page.goBack()) {
        silent -= 1;
        entries += 1;
        return;
      }
    }
  };
  // One step after the views change, so that a view closing as another opens in the same step
  // leaves the history as it is.
  const schedule = (): void => {
    if (scheduled) return;
    scheduled = true;
    void Promise.resolve().then(sync);
  };

  const onPop = (): void => {
    // A `popstate` that lands on an address that holds a fragment is the browser's entry for a
    // link opened in the open page, not the user's Back (Req 23.6): the view on screen stays. The
    // entries that this controller pushes, and the ones an app has cleaned, hold none.
    if (silent === 0 && (page.fragment?.() ?? '') !== '') return;
    if (silent > 0) {
      silent -= 1;
      schedule();
      return;
    }
    if (entries === 0) return;
    entries -= 1;
    const top = open[open.length - 1];
    if (top === undefined) return;
    try {
      top.onBack();
    } catch {
      // A handler's failure is its own.
    }
  };

  return {
    register(view) {
      stopListening ??= page.onPop(onPop);
      const mine: BackView = { ...view };
      open.push(mine);
      schedule();
      return () => {
        const at = open.indexOf(mine);
        if (at < 0) return;
        open.splice(at, 1);
        schedule();
      };
    },
    dispose() {
      sync();
      stopListening?.();
      stopListening = null;
    },
  };
}

const BackHistoryContext = createContext<BackHistory | null>(null);

/** Gives the views below it a history over `page`. Without one, `useBackViews` does nothing. */
export function BackHistoryProvider({
  page,
  children,
}: {
  readonly page: BackPage;
  readonly children: ReactNode;
}) {
  const controller = useMemo(() => createBackHistory(page), [page]);
  useEffect(
    () => () => {
      controller.dispose();
    },
    [controller],
  );
  return <BackHistoryContext.Provider value={controller}>{children}</BackHistoryContext.Provider>;
}

/**
 * The views that are open now, in the order they opened. A key that appears is registered, one that
 * goes is unregistered, and the others keep their entries; the handler called is the latest one.
 */
export function useBackViews(views: readonly BackView[]): void {
  const controller = useContext(BackHistoryContext);
  const latest = useRef(views);
  latest.current = views;
  const registered = useRef(new Map<string, () => void>());
  const keys = views.map((v) => v.key).join('|');
  useEffect(() => {
    if (controller === null) return;
    const wanted = new Set(latest.current.map((v) => v.key));
    for (const [key, off] of [...registered.current]) {
      if (!wanted.has(key)) {
        off();
        registered.current.delete(key);
      }
    }
    for (const view of latest.current) {
      if (registered.current.has(view.key)) continue;
      registered.current.set(
        view.key,
        controller.register({
          key: view.key,
          onBack: () => latest.current.find((v) => v.key === view.key)?.onBack(),
        }),
      );
    }
  }, [controller, keys]);
  useEffect(() => {
    const map = registered.current;
    return () => {
      for (const off of map.values()) off();
      map.clear();
    };
  }, [controller]);
}
