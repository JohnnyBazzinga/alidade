// Req 11.1 and 11.5 as amended 2026-12-01 (the judges' walk): in the Simulator the green dot is the
// scene's true position, not this phone's GPS, and the control and the legend say so. This phone's
// mode keeps the old words.

import { CATALOGUE_ORIGIN } from '@alidade/ui';
import { within } from '@testing-library/react';
import { describe, expect, it, vi } from 'vitest';
import { appWrap } from '../test-support/app-wrap';
import { noiseFreeSights } from '../test-support/noise-free';
import { renderScreen } from '../test-support/render-screen';
import { testEnvironment } from '../test-support/test-environment';
import { defaultParameters } from '../math/parameters';
import { FixScreen } from './FixScreen';
import { MapScreen } from './MapScreen';

const params = defaultParameters();
const T = [
  Date.UTC(2026, 11, 21, 11, 40),
  Date.UTC(2026, 11, 21, 14, 40),
  Date.UTC(2026, 11, 21, 17, 40),
];

function mount(mode: 'device' | 'simulation', screenOf: 'fix' | 'map') {
  const t = testEnvironment({ mode });
  const w = appWrap(t);
  for (const s of noiseFreeSights(CATALOGUE_ORIGIN, T, 0, true, params))
    w.store.dispatch({ kind: 'capture', sight: s });
  const screen = renderScreen(
    screenOf === 'fix' ? (
      <FixScreen onSight={vi.fn()} onMeasureIndexError={vi.fn()} onHowItWorks={vi.fn()} />
    ) : (
      <MapScreen />
    ),
    w.wrap,
  );
  return { t, store: w.store, screen, q: within(screen.container) };
}

describe('the Comparison in Simulation mode (Req 11.1, 11.5)', () => {
  it('offers "Compare with the scene\'s true position" on the Fix screen, and not the GPS', () => {
    const m = mount('simulation', 'fix');
    expect(
      m.q.queryByRole('button', { name: "Compare with the scene's true position" }),
    ).not.toBeNull();
    expect(m.q.queryByRole('button', { name: /GPS/ })).toBeNull();
  });

  it('keeps "Compare with this phone’s GPS" in this phone’s mode', () => {
    const m = mount('device', 'fix');
    expect(m.q.queryByRole('button', { name: "Compare with this phone's GPS" })).not.toBeNull();
    expect(m.q.queryByRole('button', { name: /true position/ })).toBeNull();
  });

  it('says on the Map that the green dot is the scene’s true position, for comparison only', async () => {
    const m = mount('simulation', 'map');
    await m.screen.settle(() => void m.store.compareWithGps());
    const legend = m.q.getByTestId('map-legend').textContent ?? '';
    expect(legend).toContain("The green dot: the scene's true position, for comparison only.");
    expect(legend).not.toContain('GPS');
  });

  it('says on the Map that the green dot is this phone’s GPS position in this phone’s mode', async () => {
    const m = mount('device', 'map');
    await m.screen.settle(() => void m.store.compareWithGps());
    expect(m.q.getByTestId('map-legend').textContent).toContain(
      "The green dot: this phone's GPS position, for comparison only.",
    );
  });
});
