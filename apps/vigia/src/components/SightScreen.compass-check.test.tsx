// The compass check on Vigia's Sight screen (Req 3.12; skeleton-ui Req 13.22, 13.23): shown before
// the first Start of a page session in device mode, kept for the page session, never in the
// Simulator. 2026-12-02, after the field test in which a compass 46° off looked like a good one.

import { applyTheme, instrument, mira } from '@alidade/ui';
import { fireEvent } from '@testing-library/react';
import { afterEach, beforeEach, describe, expect, it } from 'vitest';
import { mountDeviceSight } from '../test-support/device-sight';
import { mountSimulation } from '../test-support/simulation-driver';
import { markCompassChecked, resetCompassChecked } from './compass-checked';

beforeEach(() => applyTheme(document.documentElement, mira));
afterEach(() => {
  applyTheme(document.documentElement, instrument);
  document.documentElement.removeAttribute('style');
  markCompassChecked();
});

const line = (s: ReturnType<typeof mountDeviceSight>) =>
  s.container.querySelector('[data-part="steadiness"]')?.textContent ?? '';

describe('the compass check on the Sight screen (Req 3.12)', () => {
  it('shows the card before the first Start, with Start still in the bar', async () => {
    const s = mountDeviceSight({ compassUnchecked: true });
    await s.settle();
    expect(s.getByTestId('compass-check').textContent).toContain('Check the compass first');
    expect(s.container.querySelector('[data-control="start"]')).not.toBeNull();
  });

  it('Done hides it, and it is not shown again when the screen is opened again in this page session', async () => {
    const first = mountDeviceSight({ compassUnchecked: true });
    await first.settle();
    await first.settle(() => fireEvent.click(first.getByRole('button', { name: 'Done' })));
    expect(first.queryByTestId('compass-check')).toBeNull();
    first.unmount();
    const second = mountDeviceSight({ keepCompassState: true });
    await second.settle();
    expect(second.queryByTestId('compass-check')).toBeNull();
  });

  it('says "compass not checked" in the live readout until Done, and "compass checked" after', async () => {
    const s = mountDeviceSight({ compassUnchecked: true });
    await s.toLive();
    expect(line(s)).toContain('compass not checked');
    // Done is on the card, which is gone once the camera is live: the check can be marked in the
    // page session by the card of an earlier screen.
    markCompassChecked();
    await s.advance(1600);
    expect(line(s)).toContain('compass checked');
    expect(line(s)).not.toContain('not checked');
  });

  it('a reload (the state reset) shows the card again', async () => {
    markCompassChecked();
    resetCompassChecked();
    const s = mountDeviceSight({ keepCompassState: true });
    await s.settle();
    expect(s.queryByTestId('compass-check')).not.toBeNull();
  });

  it('is not shown in the Simulator, whatever the page session has done', async () => {
    resetCompassChecked();
    const m = mountSimulation();
    await m.settle();
    await m.openSight();
    await m.toLive();
    expect(m.queryByTestId('compass-check')).toBeNull();
    expect(m.container.textContent).not.toContain('compass not checked');
    expect(m.container.textContent).not.toContain('compass checked');
  });
});
