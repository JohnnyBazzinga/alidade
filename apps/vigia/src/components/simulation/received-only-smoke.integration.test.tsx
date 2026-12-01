// Req 22.25 (added 2026-12-01, the three reviewers): a phone whose open smoke holds only what it
// received always offers "Sight it from here", and the step line, the cards and the send-across
// line come from the Sightings of the same smoke. The dead end that they walked: record at West,
// sight from East and record, send East's sighting to West, answer "It is a different smoke" and
// "Open it as a new smoke": West read "Each post is its own phone. Send this sighting across." under
// "Step 3 of 4 · Send this sighting to the phone at the East post", with no Send and no Sight.

import { fireEvent, within } from '@testing-library/react';
import { describe, expect, it } from 'vitest';
import { mountSimulation, noiseFree, scenesOfTheApp } from '../../test-support/simulation-driver';

type Harness = ReturnType<typeof mountSimulation>;

/** East's sighting reaches West, which opens it as a smoke of its own. */
async function deadEnd(): Promise<Harness> {
  const m = mountSimulation({ scenes: noiseFree(scenesOfTheApp()) });
  await m.settle();
  await m.sight('west', 'crosshair', 'new');
  await m.sight('east', 'crosshair', 'new');
  await m.shareOwnSightingTo('the phone at the west post');
  await m.switchTo('west');
  await m.click(/Add a sighting someone sent me/);
  const card = m.getAllByTestId('inbox-card')[0] as HTMLElement;
  await m.settle(() =>
    fireEvent.click(within(card).getByRole('button', { name: 'It is a different smoke' })),
  );
  await m.click('Open it as a new smoke');
  return m;
}

describe('a smoke whose sightings were all received (Req 22.25)', () => {
  it('offers "Sight it from here", has no send-across line, and the step line says to sight from here', async () => {
    const m = await deadEnd();
    expect(m.queryByTestId('smoke-screen')).not.toBeNull();
    expect(m.queryByRole('button', { name: /^Sight it from here/ })).not.toBeNull();
    expect(m.queryByTestId('send-across')).toBeNull();
    const step = m.text('reviewer-step');
    expect(step).toContain('Sight the smoke from here');
    expect(step).not.toContain('Send this sighting');
  });

  it('sighting from here then gives the position, and the step line is Done', async () => {
    const m = await deadEnd();
    await m.openSight();
    await m.toLive();
    await m.press('freeze');
    await m.press('capture');
    await m.click('The same smoke');
    expect(m.text('smoke-state')).toMatch(/smoke located/);
    expect(m.text('reviewer-step')).toContain('Done');
  });
});
