// North is about to expire, and north has expired (Req 11.10, 11.11; added 2026-12-01 after a judge
// read the screens for a minute and then tapped Capture). The prompt comes before the Freeze, in
// both looks of the docked layout; a stale north puts "Set north from the compass" first on either
// frame.

import { fireEvent, render, within } from '@testing-library/react';
import { afterEach, describe, expect, it, vi } from 'vitest';
import { YAW_EXPIRY_WARNING_MS } from '../defaults';
import { fakeObserver } from '../test-support/fake-observe';
import { PARAMETERS, sessionInState } from '../test-support/session-fixtures';
import type { Session } from '../math/session/session';
import { SightingScreen } from './SightingScreen';
import { applyTheme } from './theme/apply-theme';
import { instrument, mira } from './theme/themes';

const MAX_MS = PARAMETERS.yawReferenceMaxAgeMs;

/** A live or frozen bearing Session (Absolute frame) whose north was set `ageMs` ago. */
function withNorthAge(state: 'live' | 'frozen', ageMs: number): Session {
  const { session } = sessionInState(state, 'bearing');
  const now = session.nowUtcMs ?? 0;
  return {
    ...session,
    yawReference: {
      offsetRad: 0.1,
      sigmaRad: 0.01,
      northReference: 'true',
      frame: 'absolute',
      establishedUtcMs: now - ageMs,
    },
    yawReferenceSource: 'compass',
  };
}

function show(session: Session) {
  const onAction = vi.fn();
  const utils = render(
    <SightingScreen
      session={session}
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
    />,
  );
  return { ...utils, ...within(utils.container), onAction };
}

afterEach(() => applyTheme(document.documentElement, instrument));

describe.each([
  ['Instrument', instrument],
  ['Mira', mira],
])('north about to expire (Req 11.10), %s', (_name, theme) => {
  it('says how old north is and asks to set it again, before the Freeze', () => {
    applyTheme(document.documentElement, theme);
    const r = show(withNorthAge('live', 52_000));
    const status = r.getByTestId('yaw-status');
    expect(status.dataset.status).toBe('valid');
    expect(status.textContent).toContain('North was set 52 s ago: set it again');
  });

  it('says nothing while north is young, and not in the state frozen', () => {
    applyTheme(document.documentElement, theme);
    const young = show(withNorthAge('live', MAX_MS - YAW_EXPIRY_WARNING_MS - 2000));
    expect(young.container.textContent).not.toContain('set it again');
    young.unmount();
    const frozen = show(withNorthAge('frozen', 55_000));
    expect(frozen.container.textContent).not.toContain('set it again');
  });

  it('keeps Freeze as the primary action while north is only about to expire', () => {
    applyTheme(document.documentElement, theme);
    const r = show(withNorthAge('live', 55_000));
    const primary = r.container.querySelector('[data-primary="true"]');
    expect(primary?.getAttribute('data-control')).toBe('freeze');
  });
});

describe('north has expired (Req 11.11)', () => {
  it.each([
    ['Instrument', instrument],
    ['Mira', mira],
  ])(
    'makes "Set north from the compass" the primary action on the Absolute frame, %s',
    (_n, theme) => {
      applyTheme(document.documentElement, theme);
      const r = show(withNorthAge('live', MAX_MS + 5000));
      const primary = r.container.querySelector('[data-primary="true"]');
      expect(primary?.getAttribute('data-control')).toBe('north-compass');
      fireEvent.click(primary as Element);
      expect(r.onAction).toHaveBeenCalledWith({ kind: 'establishYaw', from: { kind: 'compass' } });
    },
  );

  it('is not the primary action when north is valid', () => {
    const r = show(withNorthAge('live', 10_000));
    expect(r.container.querySelector('[data-control="north-compass"]')).toBeNull();
  });
});
