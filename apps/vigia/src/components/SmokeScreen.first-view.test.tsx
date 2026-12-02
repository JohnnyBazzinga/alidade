// The Smoke screen's first view and its two disclosures (Req 6.12, 4.5, 5.4, 6.2 to 6.4, 7.2, 16.1,
// 17.1; design D23.4, D23.5, D26.3; task 23.6). jsdom does no layout, so the tests read what is
// inside and outside each disclosure: in Mira a tile that opens a panel kept in the page, hidden
// while closed (`data-disclosure` names it), as a closed `details` keeps its contents. "First view"
// is the text of the screen outside every disclosure and button, and its words are counted against
// the bound of Req 6.12.

import { BODY_FONT_STACK, DISPLAY_FONT_STACK, NUMERIC_FONT_STACK } from '@alidade/ui';
import { fireEvent } from '@testing-library/react';
import { describe, expect, it } from 'vitest';
import {
  checkStatement,
  disagreementStatement,
  incidentStatement,
} from '../math/assessment/statements';
import { geometrySentence } from '../math/fix/geometry-class';
import type { Incident } from '../math/incident/incident-state';
import {
  COMPASS_ONE_LINE_TEXT,
  FIX_ASSUMPTION_TEXT,
  NOT_CALLING_LINE_TEXT,
  NOT_CALLING_TEXT,
} from '../math/texts';
import {
  entryOfBearing,
  incidentOfEntries,
  pointingAt,
  postsIncident,
  TARGET,
} from '../test-support/geometry-fixtures';
import {
  bearingOf,
  canonicalOf,
  offsetFromOrigin,
  sightingIdOf,
} from '../test-support/incident-fixtures';
import { allReceived, renderScreen, storedWith } from '../test-support/render-screen';
import { SmokeScreen, type SmokeScreenProps } from './SmokeScreen';

const DEG = Math.PI / 180;
/** A second device smoke (not the Simulator's: its id starts with Z). */
const OTHER_INCIDENT_ID = 'C222222222';

function show(incidents: readonly Incident[], props: Partial<SmokeScreenProps> = {}) {
  const calls: string[] = [];
  const screen = renderScreen(
    <SmokeScreen
      onSight={() => void calls.push('sight')}
      onInbox={() => void calls.push('inbox')}
      onPrivacy={() => void calls.push('privacy')}
      onShowMap={() => void calls.push('map')}
      onSend={(id) => void calls.push(`send:${id}`)}
      {...props}
    />,
    { storedItems: storedWith(incidents) },
  );
  const root = screen.getByTestId('smoke-screen');
  /** The text of the screen outside every disclosure and every button. */
  const firstView = (): string => {
    const clone = root.cloneNode(true) as HTMLElement;
    for (const el of clone.querySelectorAll('details, button, [hidden]')) el.remove();
    return clone.textContent ?? '';
  };
  const words = (): number => firstView().trim().split(/\s+/).filter(Boolean).length;
  const disclosures = () =>
    [...root.querySelectorAll<HTMLElement>('details, [data-disclosure]')].map((d) =>
      d instanceof HTMLDetailsElement
        ? {
            summary: d.querySelector('summary')?.textContent ?? '',
            open: d.open,
            text: d.textContent ?? '',
          }
        : { summary: d.dataset.disclosure ?? '', open: !d.hidden, text: d.textContent ?? '' },
    );
  /** Opens the panel named `summary` with its tile (Mira). */
  const openPanel = (tileName: RegExp) =>
    fireEvent.click(screen.getByRole('button', { name: tileName }));
  return { ...screen, calls, firstView, words, disclosures, root, openPanel };
}

function disagreeing(): Incident {
  const posts = [offsetFromOrigin(-800, 0), offsetFromOrigin(800, 0), offsetFromOrigin(4000, 3500)];
  return incidentOfEntries(
    posts.map((observer, i) =>
      entryOfBearing(
        i + 1,
        pointingAt(sightingIdOf(i + 1), observer, TARGET, i === 1 ? 15 * DEG : 0, {
          azimuthSigmaRad: 2 * DEG,
        }),
      ),
    ),
  );
}

/** Two observers 600 m apart, 3 000 m from the smoke: the lines cross at about 11°, `poor`. */
function narrow(): Incident {
  return incidentOfEntries(
    [offsetFromOrigin(-300, 0), offsetFromOrigin(300, 0)].map((observer, i) =>
      entryOfBearing(i + 1, pointingAt(sightingIdOf(i + 1), observer, TARGET)),
    ),
  );
}

describe('the first view with a Fix (Req 6.12)', () => {
  it('holds the position with its 95 % radius, how many sightings, the warning, the compass sentence and "Show on map"', () => {
    const s = show([postsIncident(['west', 'east'])]);
    const view = s.firstView();
    expect(view.trim().startsWith(NOT_CALLING_LINE_TEXT)).toBe(true);
    expect(view).not.toContain(NOT_CALLING_TEXT);
    expect(view).toMatch(/Probably here: .*° N, .*° W, within about .* \(95 %\)\./);
    expect(view).toContain('Based on 2 sightings');
    expect(view).toContain(checkStatement('two'));
    expect(view).toContain(COMPASS_ONE_LINE_TEXT);
    // In this order, after the statement's one line (Req 22.16 (c) as amended).
    const at = (t: string) => view.indexOf(t);
    expect(at('Probably here')).toBeLessThan(at('Based on 2'));
    expect(at('Based on 2')).toBeLessThan(at(checkStatement('two')));
    expect(at(checkStatement('two'))).toBeLessThan(at(COMPASS_ONE_LINE_TEXT));
    fireEvent.click(s.getByRole('button', { name: 'Show on map' }));
    expect(s.calls).toEqual(['map']);
  });

  it('puts everything else under ONE disclosure, "Details and limits", closed', () => {
    const s = show([postsIncident(['west', 'east'])]);
    const [details, data] = s.disclosures();
    expect(details?.summary).toBe('Details and limits');
    expect(details?.open).toBe(false);
    expect(data?.open).toBe(false);
    for (const t of [
      'The 95 % area is an ellipse with semi-axes',
      'newest',
      FIX_ASSUMPTION_TEXT,
      incidentStatement(),
      'Where to sight from next',
    ]) {
      expect(details?.text, t).toContain(t);
      expect(s.firstView(), t).not.toContain(t);
    }
    expect(details?.text).toContain('Phone compasses are off by several degrees');
  });

  it('shows no position outside a sentence that holds its radius', () => {
    const s = show([postsIncident(['west', 'east'])]);
    const view = s.firstView();
    const positions = view.match(/\d+(\.\d+)?° [NS]/g) ?? [];
    expect(positions.length).toBeGreaterThan(0);
    expect(view).toMatch(/° N, [^%]*° W, within about [^%]* \(95 %\)/);
    // Nothing else prints a position outside the disclosure.
    expect(view.match(/\d+(\.\d+)?° [NS]/g)).toHaveLength(1);
  });

  it('never hides a disagreement: it is the first thing after the header, outside the disclosure', () => {
    const s = show([disagreeing()]);
    const view = s.firstView();
    const disagreement = disagreementStatement('three_disagree', 'three') ?? 'x';
    expect(view).toContain(disagreement);
    expect(view.indexOf(disagreement)).toBeLessThan(view.indexOf('Best fit of sightings'));
    expect(view).not.toContain('Probably here');
    expect(s.getByTestId('disagreement')).toBeTruthy();
    expect(s.disclosures()[0]?.text).not.toBe('');
  });

  it('never hides poor geometry: the warning and the sentence that says what to do are in the first view', () => {
    const s = show([narrow()]);
    const view = s.firstView();
    expect(view).toContain('The sightings cross at a narrow angle');
    expect(view).toContain(geometrySentence('poor'));
  });

  it('keeps the geometry sentence of a good class under the disclosure only', () => {
    const s = show([postsIncident(['west', 'east', 'side'])]);
    expect(s.firstView()).not.toContain(geometrySentence('good'));
  });

  it('with three used shows the sentence for three, not the longer one for four', () => {
    const s = show([postsIncident(['west', 'east', 'side'])]);
    expect(s.firstView()).toContain(checkStatement('three'));
    expect(s.firstView()).not.toContain(checkStatement('four_or_more'));
  });
});

// Req 6.15 to 6.18 (added 2026-12-02, after the field test): a rough position says so first, the
// caption counts places, and repeats from one spot are called what they are.
describe('a rough position, places and repeats (Req 6.15 to 6.18)', () => {
  const DEG_ = Math.PI / 180;
  /** An entry at `eastM`, `northM` that points at the smoke, `errorDeg` degrees off. */
  const sightedFrom = (n: number, eastM: number, northM: number, errorDeg = 0, hidden = false) =>
    entryOfBearing(
      n,
      pointingAt(sightingIdOf(n), offsetFromOrigin(eastM, northM), TARGET, errorDeg * DEG_),
      hidden,
    );
  const tidy = (el: HTMLElement) => (el.textContent ?? '').replace(/\s+/g, ' ');

  it('poor geometry: "Rough position: poor geometry" comes before the coordinates, and the caption says rough position', () => {
    const s = show([narrow()]);
    const rough = s.getByTestId('rough-position');
    expect(rough.textContent).toBe('Rough position: poor geometry');
    const headline = s.getByTestId('fix-headline');
    expect(rough.compareDocumentPosition(headline) & Node.DOCUMENT_POSITION_FOLLOWING).toBeTruthy();
    expect(tidy(s.getByTestId('smoke-state'))).toMatch(/· rough position$/);
    // The warning and the sentence stay.
    expect(s.firstView()).toContain('The sightings cross at a narrow angle');
    expect(s.firstView()).toContain(geometrySentence('poor'));
  });

  it('good geometry: no such line, and the caption says smoke located', () => {
    const s = show([postsIncident(['west', 'east'])]);
    expect(s.queryByTestId('rough-position')).toBeNull();
    expect(tidy(s.getByTestId('smoke-state'))).toMatch(/· smoke located$/);
  });

  it('the caption counts places: two sightings from two places', () => {
    const s = show([postsIncident(['west', 'east'])]);
    expect(tidy(s.getByTestId('smoke-state'))).toBe('2 sightings from 2 places · smoke located');
  });

  it('the caption says how many were used of how many were stored: one hidden', () => {
    const s = show([
      incidentOfEntries([
        sightedFrom(1, -800, 0),
        sightedFrom(2, 800, 0),
        sightedFrom(3, 0, 0, 0, true),
      ]),
    ]);
    expect(tidy(s.getByTestId('smoke-state'))).toBe(
      '2 of 3 sightings used, from 2 places · smoke located',
    );
  });

  it('repeats from one spot: three sightings at two places, and the line that they share one compass error', () => {
    const s = show([
      incidentOfEntries([sightedFrom(1, -800, 0), sightedFrom(2, 800, 0), sightedFrom(3, 803, 4)]),
    ]);
    expect(tidy(s.getByTestId('smoke-state'))).toBe('3 sightings from 2 places · smoke located');
    expect(s.getByTestId('repeats-note').textContent).toBe(
      'Several sightings from one place share one compass error: the area may be larger than shown.',
    );
    // Under the 95 % sentence: after the headline, in the first view.
    expect(s.firstView()).toContain('share one compass error');
  });

  it('no repeats: no such line', () => {
    const s = show([postsIncident(['west', 'east', 'side'])]);
    expect(s.queryByTestId('repeats-note')).toBeNull();
  });

  it('two sightings from one place that differ by 44°: the warning, and Hide is the action', () => {
    const s = show([
      incidentOfEntries([
        sightedFrom(1, -800, 0),
        sightedFrom(2, 800, 0),
        sightedFrom(3, 803, 4, 44),
      ]),
    ]);
    expect(s.getByTestId('repeat-disagreement').textContent).toBe(
      'Two sightings from the same place differ by 44°: a compass changed between them. Hide the one you doubt.',
    );
  });

  it('repeats that agree: no warning', () => {
    const s = show([
      incidentOfEntries([
        sightedFrom(1, -800, 0),
        sightedFrom(2, 800, 0),
        sightedFrom(3, 803, 4, 1),
      ]),
    ]);
    expect(s.queryByTestId('repeat-disagreement')).toBeNull();
  });
});

describe('the words of the first view (Req 6.12)', () => {
  it.each([
    ['a plain Fix', () => postsIncident(['west', 'east'])],
    ['three that disagree', disagreeing],
    ['poor geometry', narrow],
  ])('are at most 150 for %s', (_name, incident) => {
    const s = show([incident()]);
    expect(s.words()).toBeLessThanOrEqual(150);
    expect(s.words()).toBeGreaterThan(20);
  });

  it('are at most 150 in the worst case: the longest sentence of each kind, together', () => {
    const count = (t: string) => t.trim().split(/\s+/).length;
    const worst = [
      NOT_CALLING_LINE_TEXT,
      'Sighting saved: 45.5° ± 2.0° (true)',
      disagreementStatement('diverging', 'four_or_more') ?? '',
      'Best fit of sightings that do not agree: 31.2345° N, 39.8765° W, within about 18.5 km (95 %), but the 95 % area may not contain the smoke.',
      'Based on 12 sightings.',
      'The sightings cross at a narrow angle (under 20 degrees).',
      geometrySentence('poor'),
      '12 sightings did not agree with the others and were set aside.',
      'The smoke would be 120 km away, beyond what a phone sighting can place.',
      COMPASS_ONE_LINE_TEXT,
    ].join(' ');
    expect(count(worst)).toBeLessThanOrEqual(150);
  });
});

describe('with one used sighting and no Fix (Req 6.12)', () => {
  it('shows a direction and not a place, the advice and the compass sentence; the rest is under the disclosures', () => {
    const s = show([postsIncident(['west'])]);
    const view = s.firstView();
    expect(view).toContain(checkStatement('one'));
    expect(view).toContain('a third');
    expect(view).toContain(COMPASS_ONE_LINE_TEXT);
    expect(view).not.toContain(incidentStatement());
    expect(s.disclosures().map((d) => d.summary)).toEqual([
      'Details and limits',
      "This phone's data and mode: This phone",
    ]);
  });
});

describe('"This phone\u2019s data and mode" (Req 4.5, 17.1, 6.12)', () => {
  it('is one closed disclosure whose summary names the mode and that holds Delete, the privacy page and the mode control', () => {
    const s = show([postsIncident(['west', 'east'])], {
      modeControl: <div data-testid="mode-control">mode</div>,
    });
    const data = s.getByTestId('data-and-mode');
    expect(data.hidden).toBe(true);
    expect(data.dataset.disclosure).toBe("This phone's data and mode: This phone");
    // Its tile says the mode, and opens it.
    const tile = s.getByTestId('data-tile');
    expect(tile.textContent).toBe('Data and modeThis phone');
    expect(tile.getAttribute('aria-expanded')).toBe('false');
    fireEvent.click(tile);
    expect(s.getByTestId('data-and-mode').hidden).toBe(false);
    fireEvent.click(tile);
    expect(data.textContent).toContain('Delete everything on this phone');
    expect(data.textContent).toContain('What leaves this phone');
    expect(data.querySelector('[data-testid="mode-control"]')).not.toBeNull();
    const outside = s.firstView();
    expect(outside).not.toContain('Delete everything on this phone');
  });

  it('still asks once before it deletes, and the privacy page is still reachable', () => {
    const s = show([postsIncident(['west', 'east'])]);
    s.openPanel(/^Data and mode/);
    fireEvent.click(s.getByRole('button', { name: 'Delete everything on this phone' }));
    expect(s.getByTestId('delete-all-dialog')).toBeTruthy();
    expect(s.store.getSnapshot().state.incidents).toHaveLength(1);
    fireEvent.click(s.getByRole('button', { name: 'What leaves this phone' }));
    expect(s.calls).toEqual(['privacy']);
  });
});

describe('the line after a capture or a join (Req 4.11, 4.12)', () => {
  it('shows the statement\u2019s line first and then the status line (Req 22.16 (c))', () => {
    const s = show([postsIncident(['west', 'east'])], { statusLine: 'Joined: 2 sightings' });
    const view = s.firstView();
    expect(view.indexOf(NOT_CALLING_LINE_TEXT)).toBe(0);
    expect(view.indexOf('Joined: 2 sightings')).toBeGreaterThan(NOT_CALLING_LINE_TEXT.length - 1);
    expect(view).not.toContain(NOT_CALLING_TEXT);
  });

  it('with a saved sighting: "Send this sighting" is the primary action and "Sight the smoke" is secondary', () => {
    const incident = postsIncident(['west', 'east']);
    const id = incident.entries[0]?.sighting.sightingId ?? '';
    const s = show([incident], { saved: { sightingId: id } });
    // Mira draws the line of Req 4.11 as "Sighting saved", the numeral and "± 2.1° · true"; the
    // sentence is the name of its line.
    expect(s.getByTestId('status-line').getAttribute('aria-label')).toMatch(
      /Sighting saved: .*° ± .*° \(true\)/,
    );
    expect(s.firstView()).toMatch(/Sighting saved\d+\.\d°± \d+\.\d° · true/);
    const send = s.getByRole('button', { name: 'Send this sighting' });
    expect(send.dataset.primary).toBe('true');
    expect(s.getByRole('button', { name: 'Sight the smoke' }).dataset.primary).not.toBe('true');
    fireEvent.click(send);
    expect(s.calls).toEqual([`send:${id}`]);
  });
});

// D24 as Mira draws it (D26.3): the one-sighting statement is the screen's title, in the display
// font at 24; a warning is in the body font; the position is numeric.
describe('the stacks of the first view (design D24, D26.3)', () => {
  it('sets the one-sighting statement as the title, in the display font at 24', () => {
    const s = show([postsIncident(['west'])]);
    const el = s.getByTestId('check-statement');
    expect(el.tagName).toBe('H1');
    expect(el.style.fontFamily).toBe(DISPLAY_FONT_STACK);
    expect(el.style.fontSize).toBe('24px');
  });

  it('sets "None of these sightings is used" in the body stack, extra bold', () => {
    const hidden = postsIncident(['west', 'east'], () => ({ hidden: true }));
    const s = show([hidden]);
    const el = s.getByText(/None of these sightings is used/);
    expect(el.style.fontFamily).toBe(BODY_FONT_STACK);
    expect(el.style.fontWeight).toBe('800');
  });

  it('keeps the position in the numeric stack', () => {
    const s = show([postsIncident(['west', 'east'])]);
    expect(s.getByTestId('fix-headline').style.fontFamily).toBe(NUMERIC_FONT_STACK);
  });
});

// Req 22.18 (2026-11-28, after the lead's walk and two reviews): with one used sighting and no
// position, the screen's next step is two cards, whatever brought the user here.
describe('the next step after one sighting (Req 22.18)', () => {
  it('shows "Ask someone at another viewpoint" in the yellow and "Sight again from another safe viewpoint" beside it, before the advice, with no fixed row', () => {
    const incident = postsIncident(['west']);
    const id = incident.entries[0]?.sighting.sightingId ?? '';
    const s = show([incident], { saved: { sightingId: id } });
    const next = s.getByTestId('next-step');
    const [ask, again] = [...next.querySelectorAll<HTMLButtonElement>('button')];
    expect(ask?.getAttribute('aria-label')).toBe('Ask someone at another viewpoint');
    expect(ask?.textContent).toContain('Send this sighting');
    expect(ask?.dataset.primary).toBe('true');
    expect(ask?.style.background).toBe('var(--alidade-primary)');
    expect(again?.getAttribute('aria-label')).toBe('Sight again from another safe viewpoint');
    expect(again?.textContent).toContain('Walk or drive sideways first');
    expect(again?.dataset.primary).toBeUndefined();
    expect(
      next.compareDocumentPosition(s.getByTestId('advice')) & Node.DOCUMENT_POSITION_FOLLOWING,
    ).toBeTruthy();
    expect(s.queryByTestId('primary-action')).toBeNull();
    // The outline "Sight the smoke" is gone: the second card is the way to the camera.
    expect(s.queryByRole('button', { name: 'Sight the smoke' })).toBeNull();
    // Both actions are kept: the first sends, the second sights.
    fireEvent.click(ask as HTMLButtonElement);
    fireEvent.click(again as HTMLButtonElement);
    expect(s.calls).toEqual([`send:${id}`, 'sight']);
    // The old words are gone.
    expect(s.queryByRole('button', { name: 'Move and sight again' })).toBeNull();
  });

  // Req 22.18 as amended 2026-12-01: "Move and sight again" is for the person who sighted it.
  const receivedOnly = (incident: Incident): Incident => ({
    ...incident,
    entries: incident.entries.map((e) => ({
      ...e,
      sighting: { ...e.sighting, origin: 'received' as const, receivedUtcMs: 1 },
    })),
  });

  it('asks the receiver to "Sight it from here" when every sighting was received and none was taken on this phone', () => {
    const s = show([receivedOnly(postsIncident(['west']))]);
    const [first] = [...s.getByTestId('next-step').querySelectorAll<HTMLButtonElement>('button')];
    expect(first?.getAttribute('aria-label')).toBe('Sight it from here');
    expect(first?.dataset.primary).toBe('true');
    expect(first?.textContent).toContain('You are at another place: that is what it needs');
    expect(s.queryByRole('button', { name: 'Sight again from another safe viewpoint' })).toBeNull();
    expect(s.queryByRole('button', { name: 'Ask someone at another viewpoint' })).toBeNull();
    expect(s.getByTestId('smoke-screen').textContent).not.toContain('Walk or drive sideways first');
    fireEvent.click(first as HTMLButtonElement);
    expect(s.calls).toEqual(['sight']);
  });

  // Req 4.22 (added 2026-12-02, after the field test): when this phone's position is known (it took
  // a sighting of another smoke) the line is the measured distances, not "another place".
  describe('"Sight it from here" with this phone\u2019s position known (Req 4.22)', () => {
    /** A smoke of this phone's own, 103 m east and 64.5 m north of the origin: where this phone stood. */
    const ownSmoke = (): Incident => {
      const { sighting, code } = canonicalOf(
        7,
        OTHER_INCIDENT_ID,
        bearingOf(7, { observer: offsetFromOrigin(103, 64.5) }),
      );
      return {
        ...incidentOfEntries([]),
        incidentId: OTHER_INCIDENT_ID,
        entries: [{ sighting, code, hidden: false, shared: [] }],
      };
    };
    /** The other person's sighting: at the origin, 176.9° (the field case of 2026-12-01). */
    const theirs = (): Incident =>
      allReceived(
        incidentOfEntries([
          entryOfBearing(
            1,
            bearingOf(1, { observer: offsetFromOrigin(0, 0), azimuthRad: 176.9 * DEG }),
          ),
        ]),
      );

    it('says how far, and how far to the side of their line, and to move farther when under 200 m', () => {
      const s = show([theirs(), ownSmoke()]);
      const [first] = [...s.getByTestId('next-step').querySelectorAll<HTMLButtonElement>('button')];
      expect(first?.getAttribute('aria-label')).toBe('Sight it from here');
      expect(first?.textContent).toContain(
        'You are 120 m from where they stood, 110 m to the side of their line. Move farther to the side: about a third of the smoke\u2019s distance or more.',
      );
      expect(first?.textContent).not.toContain('another place');
    });

    it('with no position known keeps the fixed line', () => {
      const s = show([theirs()]);
      const [first] = [...s.getByTestId('next-step').querySelectorAll<HTMLButtonElement>('button')];
      expect(first?.textContent).toContain('You are at another place: that is what it needs');
    });
  });

  // Req 22.24 (added 2026-12-01, the judges' list part 4, item 2): a phone with no sighting of its
  // own is offered neither the schematic nor the send, which would return the sighting to its maker.
  it('shows neither "Where to sight from next" nor "Send this sighting" when every sighting was received; "Sight it from here" is the one step', () => {
    const s = show([receivedOnly(postsIncident(['west']))]);
    expect(s.queryByTestId('advice')).toBeNull();
    expect(s.getByTestId('smoke-screen').textContent).not.toContain('Where to sight from next');
    expect(s.queryByRole('button', { name: 'Send this sighting' })).toBeNull();
    const cards = [...s.getByTestId('next-step').querySelectorAll<HTMLButtonElement>('button')];
    expect(cards.map((c) => c.getAttribute('aria-label'))).toEqual(['Sight it from here']);
  });

  it('keeps the schematic when a sighting was taken on this phone, beside a received one', () => {
    const mixed = postsIncident(['west', 'east']);
    const hiddenSecond: Incident = {
      ...mixed,
      entries: mixed.entries.map((e, i) =>
        i === 0
          ? e
          : {
              ...e,
              hidden: true,
              sighting: { ...e.sighting, origin: 'received' as const, receivedUtcMs: 1 },
            },
      ),
    };
    const s = show([hiddenSecond]);
    expect(s.getByTestId('advice').textContent).toContain('Where to sight from next');
    expect(s.getByRole('button', { name: 'Ask someone at another viewpoint' })).toBeTruthy();
  });

  it('keeps the sighter\u2019s cards when one sighting was taken on this phone, even beside a received one', () => {
    const mixed = postsIncident(['west', 'east']);
    const incident: Incident = {
      ...mixed,
      entries: mixed.entries.map((e, i) =>
        i === 0
          ? e
          : { ...e, sighting: { ...e.sighting, origin: 'received' as const, receivedUtcMs: 1 } },
      ),
      // One sighting is set aside, so that one is used and there is no position: the card shows.
    };
    const hiddenSecond: Incident = {
      ...incident,
      entries: incident.entries.map((e, i) => (i === 1 ? { ...e, hidden: true } : e)),
    };
    const s = show([hiddenSecond]);
    expect(s.getByRole('button', { name: 'Sight again from another safe viewpoint' })).toBeTruthy();
    expect(s.queryByRole('button', { name: 'Sight it from here' })).toBeNull();
  });

  it('keeps the two steps when the user comes back later, naming the sighting and its age', () => {
    const s = show([postsIncident(['west'])]);
    expect(s.getByTestId('next-step')).toBeTruthy();
    expect(s.queryByText('Sighting saved')).toBeNull();
    expect(s.getByTestId('sighting-age').textContent).toMatch(/^Sighting 1 · /);
  });

  it('puts the line after a Send under the cards, so both stay in view', () => {
    const s = show([postsIncident(['west'])], { statusLine: 'Sent it? Ask them.' });
    const next = s.getByTestId('next-step');
    expect(next.querySelector('[data-testid="status-line"]')?.textContent).toBe(
      'Sent it? Ask them.',
    );
  });

  it('is not shown once there is a position: Show on map is the primary action, Sight the smoke a secondary one (2026-11-28)', () => {
    const s = show([postsIncident(['west', 'east'])]);
    expect(s.queryByTestId('next-step')).toBeNull();
    const map = s.getByRole('button', { name: 'Show on map' });
    expect(map.dataset.primary).toBe('true');
    expect(s.getAllByRole('button', { name: 'Show on map' })).toHaveLength(1);
    expect(s.getByRole('button', { name: 'Sight the smoke' }).dataset.primary).toBeUndefined();
    fireEvent.click(map);
    expect(s.calls).toContain('map');
  });
});

// Req 22.23 (2026-12-01, the judges' list part 3): A opened B's sighting and has the position; B has
// one sighting and none. The way to send A's own sighting back is a card under the result.
describe('"Send your sighting back" (Req 22.23)', () => {
  const asReceived = (incident: Incident, indexes: readonly number[]): Incident => ({
    ...incident,
    entries: incident.entries.map((e, i) =>
      indexes.includes(i)
        ? { ...e, sighting: { ...e.sighting, origin: 'received' as const, receivedUtcMs: 1 } }
        : e,
    ),
  });
  const ownId = (incident: Incident): string => incident.entries[0]?.sighting.sightingId ?? '';

  it('shows the card on a position with a received sighting and an own one not shared, and opens the sheet for the own one', () => {
    const incident = asReceived(postsIncident(['west', 'east']), [1]);
    const s = show([incident]);
    const card = s.getByRole('button', { name: 'Send your sighting back' });
    expect(card.textContent).toContain('So that they see the position too');
    expect(card.dataset.primary).toBeUndefined();
    // Under the result card, in the next step, and "Show on map" keeps the primary action.
    expect(
      s.getByTestId('fix-headline').compareDocumentPosition(card) &
        Node.DOCUMENT_POSITION_FOLLOWING,
    ).toBeTruthy();
    expect(s.getByRole('button', { name: 'Show on map' }).dataset.primary).toBe('true');
    fireEvent.click(card);
    expect(s.calls).toEqual([`send:${ownId(incident)}`]);
  });

  it('is gone once the own sighting has a share record', () => {
    const incident = asReceived(postsIncident(['west', 'east']), [1]);
    const shared: Incident = {
      ...incident,
      entries: incident.entries.map((e, i) =>
        i === 0 ? { ...e, shared: [{ channel: 'link' as const, atUtcMs: 5 }] } : e,
      ),
    };
    expect(show([shared]).queryByRole('button', { name: 'Send your sighting back' })).toBeNull();
  });

  it.each([
    ['nothing was received', () => postsIncident(['west', 'east'])],
    ['every sighting was received', () => asReceived(postsIncident(['west', 'east']), [0, 1])],
    ['there is no position', () => asReceived(postsIncident(['west']), [])],
  ])('is not shown when %s', (_name, incident) => {
    const s = show([incident()]);
    expect(s.queryByRole('button', { name: 'Send your sighting back' })).toBeNull();
  });

  it('does not offer a sighting that is set aside', () => {
    const incident = asReceived(postsIncident(['west', 'east', 'side']), [1]);
    const aside: Incident = {
      ...incident,
      entries: incident.entries.map((e, i) => (i === 2 ? { ...e, hidden: true } : e)),
    };
    const s = show([aside]);
    fireEvent.click(s.getByRole('button', { name: 'Send your sighting back' }));
    expect(s.calls).toEqual([`send:${ownId(aside)}`]);
  });
});
