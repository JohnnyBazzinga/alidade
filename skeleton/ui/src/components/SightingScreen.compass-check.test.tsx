// The compass check before Start, and what "steady" means (Req 13.22, 13.23; 2026-12-02, after the
// field test of 2026-12-01 in which a compass 46° off read "± 2.1°" and "STEADY HAND").
// Structure only: a simulated DOM does no layout (Req 13.19).

import { fireEvent, render, within } from '@testing-library/react';
import { describe, expect, it, vi } from 'vitest';
import { fakeObserver } from '../test-support/fake-observe';
import { PARAMETERS, sessionInState } from '../test-support/session-fixtures';
import type { Session } from '../math/session/session';
import { SightingScreen, type SightingScreenProps } from './SightingScreen';
import { applyTheme } from './theme/apply-theme';
import { instrument, mira } from './theme/themes';

const CARD_TEXT =
  'Check the compass first: wave the phone in a figure of eight, away from cars and metal. If you can, compare it with a landmark whose direction you know (Other ways to set north).';

function screen(session: Session, over: Partial<SightingScreenProps> = {}) {
  const onAction = vi.fn();
  const element = (s: Session, o: Partial<SightingScreenProps>) => (
    <SightingScreen
      session={s}
      parameters={PARAMETERS}
      onRequestPermission={vi.fn()}
      onAction={onAction}
      sourceSize={{ widthSourcePx: 720, heightSourcePx: 1280 }}
      fit="cover"
      calibration={null}
      tapSigmaPx={Number.NaN}
      observe={fakeObserver({ widthPx: 390, heightPx: 664 }).observe}
      renderImage={() => <div data-testid="image" />}
      layout="docked"
      idleImage={<div />}
      {...o}
    />
  );
  applyTheme(document.documentElement, mira);
  const utils = render(element(session, over));
  return {
    ...utils,
    ...within(utils.container),
    onAction,
    again: (s: Session, o: Partial<SightingScreenProps>) =>
      utils.rerender(element(s, { ...over, ...o })),
  };
}

/** The live session with its north word set: the display's input is the readout's `northReference`. */
function withNorth(session: Session, northReference: 'true' | 'magnetic'): Session {
  const readout = session.readout;
  if (readout === null || !readout.azimuth.ok) throw new Error('the fixture has no azimuth');
  return {
    ...session,
    readout: {
      ...readout,
      azimuth: { ok: true, value: { ...readout.azimuth.value, northReference } },
    },
  };
}

const permission = () => sessionInState('permission', 'bearing').session;

describe('the compass check card before Start (Req 13.22)', () => {
  it('shows the card, with Done and Other ways to set north, before Start', () => {
    const onDone = vi.fn();
    const s = screen(permission(), { compassCheck: { done: false, onDone } });
    const card = s.getByTestId('compass-check');
    expect(card.textContent).toContain(CARD_TEXT);
    const buttons = within(card).getAllByRole('button');
    expect(buttons.map((b) => b.textContent)).toEqual(['Done', 'Other ways to set north']);
    // The card takes the place of the idle image; Start stays in the bar.
    expect(s.container.querySelector('[data-part="idle-image"]')).toBeNull();
    expect(s.container.querySelector('[data-control="start"]')).not.toBeNull();
  });

  it('Done calls onDone once and nothing else; the card is gone when done is true', () => {
    const onDone = vi.fn();
    const s = screen(permission(), { compassCheck: { done: false, onDone } });
    fireEvent.click(s.getByRole('button', { name: 'Done' }));
    expect(onDone).toHaveBeenCalledTimes(1);
    expect(s.onAction).not.toHaveBeenCalled();
    s.again(permission(), { compassCheck: { done: true, onDone } });
    expect(s.queryByTestId('compass-check')).toBeNull();
    expect(s.container.querySelector('[data-part="idle-image"]')).not.toBeNull();
  });

  it('is not shown without a compassCheck (the Simulator, Nonius)', () => {
    const s = screen(permission());
    expect(s.queryByTestId('compass-check')).toBeNull();
    expect(s.container.querySelector('[data-part="idle-image"]')).not.toBeNull();
  });

  it('is not shown once the camera is on, with done false', () => {
    const s = screen(sessionInState('live', 'bearing').session, {
      compassCheck: { done: false, onDone: vi.fn() },
    });
    expect(s.queryByTestId('compass-check')).toBeNull();
  });

  it('is not shown for an altitude session', () => {
    const s = screen(sessionInState('permission', 'altitude').session, {
      compassCheck: { done: false, onDone: vi.fn() },
    });
    expect(s.queryByTestId('compass-check')).toBeNull();
  });

  it('Other ways to set north calls onDone and opens that view when the camera is live', () => {
    const onDone = vi.fn();
    const s = screen(permission(), { compassCheck: { done: false, onDone } });
    fireEvent.click(s.getByRole('button', { name: 'Other ways to set north' }));
    expect(onDone).toHaveBeenCalledTimes(1);
    expect(s.container.querySelector('[data-view="other-ways"]')).toBeNull();
    s.again(sessionInState('live', 'bearing').session, { compassCheck: { done: true, onDone } });
    expect(s.container.querySelector('[data-view="other-ways"]')).not.toBeNull();
  });
});

describe('what the steady line says about the compass (Req 13.23)', () => {
  const line = (s: ReturnType<typeof screen>) =>
    s.container.querySelector('[data-part="steadiness"]')?.textContent ?? '';

  it('says "compass not checked" until Done and "compass checked" after it', () => {
    const live = sessionInState('live', 'bearing').session;
    const s = screen(live, { compassCheck: { done: false, onDone: vi.fn() } });
    expect(line(s)).toContain('hand · compass not checked · shake');
    s.again(live, { compassCheck: { done: true, onDone: vi.fn() } });
    expect(line(s)).toContain('hand · compass checked · shake');
    expect(line(s)).not.toContain('not checked');
  });

  it('says nothing about the compass without a compassCheck', () => {
    const s = screen(sessionInState('live', 'bearing').session);
    expect(line(s)).not.toContain('compass');
  });

  it('says it for a bearing only, not for an altitude', () => {
    const s = screen(sessionInState('live', 'altitude').session, {
      compassCheck: { done: false, onDone: vi.fn() },
    });
    expect(line(s)).not.toContain('compass');
  });

  it('says "declination applied" once the north changes from magnetic to true, and not before', () => {
    const live = sessionInState('live', 'bearing').session;
    const magnetic = withNorth(live, 'magnetic');
    const trueNorth = withNorth(live, 'true');
    const s = screen(magnetic, { compassCheck: { done: true, onDone: vi.fn() } });
    expect(line(s)).toContain('Magnetic north');
    expect(line(s)).not.toContain('declination applied');
    s.again(trueNorth, { compassCheck: { done: true, onDone: vi.fn() } });
    expect(line(s)).toContain('True north · declination applied');
    // Still said while the north stays true; it is gone when the north is magnetic again.
    s.again(trueNorth, { compassCheck: { done: true, onDone: vi.fn() } });
    expect(line(s)).toContain('declination applied');
    s.again(magnetic, { compassCheck: { done: true, onDone: vi.fn() } });
    expect(line(s)).not.toContain('declination applied');
  });

  it('does not say it for a screen that opened with a true north (no jump was seen)', () => {
    const trueNorth = withNorth(sessionInState('live', 'bearing').session, 'true');
    const s = screen(trueNorth, { compassCheck: { done: true, onDone: vi.fn() } });
    expect(line(s)).toContain('True north');
    expect(line(s)).not.toContain('declination applied');
    applyTheme(document.documentElement, instrument);
  });
});
