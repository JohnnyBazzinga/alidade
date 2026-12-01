// Req 4.18 and 4.19 (added 2026-12-01, all three reviewers): "Sighting saved", the next-step cards,
// "Send this sighting" and the one-line notices ("Added: 1 sighting", "New smoke opened: 1
// sighting") belong to the smoke that was open when they were made. Opening another smoke,
// deleting everything or deleting the smoke takes them away. Run through the Simulation shell.

import { fireEvent, within } from '@testing-library/react';
import { describe, expect, it } from 'vitest';
import { mountSimulation, noiseFree, scenesOfTheApp } from '../../test-support/simulation-driver';

type Harness = ReturnType<typeof mountSimulation>;

/**
 * West holds smoke A of two sightings (its own and East's, joined), then records again and answers
 * "A different smoke": smoke B of one sighting is open, "Sighting saved" on top.
 */
async function westWithTwoSmokes(): Promise<Harness> {
  const m = mountSimulation({ scenes: noiseFree(scenesOfTheApp()) });
  await m.settle();
  await m.sight('west', 'crosshair', 'new');
  await m.sight('east', 'crosshair', 'new');
  await m.shareOwnSightingTo('the phone at the west post');
  await m.switchTo('west');
  await m.addByJoining();
  await m.openSight();
  await m.toLive();
  await m.press('freeze');
  await m.press('capture');
  await m.click('A different smoke');
  return m;
}

const openOther = async (m: Harness) => {
  const list = m.getByTestId('other-smokes');
  await m.settle(() =>
    fireEvent.click(within(list).getByRole('button', { name: /^Open the smoke started / })),
  );
};

describe('the saved sighting belongs to the smoke that holds it (Req 4.18)', () => {
  it('right after the capture, smoke B shows "Sighting saved" and sends its own sighting', async () => {
    const m = await westWithTwoSmokes();
    expect(m.container.textContent).toContain('Sighting saved');
    expect(m.queryByRole('button', { name: 'Send this sighting' })).not.toBeNull();
  });

  it('opening smoke A drops "Sighting saved" and "Send this sighting": they were smoke B\'s', async () => {
    const m = await westWithTwoSmokes();
    await openOther(m);
    expect(m.container.textContent).not.toContain('Sighting saved');
    expect(m.queryByRole('button', { name: 'Send this sighting' })).toBeNull();
    // Smoke A is the one open: two sightings, its own words.
    expect(m.text('smoke-state')).toMatch(/^2 sightings/);
  });

  it('opening B again does not bring "Sighting saved" back: it was dropped for good', async () => {
    const m = await westWithTwoSmokes();
    await openOther(m);
    await openOther(m);
    expect(m.container.textContent).not.toContain('Sighting saved');
  });
});

describe('a notice does not outlive the smoke it was about (Req 4.18, 4.19)', () => {
  /** West has smoke A; East's sighting is opened as a new smoke: "New smoke opened: 1 sighting". */
  async function newSmokeOpened(): Promise<Harness> {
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

  it('"New smoke opened: 1 sighting" is shown, then gone when another smoke is opened', async () => {
    const m = await newSmokeOpened();
    expect(m.container.textContent).toContain('New smoke opened: 1 sighting');
    await openOther(m);
    expect(m.container.textContent).not.toContain('New smoke opened: 1 sighting');
  });

  it('"New smoke opened: 1 sighting" is gone after "Delete everything on this phone"', async () => {
    const m = await newSmokeOpened();
    expect(m.container.textContent).toContain('New smoke opened: 1 sighting');
    await m.settle(() => fireEvent.click(m.getAllByTestId('data-tile')[0] as HTMLElement));
    await m.click('Delete everything on this phone');
    await m.click('Delete everything');
    expect(m.container.textContent).not.toContain('New smoke opened');
    expect(m.queryByTestId('home-title')).not.toBeNull();
  });
});

describe('"Delete everything" leaves nothing waiting (Req 4.19)', () => {
  it('the waiting card, the badge and the guide\'s "Add the sighting waiting here" go', async () => {
    const m = mountSimulation({ scenes: noiseFree(scenesOfTheApp()) });
    await m.settle();
    await m.sight('west', 'crosshair', 'new');
    await m.sight('east', 'crosshair', 'new');
    await m.shareOwnSightingTo('the phone at the west post');
    await m.switchTo('west');
    expect(m.queryByTestId('waiting-card')).not.toBeNull();
    expect(m.text('reviewer-step')).toContain('Add the sighting waiting here');
    await m.settle(() => fireEvent.click(m.getAllByTestId('data-tile')[0] as HTMLElement));
    await m.click('Delete everything on this phone');
    await m.click('Delete everything');
    expect(m.queryByTestId('waiting-card')).toBeNull();
    expect(m.queryByLabelText('1 waiting')).toBeNull();
    expect(m.text('reviewer-step')).not.toContain('Add the sighting waiting here');
  });
});
