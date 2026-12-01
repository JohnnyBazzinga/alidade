// The current action in a host element of the caller's page (Req 13.20, added 2026-12-01). The
// first control of the bar (Start, Freeze, Capture, Start again) goes into the caller's element,
// so that an app with a pinned row of its own keeps the action in view; the other controls stay in
// the bar. jsdom does no layout: the tests check where each control is and what it does.

import { fireEvent, render, within } from '@testing-library/react';
import { afterEach, describe, expect, it, vi } from 'vitest';
import { fakeObserver } from '../test-support/fake-observe';
import { PARAMETERS, sessionInState } from '../test-support/session-fixtures';
import type { Session } from '../math/session/session';
import { SightingScreen, type SightingScreenProps } from './SightingScreen';
import { applyTheme } from './theme/apply-theme';
import { instrument, mira } from './theme/themes';

function renderScreen(session: Session, over: Partial<SightingScreenProps> = {}) {
  const onAction = vi.fn();
  const onRequestPermission = vi.fn();
  const host = document.createElement('div');
  document.body.appendChild(host);
  const utils = render(
    <SightingScreen
      session={session}
      parameters={PARAMETERS}
      onRequestPermission={onRequestPermission}
      onAction={onAction}
      sourceSize={{ widthSourcePx: 720, heightSourcePx: 1280 }}
      fit="cover"
      calibration={null}
      tapSigmaPx={Number.NaN}
      observe={fakeObserver({ widthPx: 390, heightPx: 664 }).observe}
      renderImage={() => <div data-testid="image" />}
      actionHost={host}
      {...over}
    />,
  );
  return {
    ...utils,
    ...within(utils.container),
    host,
    hosted: within(host),
    onAction,
    onRequestPermission,
  };
}

const KINDS = ['bearing', 'altitude'] as const;

describe('the action host (Req 13.20)', () => {
  it.each(KINDS)('puts Start in the host and nowhere else, before the camera (%s)', (kind) => {
    const r = renderScreen(sessionInState('permission', kind).session);
    const start = r.hosted.getByRole('button', { name: 'Start' });
    expect(start.dataset.primary).toBe('true');
    expect(r.container.querySelector('[data-control="start"]')).toBeNull();
    fireEvent.click(start);
    expect(r.onRequestPermission).toHaveBeenCalledTimes(1);
  });

  it.each(KINDS)('puts Freeze in the host while live, and freezes from there (%s)', (kind) => {
    const r = renderScreen(sessionInState('live', kind).session);
    expect(r.container.querySelector('[data-control="freeze"]')).toBeNull();
    fireEvent.click(r.hosted.getByRole('button', { name: 'Freeze' }));
    expect(r.onAction).toHaveBeenCalledWith({ kind: 'freeze' });
  });

  it('puts Capture in the host when frozen and leaves "Back to live" in the bar', () => {
    const r = renderScreen(sessionInState('frozen', 'altitude').session);
    fireEvent.click(r.hosted.getByRole('button', { name: 'Capture' }));
    expect(r.onAction).toHaveBeenCalledWith({ kind: 'capture' });
    expect(r.container.querySelector('[data-control="capture"]')).toBeNull();
    expect(r.hosted.queryByRole('button', { name: 'Back to live' })).toBeNull();
    const bar = r.getByTestId('control-bar');
    fireEvent.click(within(bar).getByRole('button', { name: 'Back to live' }));
    expect(r.onAction).toHaveBeenCalledWith({ kind: 'unfreeze' });
  });

  it('hosts nothing in the state captured: "Take another" stays in the bar', () => {
    const r = renderScreen(sessionInState('captured', 'altitude').session);
    expect(r.host.querySelector('button')).toBeNull();
    expect(
      within(r.getByTestId('control-bar')).getByRole('button', { name: 'Take another' }),
    ).toBeTruthy();
  });

  it('hosts "Start again" when the Session failed', () => {
    const r = renderScreen(sessionInState('failed', 'altitude').session);
    expect(r.hosted.getByRole('button', { name: 'Start again' })).toBeTruthy();
    expect(r.container.querySelector('[data-control="restart"]')).toBeNull();
  });

  it('renders the action nowhere while the host is null, and in place when there is none', () => {
    const live = sessionInState('live', 'altitude').session;
    const waiting = renderScreen(live, { actionHost: null });
    expect(waiting.container.querySelector('[data-control="freeze"]')).toBeNull();
    expect(waiting.host.querySelector('button')).toBeNull();
    waiting.unmount();
    const plain = renderScreen(live, { actionHost: undefined });
    expect(plain.container.querySelector('[data-control="freeze"]')).not.toBeNull();
    expect(plain.host.querySelector('button')).toBeNull();
  });

  it('takes the rest of the row beside the caller\u2019s Back (flex 1 1 0)', () => {
    const r = renderScreen(sessionInState('live', 'altitude').session);
    const freeze = r.hosted.getByRole('button', { name: 'Freeze' });
    expect(freeze.style.flex).toBe('1 1 0px');
  });
});

describe('the action host in Mira, where the bar is drawn as pills (Req 13.20)', () => {
  afterEach(() => applyTheme(document.documentElement, instrument));

  it('hosts the pill, in the bar\u2019s own look, and keeps "Back to live" in the bar', () => {
    applyTheme(document.documentElement, mira);
    const r = renderScreen(sessionInState('frozen', 'altitude').session);
    expect(r.container.querySelector('[data-variant="dial"]')).not.toBeNull();
    const capture = r.hosted.getByRole('button', { name: 'Capture' });
    expect(capture.dataset.primary).toBe('true');
    expect(capture.style.minHeight).toBe('62px');
    expect(r.container.querySelector('[data-control="capture"]')).toBeNull();
    fireEvent.click(capture);
    expect(r.onAction).toHaveBeenCalledWith({ kind: 'capture' });
    expect(
      within(r.getByTestId('control-bar')).getByRole('button', { name: 'Back to live' }),
    ).toBeTruthy();
  });

  it('leaves no empty bar when the action is the only control', () => {
    applyTheme(document.documentElement, mira);
    const r = renderScreen(sessionInState('live', 'altitude').session);
    expect(r.queryByTestId('control-bar')).toBeNull();
    expect(r.hosted.getByRole('button', { name: 'Freeze' })).toBeTruthy();
  });
});
