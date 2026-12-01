// Req 4.14 (added 2026-12-01): the Inbox offers to join the open smoke only when it holds a
// sighting; with an empty one open the card is the one of a phone with no smoke.

import { fireEvent, within } from '@testing-library/react';
import { describe, expect, it } from 'vitest';
import { INBOX_FIRST_TITLE } from '../math/texts';
import { createFakeEnvironment, START_UTC_MS } from '../test-support/fake-environment';
import { canonicalOf, INCIDENT_ID } from '../test-support/incident-fixtures';
import { renderScreen } from '../test-support/render-screen';
import { InboxSheet } from './InboxSheet';

const DEG = Math.PI / 180;

describe('the Inbox with an open smoke that holds nothing (Req 4.14)', () => {
  it('does not offer to join it: the card says what to do and offers "Add it"', async () => {
    const fake = createFakeEnvironment();
    const s = renderScreen(<InboxSheet onClose={() => undefined} />, {}, fake);
    s.store.dispatch({ kind: 'createIncident', incidentId: INCIDENT_ID, nowUtcMs: START_UTC_MS });
    const r = canonicalOf(
      5,
      'M7PQ3MWXA2',
      { azimuthRad: 45.5 * DEG, azimuthSigmaRad: 2 * DEG, timeUtcMs: START_UTC_MS - 60_000 },
      'received',
    );
    await s.settle(() => {
      fireEvent.change(s.getByLabelText('Paste the link or the code'), {
        target: { value: r.code },
      });
      fireEvent.click(s.getByRole('button', { name: 'Read the code' }));
    });
    const card = s.getAllByTestId('inbox-card')[0] as HTMLElement;
    expect(card.textContent).toContain(INBOX_FIRST_TITLE);
    expect(
      within(card).queryByRole('button', { name: 'It is the same smoke as the one I have open' }),
    ).toBeNull();
    expect(within(card).getByRole('button', { name: 'Add it' })).toBeTruthy();
  });
});
