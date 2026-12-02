// The frozen sight that is dropped with a word (Nonius Req 17.5, 2026-12-02). The panes that hold a
// Sight session report whether it is frozen; the App, which drops the sight when it leaves the
// screen or when the Simulator's Sight time changes, reads that and says so on the screen that
// follows. Nothing is saved by any of it.

import { createContext } from 'react';

/** The line shown on the screen that follows a dropped frozen sight. */
export const FROZEN_NOT_SAVED_TEXT = 'The frozen sight was not saved.';

export interface FrozenGuard {
  /** Whether the Session on screen is frozen and not captured. */
  report(frozen: boolean): void;
}

export const FrozenGuardContext = createContext<FrozenGuard | null>(null);
