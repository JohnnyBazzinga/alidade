// Whether the user has done the compass check in this page session (Req 3.12). Nothing is stored:
// a reload shows the card again. A module value and not a store of the app, because the Sight
// screen closes and opens many times in one page session and the card must not come back.

import { useSyncExternalStore } from 'react';

let checked = false;
const listeners = new Set<() => void>();

const subscribe = (listener: () => void) => {
  listeners.add(listener);
  return () => void listeners.delete(listener);
};

/** The user did the compass check (the card's Done). */
export function markCompassChecked(): void {
  if (checked) return;
  checked = true;
  for (const listener of [...listeners]) listener();
}

/** A new page session: the card is shown again. Used by a reload's fresh module and by tests. */
export function resetCompassChecked(): void {
  if (!checked) return;
  checked = false;
  for (const listener of [...listeners]) listener();
}

/** Whether the compass check was done in this page session. */
export function useCompassChecked(): boolean {
  return useSyncExternalStore(
    subscribe,
    () => checked,
    () => checked,
  );
}
