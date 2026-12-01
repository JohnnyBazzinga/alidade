// Req 10.14 (added 2026-12-01): the Share sheet of a sighting that this phone received says who
// stood there, and the text beside the link is a forwarding text.

import { fireEvent } from '@testing-library/react';
import { describe, expect, it } from 'vitest';
import { SHARE_MESSAGE_TEXT } from '../math/texts';
import { START_UTC_MS } from '../test-support/fake-environment';
import { postsIncident } from '../test-support/geometry-fixtures';
import { renderScreen, storedWith } from '../test-support/render-screen';
import { createFakeEnvironment } from '../test-support/fake-environment';
import { ShareSheet } from './ShareSheet';

const FORWARD = 'Someone sighted smoke. Open this and sight it from where you are.';

function open(origin: 'local' | 'received') {
  const incident = postsIncident(['west', 'east']);
  const entries = incident.entries.map((e) =>
    e === incident.entries[0] && origin === 'received'
      ? {
          ...e,
          sighting: { ...e.sighting, origin: 'received' as const, receivedUtcMs: START_UTC_MS },
        }
      : e,
  );
  const stored = storedWith([{ ...incident, entries }]);
  const fake = createFakeEnvironment({ href: 'https://app.example.test/', storedItems: stored });
  const first = entries[0];
  if (first === undefined) throw new Error('no entry');
  const s = renderScreen(
    <ShareSheet
      sightingId={first.sighting.sightingId}
      onClose={() => undefined}
      onPrivacy={() => undefined}
    />,
    {},
    fake,
  );
  return { ...s, fake };
}

describe("forwarding someone else's sighting (Req 10.14)", () => {
  it('a received one: "where the person who sent it stood" in the statement and in what the code holds', () => {
    const s = open('received');
    const statement = s.getByTestId('leaves-statement').textContent ?? '';
    expect(statement).toContain('where the person who sent it stood');
    expect(statement).not.toContain('where you stood');
    const holds = s.getByTestId('code-holds').textContent ?? '';
    expect(holds).toContain('where the person who sent it stood');
    expect(holds).not.toContain('where you stood');
  });

  it('one of this phone\'s: "where you stood", as before', () => {
    const s = open('local');
    expect(s.getByTestId('leaves-statement').textContent).toContain('where you stood');
    expect(s.getByTestId('code-holds').textContent).toContain('where you stood');
  });

  it('the share sheet of the phone gets the forwarding text for a received one, and "I sighted smoke" for its own', async () => {
    const received = open('received');
    await received.settle(() =>
      fireEvent.click(received.getByRole('button', { name: 'Send link (someone far away)' })),
    );
    expect(received.fake.navigator.sharedData.map((d) => d.text)).toEqual([FORWARD]);
    received.unmount();
    const own = open('local');
    await own.settle(() =>
      fireEvent.click(own.getByRole('button', { name: 'Send link (someone far away)' })),
    );
    expect(own.fake.navigator.sharedData.map((d) => d.text)).toEqual([SHARE_MESSAGE_TEXT]);
  });
});
