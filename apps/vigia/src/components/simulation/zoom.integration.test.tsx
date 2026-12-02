// Vigia Req 3.11 and skeleton-ui Req 12.12 (added 2026-12-02): the zoom in the Simulator. The
// crosshair's bearing is the same at every factor; a Mark is the scene point under the finger at the
// factor shown; and the factor is 1× again when the Sight screen closes. Noise-free scenes, so that
// a capture equals the Target's true azimuth to 1e-8 rad.

import { cleanup, fireEvent } from '@testing-library/react';
import { afterEach, describe, expect, it } from 'vitest';
import { mountSimulation, noiseFree, scenesOfTheApp } from '../../test-support/simulation-driver';

afterEach(cleanup);

type Harness = ReturnType<typeof mountSimulation>;

const mount = () => mountSimulation({ scenes: noiseFree(scenesOfTheApp()) });
const zoom = (m: Harness) => m.getByTestId('zoom-control');
const cycle = (m: Harness, presses: number) =>
  m.settle(() => {
    for (let i = 0; i < presses; i += 1) fireEvent.click(zoom(m));
  });

/** On the Sight screen of the West post, live and frozen, at the factor of `presses` presses. */
async function frozenAt(m: Harness, presses: number): Promise<void> {
  await m.openSight();
  await m.chooseStation('west');
  await m.toLive();
  await cycle(m, presses);
  await m.press('freeze');
}

/** The saved sighting's azimuth: the one entry of the smoke the capture opened. */
const savedAzimuth = (m: Harness): number => {
  const text = m.getByTestId('smoke-screen').textContent ?? '';
  const found = /(\d+(?:\.\d+)?)°/.exec(text);
  if (found === null) throw new Error(`no azimuth in: ${text}`);
  return Number(found[1]);
};

describe('the zoom in the Simulator (Req 3.11)', () => {
  it('shows the control on the Sight screen, 1× at first', async () => {
    const m = mount();
    await m.settle();
    await m.openSight();
    await m.chooseStation('west');
    await m.toLive();
    expect(zoom(m).textContent).toBe('1×');
    expect(zoom(m).getAttribute('aria-label')).toBe('Zoom 1×');
  });

  it('the crosshair’s bearing is the same at 1×, 2× and 4×', async () => {
    const azimuths: number[] = [];
    for (const presses of [0, 1, 2]) {
      const m = mount();
      await m.settle();
      await frozenAt(m, presses);
      await m.press('capture');
      azimuths.push(savedAzimuth(m));
      m.unmount();
    }
    expect(azimuths[1]).toBe(azimuths[0]);
    expect(azimuths[2]).toBe(azimuths[0]);
  });

  it('a Mark on the Target at 4× is the Target’s own ray, as at 1×', async () => {
    const azimuths: number[] = [];
    for (const presses of [0, 2]) {
      const m = mount();
      await m.settle();
      await frozenAt(m, presses);
      // The Target's pixel at 1× in the Scene image, and where it is on the screen at the factor.
      const group = m
        .getByTestId('scene-image')
        .querySelector<SVGGElement>('[data-target-id="smoke"]');
      const x1 = Number(group?.getAttribute('data-x-px'));
      const y1 = Number(group?.getAttribute('data-y-px'));
      const factor = presses === 0 ? 1 : 4;
      const cx = 390 / 2;
      const cy = 844 / 2;
      const surface = m.getByTestId('image-surface');
      const point = { x: cx + factor * (x1 - cx), y: cy + factor * (y1 - cy) };
      await m.settle(() => {
        fireEvent.pointerDown(surface, { pointerId: 1, clientX: point.x, clientY: point.y });
        fireEvent.pointerUp(surface, { pointerId: 1, clientX: point.x, clientY: point.y });
      });
      await m.press('capture');
      azimuths.push(savedAzimuth(m));
      m.unmount();
    }
    expect(azimuths[1]).toBe(azimuths[0]);
  });

  it('goes back to 1× when the Sight screen closes and opens again', async () => {
    const m = mount();
    await m.settle();
    await m.openSight();
    await m.chooseStation('west');
    await m.toLive();
    await cycle(m, 2);
    expect(zoom(m).textContent).toBe('4×');
    await m.click('Back');
    expect(m.queryByTestId('smoke-screen')).not.toBeNull();
    // The panel keeps its live Session while the screen is closed; only the factor is the screen's.
    await m.openSight();
    await m.chooseStation('west');
    expect(zoom(m).textContent).toBe('1×');
  });
});
