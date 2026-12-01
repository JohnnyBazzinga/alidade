// Req 13.10 and 13.11 (added 2026-12-01, items 5 and 6): in the Simulator, after a capture the
// panel offers "Next sight time" in place of "Take another", because the simulated Sun does not
// move between two captures at one Sight time; and each scene's guide ends with a step that its
// Fix really has.

import { describe, expect, it } from 'vitest';
import { mountSimulation } from '../../test-support/simulation-driver';

type Harness = ReturnType<typeof mountSimulation>;

async function captureOnly(m: Harness): Promise<void> {
  await m.press('start');
  await m.ticks(12);
  await m.press('freeze');
  await m.press('capture');
}

describe('"Next sight time" after a capture (Req 13.10)', () => {
  it('replaces "Take another"; pressing it moves the bar on, and the Fix has two sights of two times', async () => {
    const m = mountSimulation();
    await m.choose('Sight time', '1');
    expect(m.sightTimeShown()).toMatch(/^2\/3/);
    await m.click('Sight the Sun');
    await captureOnly(m);
    expect(m.container.querySelector('[data-control="again"]')).toBeNull();
    const next = m.container.querySelector('[data-control="next-sight-time"]');
    expect(next?.textContent).toBe('Next sight time');

    await m.press('next-sight-time');
    expect(m.sightTimeShown()).toMatch(/^3\/3/);
    // The panel is at rest at the new Sight time, with nothing of the first capture in it.
    expect(m.q.queryByTestId('sight-taken')).toBeNull();
    await captureOnly(m);
    await m.click('Done');
    const fix = m.text('fix-screen');
    expect(fix).not.toContain('has changed too little');
    expect(fix).toMatch(/2 sights used from 14:40 UTC to 17:40 UTC/);
  });

  it("the bar's own Next is still there, and wraps after the last Sight time", async () => {
    const m = mountSimulation();
    await m.choose('Sight time', '2');
    await m.click('Sight the Sun');
    await captureOnly(m);
    await m.press('next-sight-time');
    expect(m.sightTimeShown()).toMatch(/^1\/3/);
  });
});

describe("each scene's guide ends with a step its Fix has (Req 13.11)", () => {
  const scenes = ['good-day', 'too-close', 'too-close-10min', 'one-disagrees', 'uncalibrated'];

  for (const id of scenes) {
    it(`${id}: the guide says "compare it with the true one" only if the Fix offers the comparison`, async () => {
      const m = mountSimulation();
      await m.choose('Scene', id);
      const guide = m.text('reviewer-path');
      const n = m.sightTimeCount();
      for (let i = 0; i < n; i += 1) {
        await m.sight();
        if (i < n - 1) await m.nextSightTime();
      }
      const offered = m.q.queryByTestId('comparison-area') !== null;
      expect(guide.includes('compare it with the true one'), `${id}: ${guide}`).toBe(offered);
      // And a scene without a comparison still says what to read at its end.
      expect(guide).toMatch(/After the last sight, read /);
    });
  }
});
