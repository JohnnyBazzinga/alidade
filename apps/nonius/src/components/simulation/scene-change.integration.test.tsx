// Req 13.9 (added 2026-12-01, the three reviewers' walk in Chromium): a change of scene leaves
// every screen clean in the new scene. The screens' own state (the Index error screen's place and
// calibration sights, the Sight screen's receipt and count, the confirmation of removing the index
// error) belongs to one scene, and a Sight time that changes under a receipt drops the receipt.
// Each test is a sequence the reviewers walked, run through the Simulation shell.

import { describe, expect, it } from 'vitest';
import { mountSimulation } from '../../test-support/simulation-driver';

type Harness = ReturnType<typeof mountSimulation>;

/** On the Sight screen: Start, Freeze, Capture. The screen stays open, with its receipt. */
async function captureOnly(m: Harness): Promise<void> {
  await m.press('start');
  await m.ticks(12);
  await m.press('freeze');
  await m.press('capture');
}

describe('an index error measured in one scene is not saved into another (Req 13.9)', () => {
  it('Good day, measured; Scene → Uncalibrated: no preview, no Save, and the scene keeps no index error', async () => {
    const m = mountSimulation();
    await m.tab('Sights');
    await m.click('Measure the index error');
    await m.click("Use this phone's location");
    await captureOnly(m);
    expect(m.text('index-error-preview')).toMatch(/Index error −3\.[23]° ±/);

    await m.choose('Scene', 'uncalibrated');
    expect(m.q.queryByTestId('index-error-preview')).toBeNull();
    expect(m.q.queryByRole('button', { name: 'Save' })).toBeNull();
    expect(m.q.queryAllByTestId('difference')).toHaveLength(0);
    // The screen asks for the place again, as a screen that has just been opened does.
    expect(m.q.queryByRole('button', { name: "Use this phone's location" })).not.toBeNull();

    // Nothing was saved by the change: Cancel, and the Uncalibrated scene is still uncalibrated.
    await m.click('Cancel');
    await m.tab('Fix');
    expect(m.text('fix-screen')).not.toContain('Index error −3.');
    await m.tab('Sights');
    expect(m.q.queryByRole('button', { name: 'Remove the index error' })).toBeNull();
  });
});

describe('a receipt does not outlive its scene or its Sight time (Req 13.9)', () => {
  it('"Saved Sun altitude" is gone after Scene → Uncalibrated, and Back is offered, not Done', async () => {
    const m = mountSimulation();
    await m.click('Sight the Sun');
    await captureOnly(m);
    expect(m.text('sight-taken')).toContain('Saved Sun altitude');
    expect(m.q.queryByRole('button', { name: 'Done' })).not.toBeNull();

    await m.choose('Scene', 'uncalibrated');
    expect(m.q.queryByTestId('sight-taken')).toBeNull();
    expect(m.q.queryByRole('button', { name: 'Done' })).toBeNull();
    expect(m.q.queryByRole('button', { name: 'Back' })).not.toBeNull();
  });

  it('Next before Done does not carry the old altitude forward to the next Sight time', async () => {
    const m = mountSimulation();
    await m.click('Sight the Sun');
    await captureOnly(m);
    expect(m.text('sight-taken')).toContain('Saved Sun altitude');

    // The bar's Next, pressed before Done: the panel is at the next Sight time, at rest.
    await m.settle(() => {
      const next = m.q.getAllByRole('button', { name: 'Next sight time' });
      (next[0] as HTMLElement).click();
    });
    expect(m.q.queryByTestId('sight-taken')).toBeNull();
    expect(m.q.queryByRole('button', { name: 'Done' })).toBeNull();
  });
});

describe('a confirmation belongs to its scene (Req 13.9)', () => {
  it('"Yes, remove the index error" asked in Good day is not offered in One disagrees', async () => {
    const m = mountSimulation();
    await m.tab('Sights');
    await m.click('Remove the index error');
    expect(m.q.queryByRole('button', { name: 'Yes, remove the index error' })).not.toBeNull();

    await m.choose('Scene', 'one-disagrees');
    expect(m.q.queryByRole('button', { name: 'Yes, remove the index error' })).toBeNull();
    // The new scene's own index error is untouched and offered for removal again.
    expect(m.q.queryByRole('button', { name: 'Remove the index error' })).not.toBeNull();
  });
});
