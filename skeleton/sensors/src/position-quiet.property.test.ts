import fc from 'fast-check';
import { describe, it } from 'vitest';
import { createBrowserSensorSource } from './browser/browser-sensor-source';
import { POSITION_QUIET_MS } from './defaults';
import { propertyRuns } from './test-support/fast-check-setup';
import { FakeBrowserEnvironment } from './test-support/fake-browser';
import { checkProperty, ErrorTracker } from './test-support/property-report';
import { expectOk } from './test-support/result-helpers';

const STEP_MS = 1000;

describe('Position quiet-time properties', () => {
  // P-7.11 — validates Req 7.11. Generator: 1 to 200 steps of 1000 ms; at each step the watch
  // either delivers a reading or stays silent (any pattern, including a silence for the whole
  // run); the browser answers each ask after a latency of 0 to 5 steps. Excluded: asks that are
  // refused or never answered (example tests of their own). The age of the newest delivered fix
  // (of the start, before the first) never exceeds the quiet time plus the latency plus one step.
  it('P-7.11: a watch that stays on never holds a fix older than the quiet time plus the latency', () => {
    const tracker = new ErrorTracker();
    checkProperty(
      'P-7.11',
      fc.property(
        fc.array(fc.boolean(), { minLength: 1, maxLength: 200 }),
        fc.integer({ min: 0, max: 5 }),
        (readings, latencySteps) => {
          const env = new FakeBrowserEnvironment();
          const source = expectOk(
            createBrowserSensorSource(env, env.clock, {
              listeningTimeoutMs: 3000,
              positionTimeoutMs: 30_000,
              positionConfidenceScale: 1,
            }),
          );
          let newestUtcMs = env.nowUtcMs;
          source.onPosition((fix) => {
            if (fix.ok) newestUtcMs = fix.value.timeUtcMs;
          });
          void source.startPosition();
          const boundMs = POSITION_QUIET_MS + latencySteps * STEP_MS + STEP_MS;
          let worstMs = 0;
          for (const reading of readings) {
            env.advance(STEP_MS);
            if (reading) env.deliverPosition(30, -40, 12);
            env.answerAsks(30, -40, 12, latencySteps * STEP_MS);
            worstMs = Math.max(worstMs, env.nowUtcMs - newestUtcMs);
          }
          tracker.record('oldest fix age', worstMs, String(boundMs));
          return worstMs <= boundMs;
        },
      ),
      tracker,
      { numRuns: propertyRuns() },
    );
  });
});
