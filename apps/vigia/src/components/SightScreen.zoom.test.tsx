// Vigia Req 3.11 (added 2026-12-02): the zoom control on the phone's Sight screen. The image of a
// phone takes no taps (Req 3.3), so the zoom is for the eye alone, and its bearing is the same.

import { cleanup, fireEvent } from '@testing-library/react';
import { afterEach, describe, expect, it } from 'vitest';
import { mountDeviceSight as mount } from '../test-support/device-sight';

afterEach(cleanup);

describe('the zoom control on the phone’s Sight screen (Req 3.11)', () => {
  it('is on the screen once the camera is, shows 1×, and cycles to 2× and 4×', async () => {
    const s = mount();
    await s.toLive();
    const control = () => s.getByTestId('zoom-control');
    expect(control().textContent).toBe('1×');
    expect(control().getAttribute('aria-label')).toBe('Zoom 1×');
    await s.settle(() => fireEvent.click(control()));
    expect(control().getAttribute('aria-label')).toBe('Zoom 2×');
    await s.settle(() => fireEvent.click(control()));
    expect(control().getAttribute('aria-label')).toBe('Zoom 4×');
  });

  it('scales the camera image and not the crosshair', async () => {
    const s = mount();
    await s.toLive();
    await s.settle(() => fireEvent.click(s.getByTestId('zoom-control')));
    const zoomed = s.container.querySelector<HTMLElement>('[data-part="zoom"]');
    expect(zoomed?.style.transform).toBe('scale(2)');
    expect(zoomed?.contains(s.getByTestId('camera-video'))).toBe(true);
    expect(zoomed?.contains(s.getByTestId('reticle'))).toBe(false);
  });

  it('a sighting on the crosshair is the same at 1× and at 4×', async () => {
    const azimuthAt = async (presses: number) => {
      const s = mount();
      await s.toLive();
      for (let i = 0; i < presses; i += 1) {
        await s.settle(() => fireEvent.click(s.getByTestId('zoom-control')));
      }
      await s.press('freeze');
      await s.press('capture');
      const entry = s.store.getSnapshot().open?.incident.entries[0];
      if (entry === undefined) throw new Error('nothing was saved');
      return entry.sighting.bearing;
    };
    const one = await azimuthAt(0);
    const four = await azimuthAt(2);
    expect(four.azimuthRad).toBe(one.azimuthRad);
    expect(four.azimuthSigmaRad).toBe(one.azimuthSigmaRad);
  });

  it('is 1× again each time the screen opens', async () => {
    const first = mount();
    await first.toLive();
    await first.settle(() => fireEvent.click(first.getByTestId('zoom-control')));
    expect(first.getByTestId('zoom-control').textContent).toBe('2×');
    first.unmount();
    const second = mount();
    await second.toLive();
    expect(second.getByTestId('zoom-control').textContent).toBe('1×');
  });
});
