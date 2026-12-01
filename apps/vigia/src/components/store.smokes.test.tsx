// What the store does about the smokes themselves (Req 4.14 to 4.21, 10.13, added 2026-12-01): an
// empty smoke is not kept, a capture never joins a smoke of the other kind, "Delete everything"
// clears the Inbox, a read of a code replaces an earlier failure, a code older than the retention
// is refused, and an expiry while the app is open leaves a notice.

import { describe, expect, it } from 'vitest';
import { STATE_KEY } from '../adapters/storage';
import { emptyState, type Incident, type VigiaState } from '../math/incident/incident-state';
import { serialiseState } from '../math/incident/storage-format';
import { createFakeEnvironment, START_UTC_MS } from '../test-support/fake-environment';
import {
  bearingOf,
  canonicalOf,
  INCIDENT_ID,
  SIMULATION_INCIDENT_ID,
} from '../test-support/incident-fixtures';
import { createVigiaStore } from './store';

function storeOf(options: Parameters<typeof createFakeEnvironment>[0] = {}) {
  const fake = createFakeEnvironment(options);
  const store = createVigiaStore(fake.environment);
  store.start();
  return { ...fake, store };
}

describe('an empty smoke is not kept (Req 4.14)', () => {
  it('an empty smoke that an earlier version stored is deleted at load, and nothing is open', () => {
    const empty: Incident = {
      incidentId: INCIDENT_ID,
      createdUtcMs: START_UTC_MS - 60_000,
      creation: 'created',
      formerIds: [],
      entries: [],
      conflicts: [],
    };
    const state: VigiaState = { incidents: [empty], openIncidentId: INCIDENT_ID };
    const { store, storage } = storeOf({
      storedItems: { [STATE_KEY]: serialiseState(state, START_UTC_MS) },
    });
    expect(store.getSnapshot().state).toEqual(emptyState());
    expect(store.getSnapshot().open).toBeNull();
    expect(storage.items.get(STATE_KEY)).not.toContain(INCIDENT_ID);
  });
});

const DEG = Math.PI / 180;
const OTHER_INCIDENT = 'M7PQ3MWXA2';
const receivedCode = (n: number, incidentId = OTHER_INCIDENT) =>
  canonicalOf(
    n,
    incidentId,
    { azimuthRad: 45.5 * DEG, azimuthSigmaRad: 2 * DEG, timeUtcMs: START_UTC_MS - 60_000 },
    'received',
  ).code;

describe('"Delete everything" clears the Inbox too (Req 4.19)', () => {
  it('the cards waiting, and with them the badge and the guide, go with the smokes', () => {
    const { store } = storeOf();
    store.capture(bearingOf(1, { id: 'b', timeUtcMs: START_UTC_MS - 1000 }), 'new');
    store.paste(receivedCode(5));
    expect(store.getSnapshot().inbox).toHaveLength(1);
    store.dispatch({ kind: 'deleteAll' });
    expect(store.getSnapshot().inbox).toEqual([]);
    expect(store.getSnapshot().state).toEqual(emptyState());
  });
});

describe('a read of a code replaces the status of the read before it (Req 4.19)', () => {
  it('a delivery that could not be read does not stay once a code is read', () => {
    const { store, transport } = storeOf();
    transport.receive('ZZZZZZZZ');
    expect(store.getSnapshot().receiveFailure).toMatchObject({ reason: 'code_damaged' });
    const read = store.paste(receivedCode(5));
    expect(read.ok).toBe(true);
    expect(store.getSnapshot().receiveFailure).toBeNull();
  });

  it('a new failed read replaces it too: one status, the latest', () => {
    const { store, transport } = storeOf();
    transport.receive('ZZZZZZZZ');
    const failed = store.paste('');
    expect(failed.ok).toBe(false);
    expect(store.getSnapshot().receiveFailure).toBeNull();
  });
});

describe('a code older than the retention is refused by the store (Req 4.20)', () => {
  const retentionMs = createFakeEnvironment().environment.parameters.incidentRetentionMs;
  const oldCode = (incidentId: string) =>
    canonicalOf(
      5,
      incidentId,
      {
        azimuthRad: 45.5 * DEG,
        azimuthSigmaRad: 2 * DEG,
        timeUtcMs: START_UTC_MS - retentionMs - 1,
      },
      'received',
    ).code;

  it('addFromInbox, as a new smoke, refuses it with sighting_too_old and adds nothing', () => {
    const { store } = storeOf();
    const code = oldCode(OTHER_INCIDENT);
    expect(store.paste(code).ok).toBe(true);
    expect(store.addFromInbox(code, true)).toMatchObject({ ok: false, reason: 'sighting_too_old' });
    expect(store.getSnapshot().state.incidents).toEqual([]);
  });

  it('joinFromInbox refuses it too, and the smoke that is open is as it was', () => {
    const { store } = storeOf();
    store.capture(bearingOf(1, { id: 'b', timeUtcMs: START_UTC_MS - 1000 }), 'new');
    const code = oldCode(OTHER_INCIDENT);
    store.paste(code);
    expect(store.joinFromInbox(code)).toMatchObject({ ok: false, reason: 'sighting_too_old' });
    expect(store.getSnapshot().open?.incident.entries).toHaveLength(1);
  });
});

describe('a capture never joins a smoke of the other kind (Req 4.17)', () => {
  it('"same" on a real smoke from the Simulator is refused with incident_not_joinable', () => {
    const real: Incident = {
      incidentId: INCIDENT_ID,
      createdUtcMs: START_UTC_MS - 60_000,
      creation: 'created',
      formerIds: [],
      entries: [
        {
          ...canonicalOf(1, INCIDENT_ID, { timeUtcMs: START_UTC_MS - 30_000 }),
          hidden: false,
          shared: [],
        },
      ],
      conflicts: [],
    };
    const { store } = storeOf({
      mode: 'simulation',
      storedItems: {
        [STATE_KEY]: serialiseState(
          { incidents: [real], openIncidentId: INCIDENT_ID },
          START_UTC_MS,
        ),
      },
    });
    expect(store.getSnapshot().open?.incident.incidentId).toBe(INCIDENT_ID);
    const refused = store.capture(
      bearingOf(2, { id: 'b2', timeUtcMs: START_UTC_MS - 1000 }),
      'same',
    );
    expect(refused).toMatchObject({ ok: false, reason: 'incident_not_joinable' });
    expect(store.getSnapshot().open?.incident.entries).toHaveLength(1);
  });

  it('"same" on a simulated smoke from a phone is refused too', () => {
    const { store } = storeOf({ mode: 'device' });
    // A simulated code reaches the phone and is opened as a smoke of its own (the Inbox does that).
    const code = canonicalOf(
      5,
      SIMULATION_INCIDENT_ID,
      { azimuthRad: 45.5 * DEG, azimuthSigmaRad: 2 * DEG, timeUtcMs: START_UTC_MS - 60_000 },
      'received',
    ).code;
    expect(store.paste(code).ok).toBe(true);
    expect(store.addFromInbox(code, true).ok).toBe(true);
    expect(store.getSnapshot().open?.incident.incidentId).toBe(SIMULATION_INCIDENT_ID);
    const refused = store.capture(
      bearingOf(2, { id: 'b2', timeUtcMs: START_UTC_MS - 1000 }),
      'same',
    );
    expect(refused).toMatchObject({ ok: false, reason: 'incident_not_joinable' });
  });

  it('"same" on a smoke of its own kind is as before', () => {
    const { store } = storeOf();
    store.capture(bearingOf(1, { id: 'b', timeUtcMs: START_UTC_MS - 2000 }), 'new');
    expect(
      store.capture(bearingOf(2, { id: 'b2', timeUtcMs: START_UTC_MS - 1000 }), 'same').ok,
    ).toBe(true);
  });
});

describe('the text code of a simulated sighting is not shareable on a phone (Req 10.13)', () => {
  it('markShared refuses the channel text for a simulated smoke, as it does link, qr and system_share', () => {
    const { store } = storeOf({ mode: 'device' });
    const code = canonicalOf(
      5,
      SIMULATION_INCIDENT_ID,
      { azimuthRad: 45.5 * DEG, azimuthSigmaRad: 2 * DEG, timeUtcMs: START_UTC_MS - 60_000 },
      'received',
    );
    store.paste(code.code);
    store.addFromInbox(code.code, true);
    for (const channel of ['link', 'qr', 'system_share', 'text'] as const) {
      expect(store.markShared(code.sighting.sightingId, channel), channel).toMatchObject({
        ok: false,
        reason: 'simulation_not_shareable',
      });
    }
  });
});
