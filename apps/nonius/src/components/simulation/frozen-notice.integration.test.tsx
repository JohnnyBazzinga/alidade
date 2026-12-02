// Req 17.5 (added 2026-12-02, the reviewers' flow audit, item 2): a frozen sight that is dropped by
// "Next sight time" or by Back on the Index error screen is dropped with one line on the screen
// that is then shown, "The frozen sight was not saved."; nothing else changes.

import { cleanup } from '@testing-library/react';
import { afterEach, describe, expect, it } from 'vitest';
import { mountSimulation } from '../../test-support/simulation-driver';

afterEach(cleanup);

type Harness = ReturnType<typeof mountSimulation>;
const LINE = 'The frozen sight was not saved.';

async function toFrozen(m: Harness): Promise<void> {
  await m.press('start');
  await m.ticks(12);
  await m.press('freeze');
  expect(m.q.getByTestId('sighting-screen').dataset.state).toBe('frozen');
}

describe('"Next sight time" with a sight frozen (Req 17.5)', () => {
  it('says the frozen sight was not saved, on the Sight screen at the next Sight time', async () => {
    const m = mountSimulation();
    await m.click('Sight the Sun');
    await toFrozen(m);
    await m.nextSightTime();
    expect(m.q.queryByText(LINE)).not.toBeNull();
    expect(m.q.getByTestId('sight-screen')).toBeTruthy();
    expect(m.sightTimeShown()).toMatch(/^2\//);
    // Nothing was saved by it.
    await m.click('Back');
    await m.tab('Sights');
    expect(m.q.queryAllByTestId('sight-row')).toHaveLength(0);
  });

  it('says nothing when nothing was frozen', async () => {
    const m = mountSimulation();
    await m.click('Sight the Sun');
    await m.press('start');
    await m.ticks(12);
    await m.nextSightTime();
    expect(m.q.queryByText(LINE)).toBeNull();
  });

  it('says nothing after a capture, which is saved', async () => {
    const m = mountSimulation();
    await m.click('Sight the Sun');
    await toFrozen(m);
    await m.press('capture');
    // After a capture the panel offers "Next sight time" too: the bar's is the first.
    await m.settle(() =>
      (m.q.getAllByRole('button', { name: 'Next sight time' })[0] as HTMLElement).click(),
    );
    expect(m.q.queryByText(LINE)).toBeNull();
  });

  it('is gone once the user leaves that screen', async () => {
    const m = mountSimulation();
    await m.click('Sight the Sun');
    await toFrozen(m);
    await m.nextSightTime();
    expect(m.q.queryByText(LINE)).not.toBeNull();
    await m.click('Back');
    expect(m.q.queryByText(LINE)).toBeNull();
  });
});

describe('Back on the Index error screen with a sight frozen (Req 17.5)', () => {
  async function toIndexErrorFrozen(m: Harness): Promise<void> {
    await m.tab('Sights');
    await m.click('Measure the index error');
    await m.click("Use this phone's location");
    await toFrozen(m);
  }

  it('Cancel returns to the Sights tab with the line', async () => {
    const m = mountSimulation();
    await toIndexErrorFrozen(m);
    await m.click('Cancel');
    expect(m.q.getByTestId('sights-screen')).toBeTruthy();
    expect(m.q.queryByText(LINE)).not.toBeNull();
  });

  it('Cancel with nothing frozen returns with no line', async () => {
    const m = mountSimulation();
    await m.tab('Sights');
    await m.click('Measure the index error');
    await m.click('Cancel');
    expect(m.q.getByTestId('sights-screen')).toBeTruthy();
    expect(m.q.queryByText(LINE)).toBeNull();
  });

  it('the line goes when the user moves to another tab', async () => {
    const m = mountSimulation();
    await toIndexErrorFrozen(m);
    await m.click('Cancel');
    await m.tab('Fix');
    expect(m.q.queryByText(LINE)).toBeNull();
  });
});
