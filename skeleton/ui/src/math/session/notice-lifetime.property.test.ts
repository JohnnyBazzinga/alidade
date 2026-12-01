import { addOrientationSample } from '@alidade/sensors';
import fc from 'fast-check';
import { describe, expect, it } from 'vitest';
import { deepSame } from '../../test-support/deep-same';
import { cappedRuns } from '../../test-support/fast-check-setup';
import { checkProperty, ErrorTracker } from '../../test-support/property-report';
import { continueRun, runSession, sessionRunCase } from '../../test-support/session-run';

/** The capped count of the Session-sequence properties (as step.property.test.ts). */
const SEQUENCE_RUNS = 5_000;

// P-8.17 (Req 8.7 as amended 2026-12-01, 8.17). Domain: `sessionRunCase` (0 to 200 intents of
// every kind, valid and invalid, in every state), then one more Orientation sample (absolute
// frame, Screen angle 0) delivered 400 ms after the Session's time. Runs where Sensors' history
// refuses that sample are excluded by `fc.pre`; the refusal is covered by an example test in
// notice-lifetime.test.ts.
describe('P-8.17 a sample the history accepts clears the Notice it was born from, and no other', () => {
  it('leaves no sample-born Notice, and leaves every other Notice as it was', () => {
    const tracker = new ErrorTracker();
    let withSampleNotice = 0;
    let withOtherNotice = 0;
    checkProperty(
      'P-8.17',
      fc.property(sessionRunCase(), (c) => {
        const record = runSession(c);
        const before = record.sessions[record.sessions.length - 1] ?? record.initial;
        const clockMs = before.nowUtcMs ?? 0;
        const next = continueRun(
          c,
          before,
          clockMs,
          [{ kind: 'samples', n: 1, frame: 'absolute', screen: 'zero' }],
          [400],
        );
        const event = next.events[next.events.length - 1];
        fc.pre(event !== undefined && event.kind === 'sample' && event.result.ok);
        if (event === undefined || event.kind !== 'sample' || !event.result.ok) return false;
        fc.pre(event.result.value.timeUtcMs <= event.timeUtcMs);
        fc.pre(addOrientationSample(before.history, event.result.value).ok);
        const after = next.session;

        const bornFromSample = before.notice?.origin === 'orientation_sample';
        if (bornFromSample) withSampleNotice += 1;
        else if (before.notice !== null) withOtherNotice += 1;
        const cleared = after.notice?.origin !== 'orientation_sample';
        const kept = bornFromSample || deepSame(after.notice, before.notice);
        tracker.record('sample-born Notices left (must be 0)', cleared ? 0 : 1, '0');
        tracker.record('other Notices changed (must be 0)', kept ? 0 : 1, '0');
        return cleared && kept;
      }),
      tracker,
      { numRuns: cappedRuns(SEQUENCE_RUNS) },
    );
    console.log(
      `[coverage] P-8.17: ${withSampleNotice} runs began with a sample-born Notice, ${withOtherNotice} with another`,
    );
    expect(withSampleNotice).toBeGreaterThan(0);
    expect(withOtherNotice).toBeGreaterThan(0);
  });
});
