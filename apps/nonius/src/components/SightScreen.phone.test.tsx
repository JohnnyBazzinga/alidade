// The Sight screen on a phone (Nonius Req 4.13 to 4.15, added 2026-12-01 after the judges' walk).
// At 390 x 664 both judges saw a yellow "Done" and no Start: the guidance and the Calibration line
// sat above the controls. jsdom does no layout, so the heights are summed from what the components
// set (as `sight-first-screen.test.tsx` does for the Simulator); the real pixels are the lead's
// check on a phone and in a browser at 1280 x 800.

import { defaultSessionParameters } from '@alidade/ui';
import { fireEvent, within } from '@testing-library/react';
import { describe, expect, it, vi } from 'vitest';
import { appWrap } from '../test-support/app-wrap';
import { fakeCameraSurface } from '../test-support/fake-camera';
import { renderScreen } from '../test-support/render-screen';
import { sunSensors, SUN_SCRIPT } from '../test-support/sun-sensors';
import { testEnvironment } from '../test-support/test-environment';
import { wrappedLines } from '../test-support/wrapped-lines';
import { LOOK } from './look';
import { SightScreen } from './SightScreen';

const SESSION_PARAMETERS = {
  ...defaultSessionParameters(),
  altitudeCalibration: { offsetRad: 0, sigmaRad: 0 },
};

function mount() {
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
  const onDone = vi.fn();
  const screen = renderScreen(<SightScreen onDone={onDone} />, w.wrap);
  const q = within(screen.container);
  const press = (id: string) =>
    screen.settle(() => {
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
  const goLive = async () => {
    await press('start');
    await advance(1500);
  };
  const takeSight = async () => {
    await goLive();
    await press('freeze');
    await press('capture');
  };
  return { screen, q, onDone, press, goLive, takeSight };
}
type Mounted = ReturnType<typeof mount>;

const px = (value: string): number => {
  const n = Number.parseFloat(value);
  return Number.isFinite(n) ? n : 0;
};
const vertical = (el: HTMLElement): number =>
  px(el.style.paddingTop) +
  px(el.style.paddingBottom) +
  px(el.style.borderTopWidth) +
  px(el.style.borderBottomWidth);
const before = (a: Element, b: Element): boolean =>
  (a.compareDocumentPosition(b) & Node.DOCUMENT_POSITION_FOLLOWING) !== 0;

function clampHeight(value: string, heightPx: number): number {
  const m = /^clamp\((\d+)px, (\d+)svh, (\d+)px\)$/.exec(value);
  if (m === null) throw new Error(`not a clamp of px and svh: ${value}`);
  return Math.min(Number(m[3]), Math.max(Number(m[1]), (Number(m[2]) / 100) * heightPx));
}

/** The height of a paragraph from its own style and its words. */
function paragraph(el: HTMLElement, widthPx: number): number {
  const font = px(el.style.fontSize) || 15;
  const inner = widthPx - px(el.style.paddingLeft) - px(el.style.paddingRight);
  return (
    wrappedLines(el.textContent ?? '', inner, font) * font * (Number(el.style.lineHeight) || 1.2) +
    vertical(el)
  );
}

/**
 * The height from the top of the page to the bottom of the control bar, and the primary row under
 * the scrolling part. The App's column is at most 480 wide, with a page margin of 20 and a top
 * padding of 28 on this screen (a page of its own).
 */
function firstView(m: Mounted, viewportWidthPx: number, heightPx: number) {
  const columnPx = Math.min(viewportWidthPx, 480);
  const innerPx = columnPx - 40;
  const section = m.q.getByTestId('sight-screen');
  const gap = px(section.style.gap);
  const parts: Record<string, number> = { mainPadding: 28 };
  const title = section.querySelector('h1') as HTMLElement;
  parts.title = px(title.style.fontSize) * Number(title.style.lineHeight) + gap;
  const safety = m.q.getByTestId('sun-safety');
  parts.safety = paragraph(safety, innerPx) + gap;
  const screen = m.q.getByTestId('sighting-screen');
  const imageBox = m.screen.container.querySelector<HTMLElement>(
    '[data-testid="image-surface"]',
  )?.parentElement;
  if (imageBox !== null && imageBox !== undefined) {
    parts.image = clampHeight(imageBox.style.height, heightPx);
    const readout = m.q.getByTestId('readout');
    let h = vertical(readout);
    for (const p of readout.querySelectorAll<HTMLElement>('p')) {
      const numeral = p.querySelector<HTMLElement>('span');
      const font = px(readout.style.fontSize);
      const f = Math.max(font, numeral === null ? 0 : px(numeral.style.fontSize));
      h +=
        wrappedLines(p.textContent ?? '', innerPx - vertical(readout), font) *
        f *
        Number(readout.style.lineHeight);
    }
    parts.readout = h;
  } else {
    // Before Start: the sentence and the compass line of the skeleton's screen.
    for (const el of screen.querySelectorAll<HTMLElement>(
      '[data-part="intro"], [data-testid="limits-note"]',
    ))
      parts[el.dataset.part ?? el.dataset.testid ?? 'text'] = paragraph(el, innerPx);
  }
  // The page's own bar holds what is not the current action (nothing, before Freeze).
  const bar = m.screen.container.querySelector<HTMLElement>('[data-testid="control-bar"]');
  if (bar !== null) {
    const buttons = [...bar.querySelectorAll<HTMLElement>('button')];
    parts.controlBar = Math.max(...buttons.map((b) => px(b.style.minHeight))) + vertical(bar);
  }
  // The pinned row holds Back and the action side by side: the taller of the two, and its padding.
  const row = m.q.getByTestId('primary-action');
  const heights = [...row.querySelectorAll<HTMLElement>('button')].map((b) =>
    Math.max(px(b.style.minHeight), px(b.style.height)),
  );
  parts.primaryRow = Math.max(...heights) + vertical(row);
  const total = Object.values(parts).reduce((a, b) => a + b, 0);
  return { parts, total, heightPx };
}

describe('SightScreen on a phone: the controls come first (Req 4.13)', () => {
  it('puts the Sun-safety line and the camera before the guidance, with Start pinned in the bar', async () => {
    const m = mount();
    await m.screen.settle();
    const safety = m.q.getByTestId('sun-safety');
    expect(safety.textContent).toContain('Look only at the screen, never at the Sun');
    // Start is in the pinned bar (Req 4.16), which is not part of the scrolling page.
    const start = within(m.q.getByTestId('primary-action')).getByRole('button', { name: 'Start' });
    expect(start).toBeTruthy();
    expect(before(safety, m.q.getByTestId('sighting-screen'))).toBe(true);
    expect(before(m.q.getByTestId('sighting-screen'), m.q.getByTestId('guidance'))).toBe(true);
    expect(before(m.q.getByTestId('sighting-screen'), m.q.getByTestId('calibration-line'))).toBe(
      true,
    );
  });

  it('keeps the whole guidance, open, before the first sight and one tap away after', async () => {
    const m = mount();
    await m.screen.settle();
    expect(m.q.getByTestId('guidance').textContent).toContain('never through binoculars');
    expect(m.q.getByTestId('guidance').querySelector('details')).toBeNull();
    await m.takeSight();
    expect(m.q.getByTestId('guidance').querySelector('details')).not.toBeNull();
  });

  it.each([
    [390, 664],
    [1280, 800],
  ])('shows Start inside the first view at %i x %i', async (w, h) => {
    const m = mount();
    await m.screen.settle();
    const { parts, total } = firstView(m, w, h);
    expect(total, JSON.stringify(parts)).toBeLessThanOrEqual(h);
  });

  it.each([
    [390, 664],
    [1280, 800],
  ])('shows the altitude and Freeze inside the first view once live at %i x %i', async (w, h) => {
    const m = mount();
    await m.screen.settle();
    await m.goLive();
    expect(m.q.getByTestId('sighting-screen').dataset.state).toBe('live');
    const { parts, total } = firstView(m, w, h);
    expect(total, JSON.stringify(parts)).toBeLessThanOrEqual(h);
  });

  it('keeps the primary row in the flow, a layer over nothing (nothing covers Freeze)', async () => {
    const m = mount();
    await m.screen.settle();
    await m.goLive();
    for (const el of [m.q.getByTestId('primary-action'), m.q.getByTestId('sight-screen')]) {
      expect(el.style.position).toBe('');
    }
  });
});

// Req 4.16 (added 2026-12-01, the judges' list part 3): at 390 x 664 with the camera live Freeze sat
// under the pinned bar. The bar holds the round Back at the left and the state's action at the
// right; Done after a capture. The handlers are the Session's own and the screen's.
describe('SightScreen: the pinned bar, Back and the state\u2019s action (Req 4.16, 4.14)', () => {
  const bar = (m: Mounted) => m.q.getByTestId('primary-action');
  const names = (m: Mounted) =>
    [...bar(m).querySelectorAll('button')].map(
      (b) => b.getAttribute('aria-label') ?? b.textContent ?? '',
    );

  it('before the camera: the round Back, then the primary Start', async () => {
    const m = mount();
    await m.screen.settle();
    expect(names(m)).toEqual(['Back', 'Start']);
    const back = within(bar(m)).getByRole('button', { name: 'Back' });
    expect(back.dataset.primary).toBeUndefined();
    expect(back.style.width).toBe(`${LOOK.roundButton.width}px`);
    expect(back.style.borderRadius).toBe('50%');
    expect(back.textContent).toBe('');
    expect(back.querySelector('svg')).not.toBeNull();
    const start = within(bar(m)).getByRole('button', { name: 'Start' });
    expect(start.dataset.primary).toBe('true');
    expect(within(bar(m)).queryByRole('button', { name: 'Done' })).toBeNull();
    // Nothing of the action is left in the page.
    expect(m.q.getByTestId('sighting-screen').querySelector('[data-control="start"]')).toBeNull();
    fireEvent.click(back);
    expect(m.onDone).toHaveBeenCalledTimes(1);
  });

  it('live: Back, then the primary Freeze, which freezes', async () => {
    const m = mount();
    await m.screen.settle();
    await m.goLive();
    expect(m.q.getByTestId('sighting-screen').dataset.state).toBe('live');
    expect(names(m)).toEqual(['Back', 'Freeze']);
    expect(within(bar(m)).getByRole('button', { name: 'Freeze' }).dataset.primary).toBe('true');
    await m.press('freeze');
    expect(m.q.getByTestId('sighting-screen').dataset.state).toBe('frozen');
  });

  it('frozen: Back, then the primary Capture; "Back to live" stays in the page', async () => {
    const m = mount();
    await m.screen.settle();
    await m.goLive();
    await m.press('freeze');
    expect(names(m)).toEqual(['Back', 'Capture']);
    const unfreeze = m.screen.container.querySelector('[data-control="unfreeze"]');
    expect(unfreeze).not.toBeNull();
    expect(bar(m).contains(unfreeze)).toBe(false);
    await m.press('capture');
    expect(m.q.getByTestId('sight-taken')).toBeTruthy();
  });

  it('after a capture: Back, then the primary Done, with the same handler as Back', async () => {
    const m = mount();
    await m.screen.settle();
    await m.takeSight();
    expect(names(m)).toEqual(['Back', 'Done']);
    const done = within(bar(m)).getByRole('button', { name: 'Done' });
    expect(done.dataset.primary).toBe('true');
    fireEvent.click(done);
    expect(m.onDone).toHaveBeenCalledTimes(1);
  });

  it('returns to Freeze after "Take another"', async () => {
    const m = mount();
    await m.screen.settle();
    await m.takeSight();
    await m.press('again');
    expect(m.q.getByTestId('sighting-screen').dataset.state).toBe('live');
    expect(names(m)).toEqual(['Back', 'Freeze']);
  });

  it('keeps the Sun-safety line above the camera and the bar in the flow', async () => {
    const m = mount();
    await m.screen.settle();
    await m.goLive();
    expect(before(m.q.getByTestId('sun-safety'), m.q.getByTestId('sighting-screen'))).toBe(true);
    expect(bar(m).style.position).toBe('');
  });
});

// Req 4.15 (added 2026-12-01): both judges asked which number was their sight. On an uncalibrated
// phone they saw "±0.1°" above "±3.6°".
describe('SightScreen: one sight, one accuracy (Req 4.15)', () => {
  it('leads with the saved sight, 1-sigma with the calibration, before the raw reading', async () => {
    const m = mount();
    await m.screen.settle();
    await m.takeSight();
    const saved = m.q.getByTestId('sight-taken');
    // Requirement change (Req 4.17, 2026-12-01): this phone has no index error, so the receipt no
    // longer says "with calibration" (it used to); `SightScreen.receipt.test.tsx` has both cases.
    expect(saved.textContent).toMatch(
      /^Saved Sun altitude \d+\.\d° ± \d+\.\d° \(1-sigma, no index error applied\)/,
    );
    expect(saved.textContent).not.toContain('Sight taken');
    const summary = m.q.getByTestId('capture-summary');
    expect(before(saved, summary)).toBe(true);
    // The saved sight is above the image, so it is the first number on the screen.
    expect(before(saved, m.q.getByTestId('sighting-screen'))).toBe(true);
  });

  it('puts the raw tilt and its shake under "Measurement details"', async () => {
    const m = mount();
    await m.screen.settle();
    await m.takeSight();
    const summary = m.q.getByTestId('capture-summary');
    const heading = summary.querySelector('[data-part="details-heading"]');
    expect(heading?.textContent).toBe('Measurement details');
    const headline = summary.querySelector('[data-part="headline"]');
    if (heading === null || headline === null) throw new Error('missing parts');
    expect(before(heading, headline)).toBe(true);
    expect(headline.textContent).toMatch(/^Altitude \d+\.\d°, 1-sigma ±\d+\.\d°$/);
    expect(summary.textContent).toContain('Hand shake');
  });

  it('shows no compass tip for an altitude sight', async () => {
    const m = mount();
    await m.screen.settle();
    await m.takeSight();
    expect(m.q.getByTestId('capture-summary').textContent).not.toMatch(/compass/i);
    expect(m.q.queryByTestId('limits-note')).toBeNull();
  });
});
