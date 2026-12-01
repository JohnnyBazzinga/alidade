// Req 4.21 (added 2026-12-01): a smoke that the expiry removes while the app is open leaves one
// line that says so, until the user's next act on the smokes.

import { describe, expect, it } from 'vitest';
import { createFakeEnvironment, START_UTC_MS } from '../test-support/fake-environment';
import { postsIncident } from '../test-support/geometry-fixtures';
import { renderScreen, storedWith } from '../test-support/render-screen';
import { SmokeScreen } from './SmokeScreen';

const LINE = 'A smoke older than 24 hours was removed from this phone.';

function show(ageMs: number) {
  // The smoke's newest sighting is `ageMs` old at the start: it expires within one tick of the limit.
  const incident = postsIncident(['west', 'east'], (_p, i) => ({
    bearing: { timeUtcMs: START_UTC_MS - ageMs - 60_000 * i },
  }));
  const fake = createFakeEnvironment({ storedItems: storedWith([incident]) });
  const s = renderScreen(
    <SmokeScreen onSight={() => undefined} onInbox={() => undefined} onPrivacy={() => undefined} />,
    {},
    fake,
  );
  return { ...s, fake };
}

describe('a smoke that expires while the app is open says so (Req 4.21)', () => {
  const p = createFakeEnvironment().environment.parameters;

  it('is silent while the smoke is there, says it once the tick removed it, and shows the first view', async () => {
    const s = show(p.incidentRetentionMs - p.expiryCheckIntervalMs / 2);
    expect(s.container.textContent).not.toContain(LINE);
    await s.settle(() => s.fake.timer.advance(p.expiryCheckIntervalMs));
    expect(s.store.getSnapshot().state.incidents).toHaveLength(0);
    expect(s.getByTestId('expired-line').textContent).toBe(LINE);
    expect(s.queryByTestId('home-title')).not.toBeNull();
  });

  it('says nothing about a smoke that was already past the limit when the page opened', async () => {
    const s = show(p.incidentRetentionMs + 60_000);
    expect(s.store.getSnapshot().state.incidents).toHaveLength(0);
    expect(s.queryByTestId('expired-line')).toBeNull();
  });

  it('goes at the next act on the smokes: here "Delete everything"', async () => {
    const s = show(p.incidentRetentionMs - p.expiryCheckIntervalMs / 2);
    await s.settle(() => s.fake.timer.advance(p.expiryCheckIntervalMs));
    expect(s.queryByTestId('expired-line')).not.toBeNull();
    await s.settle(() => {
      s.store.dispatch({ kind: 'deleteAll' });
    });
    expect(s.queryByTestId('expired-line')).toBeNull();
  });

  it('is in the snapshot as a count, for the screens', async () => {
    const s = show(p.incidentRetentionMs - p.expiryCheckIntervalMs / 2);
    expect(s.store.getSnapshot().expiredSmokes).toBe(0);
    await s.settle(() => s.fake.timer.advance(p.expiryCheckIntervalMs));
    expect(s.store.getSnapshot().expiredSmokes).toBe(1);
  });
});
