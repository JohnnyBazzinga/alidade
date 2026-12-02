// Req 4.19 and 4.20 (added 2026-12-01): a card whose sighting is already on the phone says so, and
// its Add answers the truth and names a smoke that is not the open one; a sighting older than the
// retention is too old to use and offers nothing that adds it.

import { fireEvent, within } from '@testing-library/react';
import { describe, expect, it } from 'vitest';
import { clockTextUtc } from '../math/civil-time';
import { createFakeEnvironment, START_UTC_MS } from '../test-support/fake-environment';
import { postsIncident } from '../test-support/geometry-fixtures';
import { canonicalOf } from '../test-support/incident-fixtures';
import { renderScreen, storedWith } from '../test-support/render-screen';
import { InboxSheet } from './InboxSheet';

const DEG = Math.PI / 180;
const OTHER_ID = 'C222222222';
const DAY_MS = 24 * 3_600_000;

function show(storedItems: Record<string, string> = storedWith([postsIncident(['west', 'east'])])) {
  const lines: string[] = [];
  const s = renderScreen(
    <InboxSheet onClose={() => undefined} onTaken={(line) => void lines.push(line)} />,
    {},
    createFakeEnvironment({ storedItems }),
  );
  const paste = async (text: string) => {
    fireEvent.change(s.getByLabelText('Paste the link or the code'), { target: { value: text } });
    await s.settle(() => fireEvent.click(s.getByRole('button', { name: 'Read the code' })));
  };
  return { ...s, lines, paste };
}

describe('adding what is already on the phone (Req 4.19)', () => {
  it('answers "Nothing added: it is already on this phone.", never "Added: 1 sighting"', async () => {
    const s = show();
    const held = s.store.getSnapshot().open?.incident.entries[0];
    if (held === undefined) throw new Error('no entry');
    await s.paste(held.code);
    const card = s.getAllByTestId('inbox-card')[0] as HTMLElement;
    expect(card.textContent).toContain('Already on this phone: adding it changes nothing.');
    await s.settle(() => fireEvent.click(within(card).getByRole('button', { name: 'Add' })));
    expect(s.lines).toEqual(['Nothing added: it is already on this phone.']);
    expect(s.store.getSnapshot().open?.incident.entries).toHaveLength(2);
  });

  it('a new sighting of a smoke that is not the open one says which smoke it went into', async () => {
    const s = show();
    // A second smoke on the phone, which is not the open one.
    await s.settle(() => {
      s.store.dispatch({ kind: 'createIncident', incidentId: OTHER_ID, nowUtcMs: START_UTC_MS });
      const first = canonicalOf(7, OTHER_ID);
      s.store.dispatch({
        kind: 'addLocal',
        sighting: first.sighting,
        code: first.code,
        nowUtcMs: START_UTC_MS,
      });
      s.store.dispatch({
        kind: 'openIncident',
        incidentId: postsIncident(['west']).incidentId,
      });
    });
    const made = canonicalOf(
      8,
      OTHER_ID,
      { azimuthRad: 45.5 * DEG, azimuthSigmaRad: 2 * DEG, timeUtcMs: START_UTC_MS - 60_000 },
      'received',
    );
    await s.paste(made.code);
    const card = s.getAllByTestId('inbox-card')[0] as HTMLElement;
    expect(card.textContent).toContain('For another smoke on this phone');
    const started = s.store.getSnapshot().state.incidents.find((i) => i.incidentId === OTHER_ID);
    if (started === undefined) throw new Error('no other smoke');
    await s.settle(() => fireEvent.click(within(card).getByRole('button', { name: 'Add' })));
    expect(s.lines).toEqual([
      `Added: 1 sighting. In the smoke started ${clockTextUtc(started.createdUtcMs)}, not the one open.`,
    ]);
  });

  it('a sighting that is on the phone, in a smoke that is not open, says both', async () => {
    const s = show();
    await s.settle(() => {
      s.store.dispatch({ kind: 'createIncident', incidentId: OTHER_ID, nowUtcMs: START_UTC_MS });
      const first = canonicalOf(7, OTHER_ID);
      s.store.dispatch({
        kind: 'addLocal',
        sighting: first.sighting,
        code: first.code,
        nowUtcMs: START_UTC_MS,
      });
      s.store.dispatch({ kind: 'openIncident', incidentId: postsIncident(['west']).incidentId });
    });
    const held = s.store.getSnapshot().state.incidents.find((i) => i.incidentId === OTHER_ID)
      ?.entries[0];
    if (held === undefined) throw new Error('no entry');
    await s.paste(held.code);
    const card = s.getAllByTestId('inbox-card')[0] as HTMLElement;
    await s.settle(() => fireEvent.click(within(card).getByRole('button', { name: 'Add' })));
    expect(s.lines).toHaveLength(1);
    expect(s.lines[0]).toMatch(
      /^Nothing added: it is already on this phone\. In the smoke started \d\d:\d\d UTC, not the one open\.$/,
    );
  });
});

describe('a code older than the retention is too old to use (Req 4.20)', () => {
  const old = (ageMs: number, incidentId = OTHER_ID) =>
    canonicalOf(
      5,
      incidentId,
      { azimuthRad: 45.5 * DEG, azimuthSigmaRad: 2 * DEG, timeUtcMs: START_UTC_MS - ageMs },
      'received',
    );

  it('says so, and offers only Ignore: no "Add it", no Add, no join, no new smoke', async () => {
    const s = show({});
    await s.paste(old(70 * DAY_MS + 3_600_000).code);
    const card = s.getAllByTestId('inbox-card')[0] as HTMLElement;
    expect(card.textContent).toContain('Too old to use');
    expect(card.textContent).toContain('70 days ago');
    expect(card.textContent).toContain('24 hours');
    const names = within(card)
      .getAllByRole('button')
      .map((b) => b.textContent);
    expect(names).toEqual(['Ignore']);
  });

  it('with a smoke open it offers no join either', async () => {
    const s = show();
    await s.paste(old(70 * DAY_MS).code);
    const card = s.getAllByTestId('inbox-card')[0] as HTMLElement;
    expect(card.textContent).toContain('Too old to use');
    expect(
      within(card)
        .getAllByRole('button')
        .map((b) => b.textContent),
    ).toEqual(['Ignore']);
  });

  it('a sighting just inside the retention is as before', async () => {
    const s = show({});
    await s.paste(old(DAY_MS - 60_000).code);
    const card = s.getAllByTestId('inbox-card')[0] as HTMLElement;
    expect(card.textContent).not.toContain('Too old to use');
    expect(within(card).getByRole('button', { name: 'Add it' })).toBeTruthy();
  });
});

// 2026-12-02, after the field test: a link opened in the phone's other browser holds no sightings,
// and nothing said so.
describe('where sightings live (2026-12-02)', () => {
  it('the card says, under the sighting, that sightings live in the browser where they were taken', async () => {
    const s = show();
    const held = s.store.getSnapshot().open?.incident.entries[0];
    if (held === undefined) throw new Error('no entry');
    await s.paste(held.code);
    const card = s.getAllByTestId('inbox-card')[0] as HTMLElement;
    const note = within(card).getByTestId('browser-note');
    expect(note.textContent).toBe(
      'Sightings live in the browser where they were taken. If you sighted this smoke already, open the link in that browser.',
    );
    // Under the sighting: after the line that says when it was taken.
    const taken = [...card.querySelectorAll('p')].find((p) => p.textContent?.startsWith('Taken '));
    expect(taken?.compareDocumentPosition(note)).toBe(Node.DOCUMENT_POSITION_FOLLOWING);
  });
});
