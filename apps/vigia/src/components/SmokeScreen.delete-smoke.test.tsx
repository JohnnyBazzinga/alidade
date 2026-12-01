// Req 4.14 and 4.16 (added 2026-12-01): "Delete this smoke", with one confirmation, for the open
// smoke in "Details and limits" and beside each smoke under "Other smokes on this phone"; the last
// sighting deleted takes the smoke with it and the Smoke screen is its first view.

import { fireEvent, within } from '@testing-library/react';
import { describe, expect, it } from 'vitest';
import { HOME_TITLE } from '../math/texts';
import { postsIncident } from '../test-support/geometry-fixtures';
import { canonicalOf } from '../test-support/incident-fixtures';
import { START_UTC_MS } from '../test-support/fake-environment';
import { renderScreen, storedWith } from '../test-support/render-screen';
import { SmokeScreen } from './SmokeScreen';

const OTHER_ID = 'C222222222';

function show() {
  const s = renderScreen(
    <SmokeScreen onSight={() => undefined} onInbox={() => undefined} onPrivacy={() => undefined} />,
    { storedItems: storedWith([postsIncident(['west', 'east'])]) },
  );
  return s;
}

/** "Details and limits" is a closed disclosure until the tile is tapped. */
async function openDetails(s: ReturnType<typeof show>): Promise<HTMLElement> {
  await s.settle(() => fireEvent.click(s.getByRole('button', { name: 'Details and limits' })));
  return s.getByTestId('details-and-limits');
}

/** A second smoke of one sighting, made through the store, as the app makes one. */
async function addOtherSmoke(s: ReturnType<typeof show>): Promise<void> {
  await s.settle(() => {
    s.store.dispatch({ kind: 'createIncident', incidentId: OTHER_ID, nowUtcMs: START_UTC_MS });
    const { sighting, code } = canonicalOf(7, OTHER_ID);
    s.store.dispatch({ kind: 'addLocal', sighting, code, nowUtcMs: START_UTC_MS });
    s.store.dispatch({ kind: 'openIncident', incidentId: postsIncident(['west']).incidentId });
  });
}

describe('"Delete this smoke" for the open smoke (Req 4.16)', () => {
  it('is in "Details and limits", asks once with the number of sightings, and Keep it changes nothing', async () => {
    const s = show();
    const details = await openDetails(s);
    expect(within(details).getByRole('button', { name: 'Delete this smoke' })).toBeTruthy();
    await s.settle(() =>
      fireEvent.click(within(details).getByRole('button', { name: 'Delete this smoke' })),
    );
    expect(details.textContent).toContain(
      'Delete this smoke and its 2 sightings from this phone? This cannot be undone.',
    );
    await s.settle(() => fireEvent.click(within(details).getByRole('button', { name: 'Keep it' })));
    expect(s.store.getSnapshot().state.incidents).toHaveLength(1);
    expect(details.textContent).not.toContain('This cannot be undone.');
  });

  it('confirmed, deletes the smoke and its sightings, and the screen is the first view', async () => {
    const s = show();
    const details = await openDetails(s);
    await s.settle(() =>
      fireEvent.click(within(details).getByRole('button', { name: 'Delete this smoke' })),
    );
    await s.settle(() =>
      fireEvent.click(within(details).getByRole('button', { name: 'Delete this smoke' })),
    );
    expect(s.store.getSnapshot().state.incidents).toEqual([]);
    expect(s.store.getSnapshot().state.openIncidentId).toBeNull();
    expect(s.getByTestId('home-title').textContent).toBe(HOME_TITLE);
    expect(s.queryByTestId('details-and-limits')).toBeNull();
  });

  it('says "1 sighting" for a smoke of one', async () => {
    const s = renderScreen(
      <SmokeScreen
        onSight={() => undefined}
        onInbox={() => undefined}
        onPrivacy={() => undefined}
      />,
      { storedItems: storedWith([postsIncident(['west'])]) },
    );
    const details = await openDetails(s);
    await s.settle(() =>
      fireEvent.click(within(details).getByRole('button', { name: 'Delete this smoke' })),
    );
    expect(details.textContent).toContain('Delete this smoke and its 1 sighting from this phone?');
  });
});

describe('"Delete" beside each other smoke (Req 4.16)', () => {
  it('asks once for that smoke, deletes it and no other, and keeps the open smoke open', async () => {
    const s = show();
    await addOtherSmoke(s);
    const list = s.getByTestId('other-smokes');
    const del = within(list).getByRole('button', { name: /^Delete the smoke started / });
    await s.settle(() => fireEvent.click(del));
    expect(list.textContent).toContain(
      'Delete this smoke and its 1 sighting from this phone? This cannot be undone.',
    );
    await s.settle(() =>
      fireEvent.click(within(list).getByRole('button', { name: 'Delete this smoke' })),
    );
    const state = s.store.getSnapshot().state;
    expect(state.incidents.map((i) => i.incidentId)).toEqual([postsIncident(['west']).incidentId]);
    expect(state.openIncidentId).toBe(postsIncident(['west']).incidentId);
    expect(s.queryByTestId('other-smokes')).toBeNull();
  });

  it('Keep it leaves both smokes', async () => {
    const s = show();
    await addOtherSmoke(s);
    const list = s.getByTestId('other-smokes');
    await s.settle(() =>
      fireEvent.click(within(list).getByRole('button', { name: /^Delete the smoke started / })),
    );
    await s.settle(() => fireEvent.click(within(list).getByRole('button', { name: 'Keep it' })));
    expect(s.store.getSnapshot().state.incidents).toHaveLength(2);
  });
});
