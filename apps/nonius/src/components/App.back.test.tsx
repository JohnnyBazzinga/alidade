// The phone's own Back (Req 17, added 2026-12-01): Android's Back or the iPhone's edge swipe closes
// the view that opened, through that view's own Back control, instead of leaving the page.

import { defaultSessionParameters } from '@alidade/ui';
import { act, fireEvent, render, within } from '@testing-library/react';
import { describe, expect, it } from 'vitest';
import { App } from '../App';
import { fakeCameraSurface } from '../test-support/fake-camera';
import { sunSensors, SUN_SCRIPT } from '../test-support/sun-sensors';
import { testEnvironment } from '../test-support/test-environment';
import { createNoniusStore } from './store';

const SESSION_PARAMETERS = {
  ...defaultSessionParameters(),
  altitudeCalibration: { offsetRad: 0, sigmaRad: 0 },
};

const tick = async (): Promise<void> => {
  await act(async () => {
    await Promise.resolve();
    await Promise.resolve();
  });
};

function mount(over = {}) {
  const sensors = sunSensors();
  const t = testEnvironment({
    sighting: {
      kind: 'device',
      createSource: sensors.createSource,
      cameraSurface: fakeCameraSurface(),
      sessionParameters: SESSION_PARAMETERS,
    },
    ...over,
  });
  const store = createNoniusStore(t.environment);
  const utils = render(<App environment={t.environment} store={store} />);
  return { t, store, sensors, ...utils, q: within(utils.container) };
}
type Mounted = ReturnType<typeof mount>;

const userBack = (m: Mounted) => act(() => m.t.historyPage.history.userBack());

describe('the phone\u2019s Back (Req 17.1)', () => {
  it('registers nothing on a tab, and a Back from a tab is the browser\u2019s', async () => {
    const m = mount();
    await tick();
    fireEvent.click(m.q.getByRole('tab', { name: 'Map' }));
    await tick();
    expect(m.t.historyPage.history.moves).toEqual([]);
    expect(m.t.historyPage.history.index).toBe(0);
  });

  it('pushes one entry for the Sight screen, and the phone\u2019s Back returns to the tab it came from', async () => {
    const m = mount();
    fireEvent.click(m.q.getByRole('button', { name: 'Sight the Sun' }));
    await tick();
    expect(m.q.getByTestId('sight-screen')).toBeTruthy();
    expect(m.t.historyPage.history.index).toBe(1);
    await userBack(m);
    expect(m.q.queryByTestId('sight-screen')).toBeNull();
    expect(m.q.getByTestId('fix-screen')).toBeTruthy();
    expect(m.q.getByRole('tab', { name: 'Fix' }).getAttribute('aria-selected')).toBe('true');
  });

  it('returns to the Sights tab from an Index error opened there', async () => {
    const m = mount();
    fireEvent.click(m.q.getByRole('tab', { name: 'Sights' }));
    fireEvent.click(m.q.getByRole('button', { name: /Measure the index error/ }));
    await tick();
    expect(m.q.getByTestId('index-error-screen')).toBeTruthy();
    await userBack(m);
    expect(m.q.getByTestId('sights-screen')).toBeTruthy();
  });

  it('closes How it works, and the on-screen Back leaves no entry behind', async () => {
    const m = mount();
    fireEvent.click(m.q.getByRole('button', { name: 'How it works' }));
    await tick();
    expect(m.t.historyPage.history.index).toBe(1);
    await userBack(m);
    expect(m.q.getByTestId('fix-screen')).toBeTruthy();
    fireEvent.click(m.q.getByRole('button', { name: 'How it works' }));
    await tick();
    fireEvent.click(m.q.getByRole('button', { name: 'Back' }));
    await tick();
    expect(m.q.getByTestId('fix-screen')).toBeTruthy();
    expect(m.t.historyPage.history.index).toBe(0);
  });

  it('runs the view\u2019s own Back handler once, whatever the Back pressed', async () => {
    const m = mount();
    fireEvent.click(m.q.getByRole('button', { name: 'How it works' }));
    await tick();
    await userBack(m);
    await userBack(m);
    expect(m.q.getByTestId('fix-screen')).toBeTruthy();
    expect(m.t.historyPage.history.index).toBe(0);
  });
});

describe('the Sight screen\u2019s Back saves nothing (Req 17.2)', () => {
  it('drops a sight that is frozen and not captured', async () => {
    const m = mount();
    fireEvent.click(m.q.getByRole('button', { name: 'Sight the Sun' }));
    await tick();
    const press = async (id: string) => {
      const el = m.container.querySelector<HTMLElement>(`[data-control="${id}"]`);
      if (el === null) throw new Error(`no control ${id}`);
      await act(async () => fireEvent.click(el));
    };
    await press('start');
    for (let at = 50; at <= 1500; at += 50) {
      await act(async () => {
        m.sensors.controls().advanceTo(SUN_SCRIPT.startUtcMs + at);
        m.t.timer.advance(50);
      });
    }
    await press('freeze');
    expect(m.q.getByTestId('sighting-screen').dataset.state).toBe('frozen');
    await userBack(m);
    expect(m.q.getByTestId('fix-screen')).toBeTruthy();
    expect(m.store.getSnapshot().state.sights).toHaveLength(0);
  });
});

describe('the Index error screen\u2019s Back says what it dropped (Req 17.5, 2026-12-02)', () => {
  it('the phone\u2019s Back with a sight frozen returns to the Sights tab with one line', async () => {
    const m = mount();
    fireEvent.click(m.q.getByRole('tab', { name: 'Sights' }));
    fireEvent.click(m.q.getByRole('button', { name: /Measure the index error/ }));
    await tick();
    await act(async () =>
      fireEvent.click(m.q.getByRole('button', { name: "Use this phone's location" })),
    );
    await tick();
    const press = async (id: string) => {
      const el = m.container.querySelector<HTMLElement>(`[data-control="${id}"]`);
      if (el === null) throw new Error(`no control ${id}`);
      await act(async () => fireEvent.click(el));
    };
    await press('start');
    for (let at = 50; at <= 1500; at += 50) {
      await act(async () => {
        m.sensors.controls().advanceTo(SUN_SCRIPT.startUtcMs + at);
        m.t.timer.advance(50);
      });
    }
    await press('freeze');
    expect(m.q.getByTestId('sighting-screen').dataset.state).toBe('frozen');
    await userBack(m);
    expect(m.q.getByTestId('sights-screen')).toBeTruthy();
    expect(m.q.getByText('The frozen sight was not saved.')).toBeTruthy();
  });

  it('the phone\u2019s Back with nothing frozen says nothing', async () => {
    const m = mount();
    fireEvent.click(m.q.getByRole('tab', { name: 'Sights' }));
    fireEvent.click(m.q.getByRole('button', { name: /Measure the index error/ }));
    await tick();
    await userBack(m);
    expect(m.q.getByTestId('sights-screen')).toBeTruthy();
    expect(m.q.queryByText('The frozen sight was not saved.')).toBeNull();
  });
});

describe('Simulation mode (Req 17.4)', () => {
  it('uses a page that accepts no entry: nothing is pushed', async () => {
    const m = mount({
      mode: 'simulation',
      page: { pushEntry: () => false, goBack: () => false, onPop: () => () => undefined },
    });
    fireEvent.click(m.q.getByRole('button', { name: 'Sight the Sun' }));
    await tick();
    expect(m.t.historyPage.history.moves).toEqual([]);
  });
});
