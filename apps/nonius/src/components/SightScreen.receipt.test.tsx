// Req 4.17 and 4.18 (added 2026-12-01, the judges' list part 5, items 4 and 8): the receipt of a
// saved sight says "with calibration" only when an index error was applied; and the tap that
// follows the bar's Capture does not reach Done, which takes its place.

import { createTapGuard, defaultSessionParameters, TapGuardProvider } from '@alidade/ui';
import { fireEvent, within } from '@testing-library/react';
import { describe, expect, it, vi } from 'vitest';
import type { IndexError } from '../math/sight/index-error';
import { appWrap } from '../test-support/app-wrap';
import { fakeCameraSurface } from '../test-support/fake-camera';
import { renderScreen } from '../test-support/render-screen';
import { sunSensors, SUN_SCRIPT } from '../test-support/sun-sensors';
import { testEnvironment } from '../test-support/test-environment';
import { SightScreen } from './SightScreen';

const SESSION_PARAMETERS = {
  ...defaultSessionParameters(),
  altitudeCalibration: { offsetRad: 0, sigmaRad: 0 },
};

const INDEX_ERROR: IndexError = {
  valueRad: (-3.2 * Math.PI) / 180,
  sigmaRad: (0.25 * Math.PI) / 180,
  sightCount: 5,
  measuredUtcMs: SUN_SCRIPT.startUtcMs - 3_600_000,
  simulated: false,
};

/** A page clock that the test moves; the guard reads it, and each tap of a user takes a moment. */
const clock = { nowMs: 5000 };

function mount(options: { indexError?: IndexError; guarded?: boolean } = {}) {
  const sensors = sunSensors();
  const t = testEnvironment({
    sighting: {
      kind: 'device',
      createSource: sensors.createSource,
      cameraSurface: fakeCameraSurface(),
      sessionParameters: SESSION_PARAMETERS,
    },
  });
  const w = appWrap(t);
  if (options.indexError !== undefined) {
    w.store.dispatch({ kind: 'save_index_error', indexError: options.indexError });
  }
  const onDone = vi.fn();
  clock.nowMs = 5000;
  const guard =
    options.guarded === true
      ? createTapGuard({ windowMs: 350, now: () => clock.nowMs })
      : undefined;
  const screen = renderScreen(
    <TapGuardProvider guard={guard}>
      <SightScreen onDone={onDone} />
    </TapGuardProvider>,
    w.wrap,
  );
  const q = within(screen.container);
  // A deliberate tap comes after the window of the view it lands on.
  const press = (id: string) =>
    screen.settle(() => {
      clock.nowMs += 400;
      const el = screen.container.querySelector<HTMLElement>(`[data-control="${id}"]`);
      if (el === null) throw new Error(`no control ${id}`);
      fireEvent.click(el);
    });
  const advance = async (ms: number) => {
    for (let at = 50; at <= ms; at += 50) {
      await screen.settle(() => {
        sensors.controls().advanceTo(SUN_SCRIPT.startUtcMs + at);
        t.timer.advance(50);
      });
    }
  };
  const toFrozen = async () => {
    await press('start');
    await advance(1500);
    await press('freeze');
  };
  return { screen, q, onDone, press, toFrozen };
}

describe('the receipt says "with calibration" only when an index error was applied (Req 4.17)', () => {
  it('with an index error: "(1-sigma, with calibration)"', async () => {
    const m = mount({ indexError: INDEX_ERROR });
    await m.screen.settle();
    await m.toFrozen();
    await m.press('capture');
    expect(m.q.getByTestId('sight-taken').textContent).toMatch(
      /^Saved Sun altitude \d+\.\d° ± \d+\.\d° \(1-sigma, with calibration\)\./,
    );
  });

  it('with none: "(1-sigma, no index error applied)", and never "with calibration"', async () => {
    const m = mount();
    await m.screen.settle();
    await m.toFrozen();
    await m.press('capture');
    const text = m.q.getByTestId('sight-taken').textContent ?? '';
    expect(text).toMatch(
      /^Saved Sun altitude \d+\.\d° ± \d+\.\d° \(1-sigma, no index error applied\)\./,
    );
    expect(text).not.toContain('with calibration');
  });
});

describe('the tap after Capture does not reach Done (Req 4.18)', () => {
  it('two quick taps on Capture are Capture; Done takes a tap after the window', async () => {
    const m = mount({ guarded: true });
    await m.screen.settle();
    await m.toFrozen();
    await m.press('capture');
    clock.nowMs += 100;
    // The second tap of the double tap lands on the primary control that took Capture's place.
    await m.screen.settle(() => fireEvent.click(m.q.getByRole('button', { name: 'Done' })));
    expect(m.onDone).not.toHaveBeenCalled();
    clock.nowMs += 300;
    await m.screen.settle(() => fireEvent.click(m.q.getByRole('button', { name: 'Done' })));
    expect(m.onDone).toHaveBeenCalledTimes(1);
  });
});
