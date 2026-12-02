// The App (design §9 navigation; Req 1.5, 1.10, 10.3, 17.1, 17.4): the four tabs always there but
// on the Sight screen and in a sheet; a link with a code opens the Inbox sheet over the Smoke
// screen; the mode control only when the browser has motion sensors; the Simulation banner on
// every screen in Simulation mode; everything in the page's flow.

import { act, fireEvent, render, within } from '@testing-library/react';
import { describe, expect, it } from 'vitest';
import { App, scrollerSides } from '../App';
import { SIMULATION_TEXT } from '../math/texts';
import {
  createFakeEnvironment,
  type FakeEnvironmentOptions,
} from '../test-support/fake-environment';
import { FakeMapLibre } from '../test-support/fake-maplibre';
import { postsIncident } from '../test-support/geometry-fixtures';
import { canonicalOf, INCIDENT_ID } from '../test-support/incident-fixtures';
import { storedWith } from '../test-support/render-screen';
import type { PhoneInHand } from './PhoneInHandBar';
import { createVigiaStore } from './store';

function mount(
  options: FakeEnvironmentOptions = {},
  hasDeviceOrientation = true,
  phoneInHand?: PhoneInHand,
) {
  const fake = createFakeEnvironment({
    map: new FakeMapLibre(),
    storedItems: storedWith([postsIncident(['west', 'east'])]),
    ...options,
  });
  const store = createVigiaStore(fake.environment);
  store.start();
  const modes: string[] = [];
  const utils = render(
    <App
      environment={fake.environment}
      store={store}
      hasDeviceOrientation={hasDeviceOrientation}
      onModeChange={(m) => void modes.push(m)}
      {...(phoneInHand === undefined ? {} : { phoneInHand })}
    />,
  );
  const tabs = () => utils.queryByTestId('tab-bar');
  const tap = (name: string | RegExp) => fireEvent.click(utils.getByRole('button', { name }));
  const tab = (name: string) => fireEvent.click(utils.getByRole('tab', { name }));
  return { ...utils, fake, store, modes, tabs, tap, tab };
}

describe('the tabs (design §9)', () => {
  it('starts on the Smoke screen with the four tabs', () => {
    const a = mount();
    expect(a.getByTestId('smoke-screen')).toBeTruthy();
    expect(within(a.getByTestId('tab-bar')).getAllByRole('tab')).toHaveLength(4);
  });

  it('shows each screen from its tab, with the tabs still there', async () => {
    const a = mount();
    a.tab('Sightings');
    expect(a.getByTestId('sightings-screen')).toBeTruthy();
    await act(async () => a.tab('Map'));
    expect(a.getByTestId('map-screen')).toBeTruthy();
    a.tab('Emergency');
    expect(a.getByTestId('emergency-screen')).toBeTruthy();
    expect(a.tabs()).not.toBeNull();
    a.tab('Smoke');
    expect(a.getByTestId('smoke-screen')).toBeTruthy();
  });

  it('hides the tabs on the Sight screen, and Back brings them back', () => {
    const a = mount();
    a.tap('Sight the smoke');
    expect(a.getByTestId('sight-screen')).toBeTruthy();
    expect(a.tabs()).toBeNull();
    a.tap('Back');
    expect(a.getByTestId('smoke-screen')).toBeTruthy();
    expect(a.tabs()).not.toBeNull();
  });

  it('hides the tabs in the Inbox, the Share and the privacy sheets', () => {
    const a = mount();
    a.tap(/Add a sighting someone sent me/);
    expect(a.getByTestId('inbox-sheet')).toBeTruthy();
    expect(a.tabs()).toBeNull();
    a.tap('Close');
    fireEvent.click(a.getByTestId('data-tile'));
    a.tap('What leaves this phone');
    expect(a.getByTestId('privacy-page')).toBeTruthy();
    expect(a.tabs()).toBeNull();
    a.tap('Back');
    a.tab('Sightings');
    const row = a.getAllByTestId('sighting-row')[0];
    if (row === undefined) throw new Error('no row');
    fireEvent.click(within(row).getByRole('button', { name: 'Share' }));
    expect(a.getByTestId('share-sheet')).toBeTruthy();
    expect(a.tabs()).toBeNull();
    a.tap('Close');
    expect(a.getByTestId('sightings-screen')).toBeTruthy();
  });
});

describe('a link with a code (Req 10.3)', () => {
  it('opens the Inbox sheet over the Smoke screen, the code held and the address replaced', () => {
    const { code } = canonicalOf(5, INCIDENT_ID, {}, 'received');
    const a = mount({ href: `https://app.example.test/#${code}` });
    expect(a.getByTestId('inbox-sheet')).toBeTruthy();
    expect(a.getAllByTestId('inbox-card')).toHaveLength(1);
    expect(a.fake.page.history.calls.map((c) => c.url)).toEqual(['https://app.example.test/']);
    a.tap('Close');
    expect(a.getByTestId('smoke-screen')).toBeTruthy();
  });

  it('opens the Inbox sheet for a code that arrives in the fragment later', () => {
    const a = mount();
    const { code } = canonicalOf(5, INCIDENT_ID, {}, 'received');
    act(() => {
      a.fake.page.location.setRaw(`https://app.example.test/#${code}`, `#${code}`);
      a.fake.page.events.dispatch();
    });
    expect(a.getByTestId('inbox-sheet')).toBeTruthy();
  });
});

describe('the mode control (Req 17.1)', () => {
  it('is on the Smoke screen when the browser has motion sensors', () => {
    const a = mount({}, true);
    fireEvent.click(a.getByTestId('data-tile'));
    const control = a.getByTestId('mode-control');
    expect(
      within(control).getByRole('button', { name: 'This phone' }).getAttribute('aria-pressed'),
    ).toBe('true');
    fireEvent.click(within(control).getByRole('button', { name: 'Simulator' }));
    expect(a.modes).toEqual(['simulation']);
  });

  it('is not there without motion sensors', () => {
    const a = mount({ mode: 'simulation' }, false);
    expect(a.queryByTestId('mode-control')).toBeNull();
  });
});

describe('Simulation mode (Req 17.4)', () => {
  it('shows the banner on every screen and sheet', async () => {
    const a = mount({ mode: 'simulation' }, false);
    const banner = () => a.getByTestId('simulation-banner').textContent;
    expect(banner()).toBe(SIMULATION_TEXT);
    for (const name of ['Sightings', 'Map', 'Emergency', 'Smoke']) {
      await act(async () => a.tab(name));
      expect(banner()).toBe(SIMULATION_TEXT);
    }
    a.tap('Sight the smoke');
    expect(banner()).toBe(SIMULATION_TEXT);
    a.tap('Back');
    a.tap(/Add a sighting someone sent me/);
    expect(banner()).toBe(SIMULATION_TEXT);
  });

  it('has no banner on a phone', () => {
    const a = mount();
    expect(a.queryByTestId('simulation-banner')).toBeNull();
  });
});

describe('the layout (skeleton-ui Req 13.13, 18.11)', () => {
  it('puts nothing in a fixed or absolute layer: the tabs end a column whose middle scrolls', () => {
    const a = mount();
    for (const element of a.container.querySelectorAll<HTMLElement>('*')) {
      expect(['fixed', 'absolute', 'sticky']).not.toContain(element.style.position);
    }
    const shell = a.getByTestId('app-shell');
    expect(shell.style.display).toBe('flex');
    expect(shell.lastElementChild).toBe(a.getByTestId('tab-bar'));
    expect(a.getByTestId('app-main').style.overflowY).toBe('auto');
    expect(a.getByTestId('app-main').style.overflowX).toBe('hidden');
  });
});

/** Whether `a` comes before `b` in the document. */
const before = (a: Element, b: Element) =>
  (a.compareDocumentPosition(b) & Node.DOCUMENT_POSITION_FOLLOWING) !== 0;

// Task 21.3 (design §9: the primary action where the thumb is). On a phone the Smoke screen with a
// Fix was three screens long with "Sight the smoke" at its end, and Copy came after the Emergency
// text. Each screen's primary action is in a row of its own between the part that scrolls and the
// tab bar, in the column: not a layer over anything.
describe('the primary action, above the tabs (task 21.3)', () => {
  const rowOf = (a: ReturnType<typeof mount>) => a.getByTestId('primary-row');

  it('on the Smoke screen with a position: Show on map, after the scrolling part and before the tabs (2026-11-28)', () => {
    const a = mount();
    const row = rowOf(a);
    const map = within(row).getByRole('button', { name: 'Show on map' });
    expect(map.dataset.primary).toBe('true');
    expect(a.getByTestId('app-main').contains(map)).toBe(false);
    expect(a.getAllByRole('button', { name: 'Show on map' })).toHaveLength(1);
    expect(row.parentElement).toBe(a.getByTestId('app-shell'));
    expect(before(a.getByTestId('app-main'), row)).toBe(true);
    expect(before(row, a.getByTestId('tab-bar'))).toBe(true);
    expect(row.nextElementSibling).toBe(a.getByTestId('tab-bar'));
    // The secondary controls stay in the scrolling part.
    const main = within(a.getByTestId('app-main'));
    expect(main.getByRole('button', { name: /Add a sighting someone sent me/ })).toBeTruthy();
    fireEvent.click(a.getByTestId('data-tile'));
    expect(main.getByRole('button', { name: 'Delete everything on this phone' })).toBeTruthy();
    // "Sight the smoke" is a secondary control in the scrolling part, once.
    const sight = main.getByRole('button', { name: 'Sight the smoke' });
    expect(sight.dataset.primary).toBeUndefined();
    expect(a.getAllByRole('button', { name: 'Sight the smoke' })).toHaveLength(1);
  });

  it('on the Emergency screen: Copy, with its result, in the row; the switch in the scrolling part', () => {
    const a = mount();
    a.tab('Emergency');
    const row = rowOf(a);
    expect(within(row).getByRole('button', { name: 'Copy the text' }).dataset.primary).toBe('true');
    expect(within(row).getByTestId('copy-box')).toBeTruthy();
    expect(
      within(a.getByTestId('app-main')).getByRole('switch', {
        name: 'Include where I took my last sighting',
      }),
    ).toBeTruthy();
    expect(row.nextElementSibling).toBe(a.getByTestId('tab-bar'));
  });

  it('is empty on the screens that have none, and in no fixed, absolute or sticky layer', async () => {
    const a = mount();
    for (const name of ['Sightings', 'Map']) {
      await act(async () => a.tab(name));
      expect(rowOf(a).childElementCount).toBe(0);
    }
    for (const element of [rowOf(a), ...rowOf(a).querySelectorAll<HTMLElement>('*')]) {
      expect(['fixed', 'absolute', 'sticky']).not.toContain(element.style.position);
    }
  });

  it('runs the actions: Show on map opens the Map tab, Sight the smoke the Sight screen', () => {
    const a = mount();
    fireEvent.click(within(rowOf(a)).getByRole('button', { name: 'Show on map' }));
    expect(a.getByTestId('map-screen')).toBeTruthy();
    a.tab('Smoke');
    fireEvent.click(a.getByRole('button', { name: 'Sight the smoke' }));
    expect(a.getByTestId('sight-screen')).toBeTruthy();
  });
});

// Task 21.5: in Simulation mode every screen says which simulated phone is in hand, under the
// banner, with the control that changes it; and the first screen, with nothing sighted, gives
// the reviewer's path in three numbered lines.
describe('the phone in hand, in Simulation mode (task 21.5)', () => {
  const hand = (chosen: string[]): PhoneInHand => ({
    stationId: 'west',
    stations: [
      { id: 'west', name: 'West post' },
      { id: 'east', name: 'East post' },
    ],
    onSelect: (id) => void chosen.push(id),
  });

  it('is said under the banner on every screen and sheet, with its chooser', async () => {
    const chosen: string[] = [];
    const a = mount({ mode: 'simulation', storedItems: {} }, false, hand(chosen));
    const check = () => {
      const bar = a.getByTestId('phone-in-hand');
      expect(bar.previousElementSibling).toBe(a.getByTestId('simulation-banner'));
      const select = within(bar).getByLabelText('You hold the phone at') as HTMLSelectElement;
      expect(select.value).toBe('west');
      expect([...select.options].map((o) => o.text)).toEqual(['West post', 'East post']);
    };
    check();
    for (const name of ['Sightings', 'Map', 'Emergency', 'Smoke']) {
      await act(async () => a.tab(name));
      check();
    }
    a.tap('Sight the smoke');
    check();
    a.tap('Back');
    a.tap(/Add a sighting someone sent me/);
    check();
    fireEvent.change(a.getByLabelText('You hold the phone at'), { target: { value: 'east' } });
    expect(chosen).toEqual(['east']);
  });

  it('is not there on a phone', () => {
    const a = mount();
    expect(a.queryByTestId('phone-in-hand')).toBeNull();
    expect(a.queryByTestId('reviewer-path')).toBeNull();
  });

  // Req 22.19 (f1) as amended 2026-12-01: the path counts the steps of the step line, one for each
  // post, then send, then add: four for two posts, where it said "three steps" beside "Step 1 of 4".
  it('gives the path as many numbered lines as the step line counts, and says so in its title', () => {
    const a = mount({ mode: 'simulation', storedItems: {} }, false, hand([]));
    const path = a.getByTestId('reviewer-path');
    const lines = [...path.querySelectorAll('ol > li')].map((li) => li.textContent ?? '');
    expect(path.querySelector('h2')?.textContent).toBe('Try it in four steps');
    expect(path.querySelector('ol')).not.toBeNull();
    expect(lines).toHaveLength(4);
    expect(lines[0]).toMatch(/West post/);
    expect(lines[1]).toMatch(/another post/);
    expect(lines[2]).toMatch(/Send one sighting/);
    expect(lines[3]).toMatch(/add it/i);
    expect(lines[3]).toMatch(/same smoke/);
    for (const line of lines) expect(line.length).toBeLessThanOrEqual(90);
  });

  it('counts a third post as a fifth step, in the title and the lines', () => {
    const three: PhoneInHand = {
      ...hand([]),
      stations: [
        { id: 'west', name: 'West post' },
        { id: 'east', name: 'East post' },
        { id: 'side', name: 'Side post' },
      ],
    };
    const a = mount({ mode: 'simulation', storedItems: {} }, false, three);
    const path = a.getByTestId('reviewer-path');
    expect(path.querySelector('h2')?.textContent).toBe('Try it in five steps');
    expect(path.querySelectorAll('ol > li')).toHaveLength(5);
  });

  it('gives no path once this phone holds a smoke', () => {
    const a = mount({ mode: 'simulation' }, false, hand([]));
    expect(a.getByTestId('phone-in-hand')).toBeTruthy();
    expect(a.queryByTestId('reviewer-path')).toBeNull();
  });
});

// Task 23.4 and 23.6 (2026-11-21; Req 3.10, 6.12).
describe('the Sight route is the whole column (Req 3.10, design D23.1)', () => {
  it('gives the route of the phone no padding in the column, and the other routes their padding', () => {
    // The sides are those of the full-width scroller (2026-12-01): `+ 0px` is no page margin.
    const probe = (value: string) => {
      const el = document.createElement('div');
      el.style.paddingLeft = value;
      return el.style.paddingLeft;
    };
    const a = mount();
    expect(a.getByTestId('app-main').style.paddingTop).not.toBe('0px');
    expect(a.getByTestId('app-main').style.paddingLeft).toBe(probe(scrollerSides(20).paddingLeft));
    a.tap('Sight the smoke');
    const main = a.getByTestId('app-main');
    expect(main.style.paddingTop).toBe('0px');
    expect(main.style.paddingBottom).toBe('0px');
    expect(main.style.paddingLeft).toBe(probe(scrollerSides(0).paddingLeft));
    a.tap('Back');
    expect(a.getByTestId('app-main').style.paddingTop).not.toBe('0px');
  });
});

describe('"Show on map" (Req 6.12)', () => {
  it('goes from the first view of a Fix to the Map tab', async () => {
    const a = mount();
    await act(async () => fireEvent.click(a.getByRole('button', { name: 'Show on map' })));
    expect(a.getByTestId('map-screen')).toBeTruthy();
    expect(a.getByRole('tab', { name: 'Map' }).getAttribute('aria-selected')).toBe('true');
  });
});

// Req 22.2 as amended 2026-11-27 (Mira): a header by route, the page's first row.
describe('the header by route (Req 22.2)', () => {
  const header = (utils: ReturnType<typeof mount>) => utils.queryByTestId('app-header');

  it('is Mira’s row of the mark and the pill on every tab; each tab says its own title once', () => {
    const utils = mount();
    expect(header(utils)?.dataset.variant).toBe('brand');
    for (const [tab, title] of [
      ['Sightings', /^(Sightings of this smoke|No smoke yet)$/],
      ['Map', /^Map$/],
      ['Emergency', /^Emergency$/],
    ] as const) {
      utils.tab(tab);
      expect(header(utils)?.dataset.variant).toBe('brand');
      expect(header(utils)?.querySelector('h1')).toBeNull();
      expect(utils.getAllByRole('heading', { name: title, level: 1 })).toHaveLength(1);
    }
    utils.tab('Smoke');
    expect(header(utils)?.dataset.variant).toBe('brand');
  });

  it('the pill "Fire? Emergency" opens the Emergency tab', () => {
    const utils = mount();
    utils.tap('Fire? Emergency');
    expect(utils.getByRole('tab', { name: 'Emergency' }).getAttribute('aria-selected')).toBe(
      'true',
    );
  });

  it('is the page’s first row, above the Simulation banner, never a layer', () => {
    const utils = mount({ mode: 'simulation' });
    const shell = utils.getByTestId('app-shell');
    expect(shell.firstElementChild).toBe(header(utils));
    expect(['', 'static']).toContain((header(utils) as HTMLElement).style.position);
  });

  it('is none on the Sight screen, whose first control is Back', () => {
    // The fake's sighting source is the flow layout; the docked bar's Back is
    // sight-first-screen.test.tsx's.
    const utils = mount();
    utils.tap('Sight the smoke');
    expect(utils.getByTestId('sight-screen')).toBeTruthy();
    expect(header(utils)).toBeNull();
    const main = utils.getByTestId('app-main');
    expect(main.querySelector('button')?.getAttribute('aria-label')).toBe('Back');
  });

  it('is none on the privacy page, which has its title once', () => {
    const utils = mount();
    fireEvent.click(utils.getByTestId('data-tile'));
    fireEvent.click(
      utils.getAllByRole('button', { name: 'What leaves this phone' })[0] as HTMLElement,
    );
    expect(header(utils)).toBeNull();
    expect(
      utils.getAllByRole('heading', { name: 'What leaves this phone', level: 1 }),
    ).toHaveLength(1);
  });
});

/** Lets the history controller's deferred step run (Req 22.20). */
const settle = (): Promise<void> => act(async () => void (await Promise.resolve()));

describe('the phone\u2019s own Back (Req 22.20)', () => {
  const history = (a: ReturnType<typeof mount>) => a.fake.page.history;
  const userBack = (a: ReturnType<typeof mount>) => act(() => history(a).userBack());
  const openShare = (a: ReturnType<typeof mount>) => {
    a.tab('Sightings');
    const row = a.getAllByTestId('sighting-row')[0];
    if (row === undefined) throw new Error('no row');
    fireEvent.click(within(row).getByRole('button', { name: 'Share' }));
  };

  // Amended 2026-12-02 (Req 22.20 (g5)): a tab other than Smoke is a view, so Back from it goes to
  // the Smoke tab; a change between two such tabs leaves the history as it is.
  it('a tab other than Smoke is one entry, and the Smoke tab has none', async () => {
    const a = mount();
    a.tab('Sightings');
    await act(async () => a.tab('Map'));
    a.tab('Emergency');
    await settle();
    expect(history(a).moves).toEqual(['push']);
    expect(history(a).index).toBe(1);
    a.tab('Smoke');
    await settle();
    expect(history(a).moves).toEqual(['push', 'back']);
    expect(history(a).index).toBe(0);
  });

  it('pushes one entry for the Sight screen, and the browser\u2019s Back is its Back', async () => {
    const a = mount();
    a.tap('Sight the smoke');
    await settle();
    expect(history(a).moves).toEqual(['push']);
    userBack(a);
    expect(a.getByTestId('smoke-screen')).toBeTruthy();
    expect(a.tabs()).not.toBeNull();
    expect(history(a).moves).toEqual(['push', 'back']);
    expect(history(a).index).toBe(0);
  });

  it('pops the entry when the view is closed with its own control, so one more Back leaves the app', async () => {
    const a = mount();
    a.tap('Sight the smoke');
    await settle();
    a.tap('Back');
    await settle();
    expect(history(a).index).toBe(0);
    expect(history(a).moves).toEqual(['push', 'back']);
    userBack(a);
    expect(a.getByTestId('smoke-screen')).toBeTruthy();
    expect(history(a).moves).toEqual(['push', 'back', 'back']);
  });

  it('the Share sheet: Back is Close, and the privacy page from it has its own entry', async () => {
    const a = mount();
    openShare(a);
    await settle();
    // The tab's entry became the sheet's (Req 22.20 (g5): 2026-12-02).
    expect(history(a).index).toBe(1);
    a.tap('What leaves this phone');
    await settle();
    expect(a.getByTestId('privacy-page')).toBeTruthy();
    expect(history(a).index).toBe(2);
    userBack(a);
    expect(a.getByTestId('share-sheet')).toBeTruthy();
    await settle();
    expect(history(a).index).toBe(1);
    userBack(a);
    expect(a.getByTestId('sightings-screen')).toBeTruthy();
    await settle();
    // The Sightings tab is a view again, with an entry of its own: one more Back is the Smoke tab.
    expect(history(a).index).toBe(1);
    userBack(a);
    expect(a.getByTestId('smoke-screen')).toBeTruthy();
    await settle();
    expect(history(a).index).toBe(0);
  });

  it('the privacy page from the Smoke tab: one entry, and Back returns to the tab', async () => {
    const a = mount();
    fireEvent.click(a.getByTestId('data-tile'));
    a.tap('What leaves this phone');
    await settle();
    expect(history(a).index).toBe(1);
    userBack(a);
    expect(a.getByTestId('smoke-screen')).toBeTruthy();
    expect(a.tabs()).not.toBeNull();
  });

  it('Close on the Share sheet returns to the tab, whose own entry stays (Req 22.20 (g5), 2026-12-02)', async () => {
    const a = mount();
    openShare(a);
    await settle();
    expect(history(a).index).toBe(1);
    a.tap('Close');
    await settle();
    expect(a.getByTestId('sightings-screen')).toBeTruthy();
    expect(history(a).index).toBe(1);
    a.tab('Smoke');
    await settle();
    expect(history(a).index).toBe(0);
  });

  it('a code in the address opens the Inbox sheet, cleans the address, and Back closes the sheet', async () => {
    const { code } = canonicalOf(5, INCIDENT_ID, {}, 'received');
    const a = mount({ href: `https://app.example.test/#${code}` });
    await settle();
    expect(a.getByTestId('inbox-sheet')).toBeTruthy();
    expect(history(a).calls.map((c) => c.url)).toEqual(['https://app.example.test/']);
    expect(history(a).index).toBe(1);
    userBack(a);
    expect(a.getByTestId('smoke-screen')).toBeTruthy();
    expect(a.fake.page.location.href).toBe('https://app.example.test/');
  });

  it('a Back with no view open leaves the screen as it is', async () => {
    const a = mount();
    await settle();
    userBack(a);
    expect(a.getByTestId('smoke-screen')).toBeTruthy();
  });

  it('the QR view: Back is its Back to the Share sheet, then Close', async () => {
    const a = mount();
    openShare(a);
    await settle();
    await act(async () => {
      fireEvent.click(a.getByRole('button', { name: 'Show QR code (someone beside you)' }));
      await Promise.resolve();
    });
    expect(a.getByTestId('qr-view')).toBeTruthy();
    await settle();
    expect(history(a).index).toBe(2);
    userBack(a);
    expect(a.getByTestId('share-sheet')).toBeTruthy();
    await settle();
    expect(history(a).index).toBe(1);
    // On screen: open the QR again and use its own Back; the entry goes with it.
    await act(async () => {
      fireEvent.click(a.getByRole('button', { name: 'Show QR code (someone beside you)' }));
      await Promise.resolve();
    });
    await settle();
    expect(history(a).index).toBe(2);
    fireEvent.click(within(a.getByTestId('qr-view')).getByRole('button', { name: 'Back' }));
    await settle();
    expect(history(a).index).toBe(1);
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
    const m = mount();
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
