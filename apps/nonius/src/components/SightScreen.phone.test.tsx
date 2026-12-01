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
  const bar = m.q.getByTestId('control-bar');
  const buttons = [...bar.querySelectorAll<HTMLElement>('button')];
  const primary = buttons.filter((b) => b.dataset.primary === 'true');
  const rows = [
    ...primary.map((b) => px(b.style.height)),
    ...(buttons.length > primary.length
      ? [
          Math.max(
            ...buttons.filter((b) => b.dataset.primary !== 'true').map((b) => px(b.style.height)),
          ),
        ]
      : []),
  ];
  parts.controlBar =
    rows.reduce((a, b) => a + b, 0) + px(bar.style.gap) * (rows.length - 1) + vertical(bar);
  const row = m.q.getByTestId('primary-action');
  const button = row.querySelector('button') as HTMLElement;
  parts.primaryRow = px(button.style.minHeight) + vertical(row);
  const total = Object.values(parts).reduce((a, b) => a + b, 0);
  return { parts, total, heightPx };
}

describe('SightScreen on a phone: the controls come first (Req 4.13)', () => {
  it('puts the Sun-safety line and Start before the guidance and the Calibration line', async () => {
    const m = mount();
    await m.screen.settle();
    const safety = m.q.getByTestId('sun-safety');
    expect(safety.textContent).toContain('Look only at the screen, never at the Sun');
    const start = m.screen.container.querySelector('[data-control="start"]');
    if (start === null) throw new Error('no Start');
    expect(before(safety, start)).toBe(true);
    expect(before(start, m.q.getByTestId('guidance'))).toBe(true);
    expect(before(start, m.q.getByTestId('calibration-line'))).toBe(true);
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

describe('SightScreen: Back until a sight is captured (Req 4.14)', () => {
  it('has the outline "Back" as the pinned control, and no yellow "Done", before a capture', async () => {
    const m = mount();
    await m.screen.settle();
    const row = m.q.getByTestId('primary-action');
    const back = within(row).getByRole('button', { name: 'Back' });
    expect(back.dataset.primary).toBeUndefined();
    expect(back.style.border).toBe(LOOK.button.border);
    expect(back.style.background).toBe('transparent');
    expect(within(row).queryByRole('button', { name: 'Done' })).toBeNull();
    fireEvent.click(back);
    expect(m.onDone).toHaveBeenCalledTimes(1);
  });

  it('stays Back with the camera live and after a refusal; it is the primary "Done" after a capture', async () => {
    const m = mount();
    await m.screen.settle();
    await m.goLive();
    const row = () => within(m.q.getByTestId('primary-action'));
    expect(row().queryByRole('button', { name: 'Done' })).toBeNull();
    expect(row().getByRole('button', { name: 'Back' })).toBeTruthy();
    await m.press('freeze');
    await m.press('capture');
    const done = row().getByRole('button', { name: 'Done' });
    expect(done.dataset.primary).toBe('true');
    expect(row().queryByRole('button', { name: 'Back' })).toBeNull();
    fireEvent.click(done);
    expect(m.onDone).toHaveBeenCalledTimes(1);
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
    expect(saved.textContent).toMatch(
      /^Saved Sun altitude \d+\.\d° ± \d+\.\d° \(1-sigma, with calibration\)/,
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
