// The tap guard (Req 13.21, added 2026-12-01, the judges' list part 5, item 8). When a tap changes
// the view, the second tap of a double tap lands on the control of the new view that is at the
// same place: two taps on "The same smoke" saved a sighting and opened the Inbox; two on Capture
// were Capture and then Done. A view marks the guard when it changes; for a short moment after
// that, a click inside the provider is ignored. No guard, nothing ignored: a test or an application
// that does not ask for it is as before.

import {
  createContext,
  useContext,
  useLayoutEffect,
  useRef,
  type MouseEvent,
  type ReactNode,
} from 'react';

/**
 * How long a tap is ignored after a view has changed under the finger: the second tap of a double
 * tap comes within about 100 to 300 ms, and a deliberate tap on the new view takes longer to aim.
 * Unit: ms. Basis: judgement (350, the lead's figure of 2026-12-01).
 */
export const TAP_GUARD_WINDOW_MS = 350;

export interface TapGuard {
  /** A view has just changed: taps are ignored for the window that follows. */
  mark(): void;
  /** Whether the window is open now. */
  blocked(): boolean;
}

export interface TapGuardOptions {
  /** The window, in ms; anything that is not a positive finite number is no window. */
  readonly windowMs: number;
  /** The time, in ms, from any one clock (`performance.now` in a page). */
  readonly now: () => number;
}

export function createTapGuard({ windowMs, now }: TapGuardOptions): TapGuard {
  const useful = Number.isFinite(windowMs) && windowMs > 0;
  let markedMs: number | null = null;
  return {
    mark() {
      const t = now();
      markedMs = Number.isFinite(t) ? t : null;
    },
    blocked() {
      if (!useful || markedMs === null) return false;
      const t = now();
      return Number.isFinite(t) && t - markedMs < windowMs;
    },
  };
}

const TapGuardContext = createContext<TapGuard | null>(null);

/**
 * Ignores the clicks inside it while the guard's window is open. The wrapper adds no box:
 * `display: contents`, so that the layout of the page is the same with and without it.
 */
export function TapGuardProvider({
  guard,
  children,
}: {
  readonly guard: TapGuard | undefined;
  readonly children: ReactNode;
}) {
  const ignore = (event: MouseEvent): void => {
    if (guard !== undefined && guard.blocked()) {
      event.stopPropagation();
      event.preventDefault();
    }
  };
  return (
    <TapGuardContext.Provider value={guard ?? null}>
      <div data-tap-guard="" style={{ display: 'contents' }} onClickCapture={ignore}>
        {children}
      </div>
    </TapGuardContext.Provider>
  );
}

/**
 * Marks the guard when `viewKey` changes, not at the first render: a view that is shown from the
 * start has not replaced anything under a finger. Without a provider, or a guard, it does nothing.
 */
export function useMarkView(viewKey: string): void {
  const guard = useContext(TapGuardContext);
  const previous = useRef<string | null>(null);
  useLayoutEffect(() => {
    if (previous.current !== null && previous.current !== viewKey) guard?.mark();
    previous.current = viewKey;
  }, [guard, viewKey]);
}
