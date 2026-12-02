// The root of the page: Simulation mode when the browser has no orientation event, and a visible
// control to switch when it has (Req 13.1).

import { fireEvent, render, within } from '@testing-library/react';
import { describe, expect, it } from 'vitest';
import { createMemoryStorage } from '../adapters/storage';
import { defaultParameters } from '../math/parameters';
import { sunScenes } from '../math/scenes/sun-scenes';
import { fixedSize } from '../test-support/fixed-size';
import { FakeMapLibre } from '../test-support/fake-maplibre';
import { SENSOR_OPTIONS } from '../test-support/simulation-driver';
import { testEnvironment } from '../test-support/test-environment';
import { buildVersionText } from './build-version';
import { initialMode, Root } from './Root';
import { defaultSessionParameters } from '@alidade/ui';

describe('initialMode', () => {
  const PLAIN = 'https://app.example.test/nonius/';
  it('is simulation without the orientation event and device with it', () => {
    expect(initialMode({ hasDeviceOrientation: false, address: PLAIN })).toBe('simulation');
    expect(initialMode({ hasDeviceOrientation: true, address: PLAIN })).toBe('device');
  });

  // Req 13.1 as amended 2026-12-01: Vigia's rule. A laptop has the orientation event and no sensor.
  it('is simulation with ?mode=simulator whatever the browser has: the first parameter, before a fragment', () => {
    for (const address of [
      'https://app.example.test/nonius/?mode=simulator',
      'https://app.example.test/nonius/?a=1&mode=simulator&b=2',
      'https://app.example.test/nonius/?mode=simulator#x',
      'http://localhost:5173/?mode=simulator',
    ])
      expect(initialMode({ hasDeviceOrientation: true, address }), address).toBe('simulation');
  });

  it('stays device mode for any other address', () => {
    for (const address of [
      PLAIN,
      'https://app.example.test/nonius/?mode=device',
      'https://app.example.test/nonius/?mode=Simulator',
      'https://app.example.test/nonius/?mode=simulator2',
      'https://app.example.test/nonius/?mode=',
      'https://app.example.test/nonius/?xmode=simulator',
      'https://app.example.test/nonius/#?mode=simulator',
      'https://app.example.test/nonius/?mode=a&mode=simulator',
      '',
    ])
      expect(initialMode({ hasDeviceOrientation: true, address }), address).toBe('device');
  });
});

function mount(hasDeviceOrientation: boolean) {
  const parameters = defaultParameters();
  const scenes = sunScenes(parameters);
  if (!scenes.ok) throw new Error(scenes.reason);
  const t = testEnvironment();
  const lib = new FakeMapLibre();
  const utils = render(
    <Root
      startMode={initialMode({ hasDeviceOrientation, address: 'https://app.example.test/nonius/' })}
      hasDeviceOrientation={hasDeviceOrientation}
      deviceEnvironment={t.environment}
      simulation={{
        scenes: scenes.value,
        base: {
          parameters,
          timer: t.timer,
          storage: createMemoryStorage(),
          loadMap: () => Promise.resolve({ ok: true, value: lib }),
          tiles: null,
          tilesFailure: null,
        },
        sessionParameters: defaultSessionParameters(),
        sensorOptions: SENSOR_OPTIONS,
        observe: fixedSize(390, 844),
      }}
    />,
  );
  return { ...utils, q: within(utils.container) };
}

describe('Root', () => {
  it('starts in Simulation mode, with the banner, when the browser has no orientation event, and offers no switch', () => {
    const m = mount(false);
    expect(m.q.getByTestId('simulation-banner')).toBeTruthy();
    expect(m.q.queryByTestId('mode-control')).toBeNull();
  });

  it('starts on the phone when it has the event, offers the simulation on a visible control, and goes back', () => {
    const m = mount(true);
    expect(m.q.queryByTestId('simulation-banner')).toBeNull();
    fireEvent.click(m.q.getByRole('button', { name: 'Simulator' }));
    expect(m.q.getByTestId('simulation-banner')).toBeTruthy();
    fireEvent.click(m.q.getByRole('button', { name: 'This phone' }));
    expect(m.q.queryByTestId('simulation-banner')).toBeNull();
  });

  // 2026-12-02: the build's date and time on the first screen, in both modes, so that two phones
  // can be compared before a test.
  it('shows the version line of the build on the first screen, in both modes', () => {
    for (const hasDeviceOrientation of [true, false]) {
      const m = mount(hasDeviceOrientation);
      expect(m.q.getByTestId('version').textContent).toBe(buildVersionText());
      m.unmount();
    }
  });
});
