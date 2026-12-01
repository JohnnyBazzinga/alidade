// Req 22.20 (added 2026-12-01): the limits line, the Simulator panel's scene description, its
// directions readout and the summary "Simulator controls" are drawn in Mira's look when the theme
// has the `dial` flag, and as before in Instrument. The test reads each part's size and background.

import { render } from '@testing-library/react';
import { afterEach, describe, expect, it } from 'vitest';
import { buildCatalogue } from '../math/scene/catalogue';
import { fakeObserver } from '../test-support/fake-observe';
import { FakeTimer } from '../test-support/fake-timer';
import { PARAMETERS } from '../test-support/session-fixtures';
import { LimitsNote } from './LimitsNote';
import { SimulatorPanel } from './SimulatorPanel';
import { applyTheme } from './theme/apply-theme';
import { instrument, mira } from './theme/themes';

const built = buildCatalogue();
if (!built.ok) throw new Error(built.reason);
const CATALOGUE = built.value;
const OPTIONS = { listeningTimeoutMs: 3000, positionTimeoutMs: 30_000, positionConfidenceScale: 1 };

const root = () => document.documentElement;
afterEach(() => {
  applyTheme(root(), instrument);
  root().removeAttribute('style');
});

function panel() {
  return render(
    <SimulatorPanel
      catalogue={CATALOGUE}
      timer={new FakeTimer()}
      parameters={PARAMETERS}
      sensorOptions={OPTIONS}
      tapSigmaPx={1}
      initialSceneId="steady"
      observe={fakeObserver({ widthPx: 390, heightPx: 844 }).observe}
      presentation="compact"
    />,
  );
}

const style = (el: Element | null): CSSStyleDeclaration => {
  if (el === null) throw new Error('part missing');
  return (el as HTMLElement).style;
};

describe('the parts that Mira draws in its own look (Req 22.20)', () => {
  it('Mira: the limits line is 15, in the dim ink, with no background', () => {
    applyTheme(root(), mira);
    const { getByTestId } = render(<LimitsNote />);
    const s = style(getByTestId('limits-note'));
    expect(s.fontSize).toBe('15px');
    expect(s.color).toBe('var(--alidade-inkDim)');
    expect(s.background).toBe('none');
  });

  it('Instrument: the limits line is 20 on the card colour, as before', () => {
    applyTheme(root(), instrument);
    const { getByTestId } = render(<LimitsNote />);
    const s = style(getByTestId('limits-note'));
    expect(s.fontSize).toBe('20px');
    expect(s.background).toBe('var(--alidade-card)');
  });

  it('Mira: the description is 15 in the dim ink; the directions readout is 12 in the numeric stack, no background; the summary is 15, weight 600', () => {
    applyTheme(root(), mira);
    const { getByTestId } = panel();
    const description = style(getByTestId('scene-description'));
    expect(description.fontSize).toBe('15px');
    expect(description.color).toBe('var(--alidade-inkDim)');
    expect(description.background).toBe('');
    const truth = style(getByTestId('truth'));
    expect(truth.fontSize).toBe('12px');
    expect(truth.fontFamily).toContain('--alidade-font-numeric');
    expect(truth.background).toBe('none');
    const summary = style(getByTestId('simulator-controls').querySelector('summary'));
    expect(summary.fontSize).toBe('15px');
    expect(summary.fontWeight).toBe('600');
  });

  it('Instrument: the description and the readout are 20, the readout on the card colour, the summary 20', () => {
    applyTheme(root(), instrument);
    const { getByTestId } = panel();
    expect(style(getByTestId('scene-description')).fontSize).toBe('20px');
    const truth = style(getByTestId('truth'));
    expect(truth.fontSize).toBe('20px');
    expect(truth.background).toBe('var(--alidade-card)');
    expect(truth.fontFamily).toContain('--alidade-font-body');
    expect(style(getByTestId('simulator-controls').querySelector('summary')).fontSize).toBe('20px');
  });
});
