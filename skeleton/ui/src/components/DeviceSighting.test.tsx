// `DeviceSighting` (Req 18.10, G6 of the Vigia design): the phone's Sensor source and the rear
// camera on the sighting screen, started from one tap and stopped on unmount. Tested with the
// fakes of the package: the Simulator as the Sensor source, a fake Timer, a fake camera surface.

import {
  captureAltitude,
  createSimulator,
  type SensorSource,
  type SimulatorControls,
  type SimulatorScript,
} from '@alidade/sensors';
import { act, fireEvent, render, within } from '@testing-library/react';
import { describe, expect, it } from 'vitest';
import { defaultSessionParameters } from '../math/session/parameters';
import { buildCatalogue } from '../math/scene/catalogue';
import type { Session, SessionKind } from '../math/session/session';
import { FakeCameraSurface } from '../test-support/fake-camera-surface';
import { fakeObserver } from '../test-support/fake-observe';
import { FakeTimer } from '../test-support/fake-timer';
import { DeviceSighting } from './DeviceSighting';

const OPTIONS = { listeningTimeoutMs: 3000, positionTimeoutMs: 30_000, positionConfidenceScale: 1 };
const PARAMETERS = defaultSessionParameters();

const catalogue = buildCatalogue();
if (!catalogue.ok) throw new Error(catalogue.reason);
const steady = catalogue.value.find((c) => c.scene.id === 'steady');
const station = steady?.scene.stations[0];
const script = station === undefined ? undefined : steady?.scripts[station.id];
if (script === undefined) throw new Error('the steady scene has no script');
const steadyScript: SimulatorScript = script;

const sunScene = catalogue.value.find((c) => c.scene.id === 'sun');
const sunStation = sunScene?.scene.stations[0];
const sunScript = sunStation === undefined ? undefined : sunScene?.scripts[sunStation.id];
if (sunScript === undefined) throw new Error('the sun scene has no script');
const SUN_SCRIPT: SimulatorScript = sunScript;

function mount(
  options: {
    readonly kind?: SessionKind;
    readonly script?: SimulatorScript;
    readonly zoomControl?: boolean;
  } = {},
) {
  const SCRIPT = options.script ?? steadyScript;
  const timer = new FakeTimer();
  const camera = new FakeCameraSurface();
  const sensors = {
    controls: null as SimulatorControls | null,
    permissionCalls: 0,
    positionCalls: 0,
    stops: 0,
  };
  const createSource = () => {
    const sim = createSimulator(SCRIPT, 1, OPTIONS);
    if (!sim.ok) return sim;
    sensors.controls = sim.value.controls;
    const real = sim.value.source;
    // A recording view of the real Simulator source: every other member is the source's own.
    const source: SensorSource = Object.assign(Object.create(real) as SensorSource, {
      requestOrientationPermission: () => {
        sensors.permissionCalls += 1;
        return real.requestOrientationPermission();
      },
      startPosition: () => {
        sensors.positionCalls += 1;
        return real.startPosition();
      },
      stop: () => {
        sensors.stops += 1;
        real.stop();
      },
    });
    return { ok: true as const, value: source };
  };
  const sessions: Session[] = [];
  const onSession = (session: Session) => void sessions.push(session);
  const utils = render(
    <DeviceSighting
      createSource={createSource}
      cameraSurface={camera}
      timer={timer}
      parameters={PARAMETERS}
      calibration={null}
      {...(options.kind === undefined ? {} : { kind: options.kind })}
      {...(options.zoomControl === true ? { zoomControl: true } : {})}
      tapSigmaPx={Number.NaN}
      cameraRequest={{}}
      onSession={onSession}
      observe={fakeObserver({ widthPx: 390, heightPx: 844 }).observe}
    />,
  );
  const q = within(utils.container);
  const settle = async (fn: () => void = () => undefined) => {
    await act(async () => {
      fn();
      for (let i = 0; i < 10; i += 1) await Promise.resolve();
    });
  };
  const press = (id: string) =>
    settle(() => {
      const el = utils.container.querySelector<HTMLElement>(`[data-control="${id}"]`);
      if (el === null) throw new Error(`no control ${id}`);
      fireEvent.click(el);
    });
  const advance = async (ms: number) => {
    for (let t = 50; t <= ms; t += 50) {
      await settle(() => {
        sensors.controls?.advanceTo(SCRIPT.startUtcMs + t);
        timer.advance(50);
      });
    }
  };
  const state = () => q.getByTestId('sighting-screen').dataset.state;
  const alerts = () => q.queryAllByRole('alert').map((a) => a.textContent);
  return { ...utils, ...q, camera, sensors, sessions, settle, press, advance, state, alerts };
}

describe('DeviceSighting (Req 18.10)', () => {
  it('starts the rear camera and asks for motion from the one tap', async () => {
    const m = mount();
    await m.settle();
    expect(m.state()).toBe('permission');
    expect(m.camera.calls).toEqual([]);
    expect(m.sensors.permissionCalls).toBe(0);
    await m.press('start');
    expect(m.sensors.permissionCalls).toBe(1);
    expect(m.camera.calls).toEqual([
      { audio: false, video: { facingMode: { ideal: 'environment' } } },
    ]);
    expect(m.state()).toBe('starting');
    expect(m.getByTestId('camera-video')).toBeTruthy();
    await m.advance(1500);
    expect(m.state()).toBe('live');
  });

  // Requirement change (18.10 as amended 2026-11-21, Open question 15): without a calibration the
  // image takes no taps and shows no Message; this test used to expect `calibration_missing`.
  it('takes no tap on the image without a calibration: no mark and no Message', async () => {
    const m = mount();
    await m.settle();
    await m.press('start');
    await m.advance(1500);
    await m.press('freeze');
    const surface = m.getByTestId('image-surface');
    await m.settle(() => {
      fireEvent.pointerDown(surface, { pointerId: 1, clientX: 50, clientY: 50 });
      fireEvent.pointerUp(surface, { pointerId: 1, clientX: 50, clientY: 50 });
    });
    expect(m.alerts()).toEqual([]);
    expect(m.queryByTestId('mark-ring')).toBeNull();
  });

  it('captures on the crosshair and reports the Session to the caller', async () => {
    const m = mount();
    await m.settle();
    await m.press('start');
    await m.advance(1500);
    await m.press('freeze');
    await m.press('capture');
    expect(m.state()).toBe('captured');
    const last = m.sessions[m.sessions.length - 1];
    expect(last?.state).toBe('captured');
    expect(last?.captured?.kind).toBe('bearing');
  });

  it('stops the camera and the Sensor source when it is unmounted', async () => {
    const m = mount();
    await m.settle();
    await m.press('start');
    await m.advance(500);
    const stream = m.camera.streams[0];
    expect(stream).toBeDefined();
    expect(stream?.tracks.every((t) => t.stopped)).toBe(false);
    const stopsBefore = m.sensors.stops;
    m.unmount();
    expect(stream?.tracks.every((t) => t.stopped)).toBe(true);
    expect(m.sensors.stops).toBeGreaterThan(stopsBefore);
  });

  it('stops a camera that was still starting when it is unmounted', async () => {
    const m = mount();
    m.camera.behaviour = { kind: 'hang' };
    await m.settle();
    await m.press('start');
    m.unmount();
    await m.settle(() => m.camera.release());
    expect(m.camera.streams.every((s) => s.tracks.every((t) => t.stopped))).toBe(true);
  });
});

describe('DeviceSighting kind (skeleton-ui task group 32, Req 18.10 as amended)', () => {
  it('with kind altitude, reports an altitude Session and captures what Sensors computes', async () => {
    const m = mount({ kind: 'altitude', script: SUN_SCRIPT });
    await m.settle();
    await m.press('start');
    expect(m.sensors.permissionCalls).toBe(1);
    await m.advance(1500);
    await m.press('freeze');
    await m.press('capture');
    expect(m.state()).toBe('captured');
    const last = m.sessions[m.sessions.length - 1];
    expect(last?.kind).toBe('altitude');
    const captured = last?.captured;
    const frozen = m.sessions.filter((x) => x.state === 'frozen').pop()?.frozen;
    if (captured?.kind !== 'altitude' || frozen === null || frozen === undefined) {
      throw new Error('no altitude capture');
    }
    const expected = captureAltitude({
      samples: frozen.history.samples,
      window: frozen.window,
      calibration: PARAMETERS.altitudeCalibration,
    });
    if (!expected.ok) throw new Error(expected.reason);
    expect(captured.altitude.apparentAltitudeRad).toBe(expected.value.apparentAltitudeRad);
    expect(Math.abs(captured.altitude.apparentAltitudeRad)).toBeGreaterThan(0.3);
    expect(m.sensors.positionCalls).toBe(0);
  });

  it('with no kind, is a bearing Session and asks for a position, as before', async () => {
    const m = mount();
    await m.settle();
    await m.press('start');
    await m.advance(1500);
    const last = m.sessions[m.sessions.length - 1];
    expect(last?.kind).toBe('bearing');
    expect(m.sensors.positionCalls).toBeGreaterThan(0);
  });
});

// Req 12.12 (c) (added 2026-12-02): the bearing of the crosshair does not change with the zoom.
describe('DeviceSighting zoom (Req 12.12)', () => {
  /** Start, live, `presses` presses of the zoom control, Freeze, Capture: the captured Bearing. */
  async function capturedAt(presses: number) {
    const m = mount({ zoomControl: true });
    await m.settle();
    await m.press('start');
    await m.advance(1500);
    for (let i = 0; i < presses; i += 1) {
      await m.settle(() => fireEvent.click(m.getByTestId('zoom-control')));
    }
    const factor = m.getByTestId('zoom-control').textContent;
    await m.press('freeze');
    await m.press('capture');
    const captured = m.sessions.at(-1)?.captured;
    if (captured === null || captured === undefined || captured.kind !== 'bearing') {
      throw new Error('no bearing captured');
    }
    return { bearing: captured.bearing, factor };
  }

  it('the same crosshair on the same scene gives the same azimuth and sigma at 1×, 2× and 4×', async () => {
    const one = await capturedAt(0);
    const two = await capturedAt(1);
    const four = await capturedAt(2);
    expect([one.factor, two.factor, four.factor]).toEqual(['1×', '2×', '4×']);
    expect(two.bearing.azimuthRad).toBe(one.bearing.azimuthRad);
    expect(four.bearing.azimuthRad).toBe(one.bearing.azimuthRad);
    expect(four.bearing.azimuthSigmaRad).toBe(one.bearing.azimuthSigmaRad);
    expect(Number.isFinite(one.bearing.azimuthRad)).toBe(true);
  });

  it('shows no control unless asked', async () => {
    const m = mount();
    await m.settle();
    await m.press('start');
    await m.advance(1500);
    expect(m.queryByTestId('zoom-control')).toBeNull();
  });
});
