// Req 22.26 (added 2026-12-01): the Sightings tab says "No sighting yet" only when nothing is
// listed, and says that none is used when every listed one is set aside.

import { describe, expect, it } from 'vitest';
import { checkStatement } from '../math/assessment/statements';
import { START_UTC_MS } from '../test-support/fake-environment';
import { postsIncident } from '../test-support/geometry-fixtures';
import { INCIDENT_ID } from '../test-support/incident-fixtures';
import { renderScreen, storedWith } from '../test-support/render-screen';
import { SightingsScreen } from './SightingsScreen';

const show = (stored?: ReturnType<typeof storedWith>) =>
  renderScreen(<SightingsScreen onShare={() => undefined} onInbox={() => undefined} />, {
    ...(stored === undefined ? {} : { storedItems: stored }),
  });

describe('the statement of the Sightings tab (Req 22.26)', () => {
  it('with every listed sighting set aside: "None of these sightings is used: each says why."', () => {
    const allHidden = postsIncident(['west', 'east'], () => ({ hidden: true }));
    const s = show(storedWith([allHidden]));
    expect(s.getAllByTestId('sighting-row')).toHaveLength(2);
    const statement = s.getByTestId('check-statement').textContent;
    expect(statement).toBe('None of these sightings is used: each says why.');
    expect(s.container.textContent).not.toContain(checkStatement('none'));
  });

  it('with nothing listed (an empty open smoke): "No sighting yet…"', async () => {
    const s = show();
    await s.settle(() => {
      s.store.dispatch({ kind: 'createIncident', incidentId: INCIDENT_ID, nowUtcMs: START_UTC_MS });
    });
    expect(s.queryAllByTestId('sighting-row')).toHaveLength(0);
    expect(s.getByTestId('check-statement').textContent).toBe(checkStatement('none'));
  });

  it('with some used: the statement by count, as before', () => {
    const oneHidden = postsIncident(['west', 'east'], (_p, i) => ({ hidden: i === 0 }));
    const s = show(storedWith([oneHidden]));
    expect(s.getByTestId('check-statement').textContent).toBe(checkStatement('one'));
  });
});
