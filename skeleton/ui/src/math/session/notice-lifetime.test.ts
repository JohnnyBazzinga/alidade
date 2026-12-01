// What Req 8.4, 8.5 and 8.7 do together. Task 34.1 (2026-11-21) recorded the first behaviour: a
// failed Orientation sample in `live` became a Notice that good samples never cleared (Open
// question 14). Decided 2026-12-01 (Req 8.7 as amended, 8.17; task 38.2): a Notice born from an
// Orientation sample is cleared by the next sample the history accepts, and no other Notice is.

import { describe, expect, it } from 'vitest';
import { liveSession, PARAMETERS, run } from '../../test-support/session-fixtures';
import type { SessionEvent } from './session-events';

/** A good sample after the live Session's last one, as the sensor would deliver it. */
function goodSampleAfter(
  built: ReturnType<typeof liveSession>['built'],
  timeUtcMs: number,
): SessionEvent {
  const last = built.samples[built.samples.length - 1];
  if (last === undefined) throw new Error('the fixture has samples');
  return { kind: 'sample', timeUtcMs, result: { ok: true, value: { ...last, timeUtcMs } } };
}

describe('a failure Notice and the samples that follow it (Req 8.7, 8.17, Open question 14)', () => {
  it('a failed sample sets a Notice marked as born from a sample; ticks do not clear it', () => {
    const { session, endUtcMs } = liveSession('bearing');
    expect(session.state).toBe('live');
    expect(session.notice).toBeNull();

    const failed = run(session, [
      { kind: 'sample', timeUtcMs: endUtcMs, result: { ok: false, reason: 'sensor_unavailable' } },
    ]);
    expect(failed.session.notice?.reason).toBe('sensor_unavailable');
    expect(failed.session.notice?.origin).toBe('orientation_sample');

    const later = Array.from({ length: 20 }, (_, i) => ({
      kind: 'tick' as const,
      timeUtcMs: endUtcMs + (i + 1) * PARAMETERS.readoutIntervalMs,
    }));
    const ticked = run(failed.session, later);
    expect(ticked.session.state).toBe('live');
    expect(ticked.session.notice?.reason).toBe('sensor_unavailable');
  });

  it('the next good sample clears it, which is what the two judges saw missing', () => {
    const { session, endUtcMs, built } = liveSession('bearing');
    const failed = run(session, [
      { kind: 'sample', timeUtcMs: endUtcMs, result: { ok: false, reason: 'sensor_unavailable' } },
    ]);
    expect(failed.session.notice).not.toBeNull();
    const recovered = run(failed.session, [goodSampleAfter(built, endUtcMs + 20)]);
    expect(recovered.session.notice).toBeNull();
    expect(recovered.session.state).toBe('live');
  });

  it('a sample the history refuses (a time later than its event) sets the Notice and clears nothing', () => {
    const { session, endUtcMs, built } = liveSession('bearing');
    const last = built.samples[built.samples.length - 1];
    if (last === undefined) throw new Error('the fixture has samples');
    const tooLate = run(session, [
      {
        kind: 'sample',
        timeUtcMs: endUtcMs + 20,
        result: { ok: true, value: { ...last, timeUtcMs: endUtcMs + 5_000 } },
      },
    ]);
    expect(tooLate.session.notice?.reason).toBe('invalid_number');
    expect(tooLate.session.notice?.origin).toBe('orientation_sample');
  });

  it('a Notice of a refused action is not cleared by a good sample', () => {
    const { session, endUtcMs, built } = liveSession('bearing');
    const refused = run(session, [{ kind: 'unfreeze', timeUtcMs: endUtcMs }]);
    expect(refused.session.notice?.reason).toBe('action_not_available');
    expect(refused.session.notice?.origin).toBeUndefined();
    const after = run(refused.session, [goodSampleAfter(built, endUtcMs + 20)]);
    expect(after.session.notice).toStrictEqual(refused.session.notice);
  });

  it('a Notice of a failed Position fix or Declination is not cleared by a good sample', () => {
    const { session, endUtcMs, built } = liveSession('bearing');
    for (const event of [
      {
        kind: 'declination',
        timeUtcMs: endUtcMs,
        result: { ok: false, reason: 'declination_unknown' },
      },
      {
        kind: 'positionFix',
        timeUtcMs: endUtcMs,
        result: { ok: false, reason: 'permission_denied' },
      },
    ] as const satisfies readonly SessionEvent[]) {
      const failed = run(session, [event]);
      expect(failed.session.notice?.reason, event.kind).toBe(event.result.reason);
      const after = run(failed.session, [goodSampleAfter(built, endUtcMs + 20)]);
      expect(after.session.notice, event.kind).toStrictEqual(failed.session.notice);
    }
  });

  it('a late permission refusal, which is a Notice and not a state, is not cleared by a good sample', () => {
    const { session, endUtcMs, built } = liveSession('bearing');
    const refused = run(session, [
      {
        kind: 'permissionResult',
        timeUtcMs: endUtcMs,
        result: { ok: false, reason: 'permission_denied' },
      },
    ]);
    expect(refused.session.state).toBe('live');
    expect(refused.session.notice?.reason).toBe('permission_denied');
    const after = run(refused.session, [goodSampleAfter(built, endUtcMs + 20)]);
    expect(after.session.notice).toStrictEqual(refused.session.notice);
  });

  it('a successful action still clears a sample-born Notice', () => {
    const { session, endUtcMs } = liveSession('bearing');
    const failed = run(session, [
      { kind: 'sample', timeUtcMs: endUtcMs, result: { ok: false, reason: 'sensor_unavailable' } },
    ]);
    const frozen = run(failed.session, [{ kind: 'freeze', timeUtcMs: endUtcMs }]);
    expect(frozen.session.state).toBe('frozen');
    expect(frozen.session.notice).toBeNull();
  });
});
