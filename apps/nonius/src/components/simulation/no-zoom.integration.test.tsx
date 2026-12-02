// Skeleton-ui Req 12.12 (added 2026-12-02): the digital zoom is off by default, and Nonius does not
// ask for it: the Sun is a glare, and zoom does not help there.

import { cleanup } from '@testing-library/react';
import { afterEach, describe, expect, it } from 'vitest';
import { mountSimulation } from '../../test-support/simulation-driver';

afterEach(cleanup);

describe('Nonius shows no zoom control (skeleton-ui Req 12.12)', () => {
  it('not on the Sight screen, live or frozen, and the image is not scaled', async () => {
    const m = mountSimulation();
    await m.click('Sight the Sun');
    await m.press('start');
    await m.ticks(12);
    expect(m.q.queryByTestId('zoom-control')).toBeNull();
    await m.press('freeze');
    expect(m.q.queryByTestId('zoom-control')).toBeNull();
    expect(m.container.querySelector('[data-part="zoom"]')).toBeNull();
  });

  it('not on the Index error screen either', async () => {
    const m = mountSimulation();
    await m.tab('Sights');
    await m.click('Measure the index error');
    await m.click("Use this phone's location");
    await m.press('start');
    await m.ticks(12);
    expect(m.q.queryByTestId('zoom-control')).toBeNull();
  });
});
