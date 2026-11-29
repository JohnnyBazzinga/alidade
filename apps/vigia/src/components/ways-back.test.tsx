// One rule for the ways back (Req 22.21; design D26.13; task 27.9): a page that replaces the screen
// goes back by the round Back, first at its top left; a sheet closes by the outline Close in its
// foot row; a decision is not a way back; the device Sight screen keeps Back in its bar (the one
// exception). One table opens each page and each sheet and checks the role and name, the style and
// the place.

import { fireEvent, render, within } from '@testing-library/react';
import { applyTheme, instrument, mira } from '@alidade/ui';
import { afterEach, beforeEach, describe, expect, it } from 'vitest';
import { postsIncident } from '../test-support/geometry-fixtures';
import { mountDeviceSight } from '../test-support/device-sight';
import { mountSimulation } from '../test-support/simulation-driver';
import { renderScreen, storedWith } from '../test-support/render-screen';
import { InboxSheet } from './InboxSheet';
import { LOOK } from './look';
import { PrivacyPage } from './PrivacyPage';
import { ShareSheet } from './ShareSheet';

/** What a case hands to the checks: the view's root and its way back (or out). */
interface Opened {
  readonly root: HTMLElement;
  readonly control: HTMLElement;
}

const QR = 'Show QR code (someone beside you)';
const ADDRESS = 'https://app.example.test/';

async function qrView(): Promise<Opened> {
  const incident = postsIncident(['west', 'east']);
  const entry = incident.entries[0];
  if (entry === undefined) throw new Error('no entry');
  const s = renderScreen(
    <ShareSheet sightingId={entry.sighting.sightingId} onClose={() => {}} onPrivacy={() => {}} />,
    { href: ADDRESS, storedItems: storedWith([incident]) },
  );
  await s.settle(() => fireEvent.click(s.getByRole('button', { name: QR })));
  const root = s.getByTestId('qr-view');
  return { root, control: within(root).getByRole('button', { name: 'Back' }) };
}

function privacyPage(): Opened {
  const s = render(<PrivacyPage onBack={() => {}} />);
  const root = s.getByTestId('privacy-page');
  return { root, control: within(root).getByRole('button', { name: 'Back' }) };
}

async function refusedCapture(): Promise<Opened> {
  const s = mountDeviceSight({ extra: { randomAvailable: false } });
  await s.captureOnCrosshair();
  const root = s.getByTestId('sight-refused');
  return { root, control: within(root).getByRole('button', { name: 'Back' }) };
}

async function otherWays(): Promise<Opened> {
  const s = mountDeviceSight();
  await s.toLive();
  await s.settle(() => fireEvent.click(s.getByRole('button', { name: 'Other ways to set north' })));
  const root = s.getByTestId('sighting-screen');
  expect(root.dataset.view).toBe('other-ways');
  return { root, control: within(root).getByRole('button', { name: 'Back' }) };
}

async function simulatorSight(): Promise<Opened> {
  const m = mountSimulation();
  await m.openSight();
  const root = m.getByTestId('sight-screen');
  return { root, control: within(root).getByRole('button', { name: 'Back' }) };
}

function shareSheet(): Opened {
  const incident = postsIncident(['west', 'east']);
  const entry = incident.entries[0];
  if (entry === undefined) throw new Error('no entry');
  const s = renderScreen(
    <ShareSheet sightingId={entry.sighting.sightingId} onClose={() => {}} onPrivacy={() => {}} />,
    { href: ADDRESS, storedItems: storedWith([incident]) },
  );
  const root = s.getByTestId('share-sheet');
  return { root, control: within(root).getByRole('button', { name: 'Close' }) };
}

function inboxSheet(): Opened {
  const s = renderScreen(<InboxSheet onClose={() => {}} />, {
    storedItems: storedWith([postsIncident(['west', 'east'])]),
  });
  const root = s.getByTestId('inbox-sheet');
  return { root, control: within(root).getByRole('button', { name: 'Close' }) };
}

/** The text that lies before `control` in `root`, in document order. */
function textBefore(root: HTMLElement, control: HTMLElement): string {
  const range = document.createRange();
  range.setStart(root, 0);
  range.setEndBefore(control);
  return range.toString();
}

/** Round: a circle of 44 by 44 with the chevron-left alone (an icon, no words). */
function expectRound(control: HTMLElement) {
  expect(control.getAttribute('aria-label')).toBe('Back');
  expect(control.style.borderRadius).toBe('50%');
  expect(control.style.width).toBe(`${LOOK.roundButton.width}px`);
  expect(control.style.height).toBe(`${LOOK.roundButton.height}px`);
  expect(control.style.border).toBe(LOOK.roundButton.border);
  expect(control.textContent).toBe('');
  expect(control.querySelector('svg')?.getAttribute('data-icon')).toBe('chevron-left');
}

/** Outline: LOOK.button's edge on no fill, not round, not the dark pill. */
function expectOutline(control: HTMLElement) {
  expect(control.style.border).toBe(LOOK.button.border);
  expect(control.style.background).toBe('transparent');
  expect(control.style.borderRadius).not.toBe('50%');
  expect(control.textContent).toBe('Close');
}

const PAGES: ReadonlyArray<readonly [string, () => Opened | Promise<Opened>]> = [
  ['the QR view', qrView],
  ['"What leaves this phone"', privacyPage],
  ['the refused first capture', refusedCapture],
  ['"Other ways to set north"', otherWays],
  ["the Simulator's Sight screen", simulatorSight],
];

const SHEETS: ReadonlyArray<readonly [string, () => Opened]> = [
  ['the Share sheet', shareSheet],
  ['the Inbox', inboxSheet],
];

describe('a page goes back by the round Back, first (Req 22.21 (a))', () => {
  it.each(PAGES)('%s', async (_name, open) => {
    const { root, control } = await open();
    expect(control.tagName).toBe('BUTTON');
    expectRound(control);
    // The first thing of the page: the first control, and no words before it.
    expect(root.querySelector('button')).toBe(control);
    expect(textBefore(root, control)).toBe('');
  });
});

describe('a sheet closes by the outline Close in its foot row (Req 22.21 (b))', () => {
  it.each(SHEETS)('%s', (_name, open) => {
    const { root, control } = open();
    expect(control.tagName).toBe('BUTTON');
    expectOutline(control);
    // The foot row is the sheet's last child and Close is the last control of that row.
    const foot = root.lastElementChild as HTMLElement;
    expect(foot.lastElementChild).toBe(control);
  });

  it('the Share sheet keeps "What leaves this phone" beside Close', () => {
    const { root, control } = shareSheet();
    const foot = root.lastElementChild as HTMLElement;
    const leaves = within(foot).getByRole('button', { name: 'What leaves this phone' });
    expect(leaves.nextElementSibling).toBe(control);
  });
});

describe('what stays as it is (Req 22.21 (c), (d), 22.19 (b))', () => {
  // The app wears Mira (Req 22.3): the bar's Back is a round control in that theme.
  beforeEach(() => applyTheme(document.documentElement, mira));
  afterEach(() => {
    applyTheme(document.documentElement, instrument);
    document.documentElement.removeAttribute('style');
  });

  it('a decision is not a way back: Discard is a worded outline control, not round', async () => {
    const s = mountDeviceSight({
      stored: storedWith([postsIncident(['west', 'east'])]),
    });
    await s.captureOnCrosshair();
    const question = s.getByTestId('sight-question');
    const discard = within(question).getByRole('button', { name: /Discard this sighting/ });
    expect(discard.style.borderRadius).not.toBe('50%');
    expect(discard.style.border).toBe(LOOK.button.border);
    expect(within(question).queryByRole('button', { name: 'Back' })).toBeNull();
  });

  it("the device Sight screen's round Back stays in the bar, before Start", async () => {
    const s = mountDeviceSight();
    await s.settle();
    const bar = s.getByTestId('control-bar');
    const back = within(bar).getByRole('button', { name: 'Back' });
    expect(back.getAttribute('aria-label')).toBe('Back');
    expect(back.querySelector('svg')?.getAttribute('data-icon')).toBe('chevron-left');
    expect(back.nextElementSibling?.textContent).toBe('Start');
  });
});
