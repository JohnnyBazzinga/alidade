// Req 4.14 and 4.15 (added 2026-12-01): the question after a capture is asked only about a smoke
// that holds a sighting, and it names the smoke it asks about.

import { within } from '@testing-library/react';
import { describe, expect, it } from 'vitest';
import { mountDeviceSight as mount } from '../test-support/device-sight';
import { START_UTC_MS } from '../test-support/fake-environment';
import { postsIncident } from '../test-support/geometry-fixtures';
import { INCIDENT_ID } from '../test-support/incident-fixtures';
import { storedWith } from '../test-support/render-screen';

describe('the question is asked only about a smoke with a sighting (Req 4.14)', () => {
  it('with an open smoke that holds nothing, a capture starts a smoke and asks nothing', async () => {
    const s = mount();
    // A smoke that is open and empty: made through the store, as no screen of the app makes one.
    s.store.dispatch({ kind: 'createIncident', incidentId: INCIDENT_ID, nowUtcMs: START_UTC_MS });
    expect(s.store.getSnapshot().open?.incident.entries).toHaveLength(0);
    await s.captureOnCrosshair();
    expect(s.queryByTestId('confirm-smoke')).toBeNull();
    expect(s.entries()).toBe(1);
  });
});

describe('the question names the open smoke (Req 4.15)', () => {
  it('says its direction, its count, the age of the last and how many were received', async () => {
    const s = mount({ stored: storedWith([postsIncident(['west', 'east'])]) });
    await s.captureOnCrosshair();
    const dialog = s.getByTestId('confirm-smoke');
    const line = within(dialog).getByTestId('open-smoke-line').textContent ?? '';
    expect(line).toMatch(
      /^The smoke open now: toward \d+\.\d° true, 2 sightings, the last .+ ago$/,
    );
    // The line is under the title of the question, before the two answers.
    const title = within(dialog).getByRole('heading', {
      name: 'Is this the same smoke as before?',
    });
    const answers = dialog.querySelector('[data-part="answers"]') as HTMLElement;
    const lineEl = within(dialog).getByTestId('open-smoke-line');
    expect(title.compareDocumentPosition(lineEl) & Node.DOCUMENT_POSITION_FOLLOWING).not.toBe(0);
    expect(lineEl.compareDocumentPosition(answers) & Node.DOCUMENT_POSITION_FOLLOWING).not.toBe(0);
  });
});
