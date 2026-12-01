// The App: the tabs, the three full screens, the primary-action row and the banner (design §9).

import { fireEvent, render, within } from '@testing-library/react';
import { describe, expect, it } from 'vitest';
import { App, scrollerSides } from '../App';
import { appWrap } from '../test-support/app-wrap';
import { createNoniusStore } from './store';
import { testEnvironment } from '../test-support/test-environment';

function mount(over = {}) {
  const t = testEnvironment(over);
  const store = createNoniusStore(t.environment);
  const utils = render(<App environment={t.environment} store={store} />);
  void appWrap;
  return { t, store, ...utils, q: within(utils.container) };
}

const tab = (q: ReturnType<typeof within>, name: string) => q.getByRole('tab', { name });

describe('App', () => {
  it('opens on the Fix tab with the three tabs', () => {
    const m = mount();
    expect(m.q.getByTestId('fix-screen')).toBeTruthy();
    expect(tab(m.q, 'Fix').getAttribute('aria-selected')).toBe('true');
    expect(m.q.getAllByRole('tab').map((t) => t.textContent)).toEqual(['Fix', 'Sights', 'Map']);
  });

  it('moves between the tabs', () => {
    const m = mount();
    fireEvent.click(tab(m.q, 'Sights'));
    expect(m.q.getByTestId('sights-screen')).toBeTruthy();
    fireEvent.click(tab(m.q, 'Map'));
    expect(m.q.getByTestId('map-screen')).toBeTruthy();
    fireEvent.click(tab(m.q, 'Fix'));
    expect(m.q.getByTestId('fix-screen')).toBeTruthy();
  });

  it('puts the Fix screen’s primary action in the flow, the Sun dial’s button (Req 16.3), and the other screens’ in the row between the scrolling part and the tab bar', () => {
    const m = mount();
    const row = m.q.getByTestId('primary-row');
    expect(row.childElementCount).toBe(0);
    const dial = within(m.q.getByTestId('sun-dial')).getByRole('button', { name: 'Sight the Sun' });
    expect(dial.dataset.primary).toBe('true');
    expect(m.q.getByTestId('app-main').contains(dial)).toBe(true);
    const shell = m.q.getByTestId('app-shell');
    const order = [...shell.children].map((c) => (c as HTMLElement).dataset.testid);
    expect(order.indexOf('app-main')).toBeLessThan(order.indexOf('primary-row'));
    expect(order.indexOf('primary-row')).toBeLessThan(order.indexOf('tab-bar'));
  });

  it('opens the Sight screen from the dial, without the header or the tab bar, and Back returns (Req 4.14: no sight yet, so no Done)', () => {
    const m = mount();
    fireEvent.click(m.q.getByRole('button', { name: 'Sight the Sun' }));
    expect(m.q.queryByTestId('app-header')).toBeNull();
    expect(m.q.getByTestId('sight-screen')).toBeTruthy();
    expect(m.q.queryByTestId('tab-bar')).toBeNull();
    const row = within(m.q.getByTestId('primary-row'));
    expect(row.queryByRole('button', { name: 'Done' })).toBeNull();
    fireEvent.click(row.getByRole('button', { name: 'Back' }));
    expect(m.q.getByTestId('fix-screen')).toBeTruthy();
    expect(m.q.getByTestId('tab-bar')).toBeTruthy();
  });

  it('opens the Index error screen and comes back on Cancel', () => {
    const m = mount();
    fireEvent.click(m.q.getByRole('button', { name: 'Measure the index error' }));
    expect(m.q.getByTestId('index-error-screen')).toBeTruthy();
    fireEvent.click(m.q.getByRole('button', { name: 'Cancel' }));
    expect(m.q.getByTestId('fix-screen')).toBeTruthy();
  });

  it('opens How it works and comes back on Back', () => {
    const m = mount();
    fireEvent.click(m.q.getByRole('button', { name: 'How it works' }));
    expect(m.q.getByTestId('how-it-works')).toBeTruthy();
    fireEvent.click(m.q.getByRole('button', { name: 'Back' }));
    expect(m.q.getByTestId('fix-screen')).toBeTruthy();
  });

  it('shows no banner on a phone and a banner, in the flow, in Simulation mode', () => {
    expect(mount().q.queryByTestId('simulation-banner')).toBeNull();
    const m = mount({ mode: 'simulation' });
    const banner = m.q.getByTestId('simulation-banner');
    expect(banner.style.position).toBe('');
    // Mira's header comes first on a tab, and the banner right under it.
    const children = [...m.q.getByTestId('app-shell').children];
    expect(children[0]).toBe(m.q.getByTestId('app-header'));
    expect(children[1]).toBe(banner);
  });

  it('shows what the shell hands it under the banner (the phone bar), and not on a phone', () => {
    const t = testEnvironment({ mode: 'simulation' });
    const store = createNoniusStore(t.environment);
    const { getByTestId } = render(
      <App environment={t.environment} store={store} phoneBar={<p data-testid="bar">bar</p>} />,
    );
    const shell = getByTestId('app-shell');
    expect([...shell.children].map((c) => (c as HTMLElement).dataset.testid).slice(0, 3)).toEqual([
      'app-header',
      'simulation-banner',
      'bar',
    ]);
  });

  // Req 16.3 as amended 2026-12-01: the judges found it at y = 953 in an 800 px view.
  it("puts the mode control first on the Fix tab: before the reviewer's path and the Fix screen", () => {
    const t = testEnvironment({ mode: 'simulation' });
    const store = createNoniusStore(t.environment);
    const { getByTestId } = render(
      <App
        environment={t.environment}
        store={store}
        reviewerPath={<p data-testid="path">path</p>}
        modeControl={<p data-testid="mode-control">mode</p>}
      />,
    );
    const mode = getByTestId('mode-control');
    const follows = (other: HTMLElement) =>
      (mode.compareDocumentPosition(other) & Node.DOCUMENT_POSITION_FOLLOWING) !== 0;
    expect(follows(getByTestId('path'))).toBe(true);
    expect(follows(getByTestId('fix-screen'))).toBe(true);
    expect(getByTestId('app-main').firstElementChild?.firstElementChild).toBe(mode);
  });
});

// 2026-12-01 (judges' list part 3, item 2): with the pointer in the margins of a laptop the wheel did
// nothing, because only `main`, inside the 480 px column, scrolled. `main` is now the full-width
// scroller: it reaches both edges of the page, and its padding keeps the content in the column.
describe('the scroller spans the page (2026-12-01)', () => {
  it('has the sides of the full-width scroller: a margin out to the page and a padding back in', () => {
    const sides = scrollerSides(20);
    expect(sides.marginLeft).toBe('calc(50% - 50vw)');
    expect(sides.marginRight).toBe('calc(50% - 50vw)');
    expect(sides.paddingLeft).toBe('calc(50vw - 50% + 20px)');
    expect(sides.paddingRight).toBe('calc(50vw - 50% + 20px)');
    expect(scrollerSides(0).paddingLeft).toBe('calc(50vw - 50% + 0px)');
  });

  it('puts them on the element that scrolls, and keeps the column and the bars where they were', () => {
    const m = mount().q;
    const main = m.getByTestId('app-main');
    expect(main.style.overflowY).toBe('auto');
    expect(main.style.marginLeft).toBe('calc(50% - 50vw)');
    expect(main.style.marginRight).toBe('calc(50% - 50vw)');
    // The simulated DOM rewrites a calc(), so the expectation is written through it too.
    const probe = document.createElement('div');
    probe.style.paddingLeft = 'calc(50vw - 50% + 20px)';
    expect(main.style.paddingLeft).toBe(probe.style.paddingLeft);
    expect(main.style.paddingRight).toBe(probe.style.paddingLeft);
    const shell = m.getByTestId('app-shell');
    expect(shell.style.maxWidth).toBe('480px');
    expect(shell.lastElementChild).toBe(m.getByTestId('tab-bar'));
  });
});
