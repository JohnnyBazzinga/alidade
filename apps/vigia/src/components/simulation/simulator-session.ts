// What the Simulator keeps for a reload of the tab (Req 17.12, 2026-12-02): the scene, the phone in
// hand, the clock of the simulation, and for each simulated phone its saved state and the codes
// waiting in its Inbox. One record under one key of the session storage (`vigia.simulator`),
// written whole at every change of a phone's state, of its Inbox or of the phone in hand. The
// guide's progress is worked out from the phones and is not kept. A record that cannot be read
// is dropped and the Simulator starts as a first visit; it never throws.

import {
  SIMULATOR_KEY,
  type InboxKeep,
  type SessionKeeper,
  type VigiaStorage,
} from '../../adapters/storage';
import { ok } from '../../result';

/** The version of the record: a record of another version is dropped. */
export const SIMULATOR_RECORD_VERSION = 1;

/** The line under "You hold the phone at" when a kept record was dropped. */
export const SIMULATOR_DROPPED_NOTICE =
  'The saved simulator could not be read, so it starts again.';

interface PhoneRecord {
  state: string | null;
  backup: string | null;
  inbox: string[];
}

interface SimulatorRecord {
  version: typeof SIMULATOR_RECORD_VERSION;
  sceneId: string;
  stationId: string;
  /** The simulation's clock, ms since the epoch UTC. */
  clockUtcMs: number;
  /** For each post (Station id) of `sceneId`. */
  phones: Record<string, PhoneRecord>;
}

/** What a reload restores of the shell: where the reviewer was. */
export interface RestoredSimulator {
  readonly sceneId: string;
  readonly stationId: string;
  readonly clockUtcMs: number;
}

export interface SimulatorSession {
  /** The record that was kept and could be read, or `null`. */
  readonly restored: RestoredSimulator | null;
  /** Set when a kept record was dropped. */
  readonly notice: string | null;
  /**
   * The phones of `sceneId` are being made: with `resume`, the record's phones are kept (a reload);
   * without, they are replaced by empty ones (a new scene).
   */
  openScene(sceneId: string, stationId: string, resume: boolean): void;
  setHand(stationId: string): void;
  setClock(clockUtcMs: number): void;
  /** The saved state of the phone at `stationId`: memory in the page, kept in the record. */
  storageOf(stationId: string): VigiaStorage;
  inboxOf(stationId: string): InboxKeep;
}

function isRecord(value: unknown): value is Record<string, unknown> {
  return typeof value === 'object' && value !== null && !Array.isArray(value);
}

function textOrNull(value: unknown): string | null | undefined {
  if (value === null || typeof value === 'string') return value;
  return undefined;
}

function readPhone(value: unknown): PhoneRecord | null {
  if (!isRecord(value)) return null;
  const state = textOrNull(value['state']);
  const backup = value['backup'] === undefined ? null : textOrNull(value['backup']);
  const inbox = value['inbox'];
  if (state === undefined || backup === undefined) return null;
  if (!Array.isArray(inbox) || !inbox.every((c): c is string => typeof c === 'string')) {
    return null;
  }
  return { state, backup, inbox: [...inbox] };
}

/** The record the text holds, or `null` when it is not exactly what `serialise` writes. */
export function parseSimulatorRecord(text: string): SimulatorRecord | null {
  let parsed: unknown;
  try {
    parsed = JSON.parse(text);
  } catch {
    return null;
  }
  if (!isRecord(parsed) || parsed['version'] !== SIMULATOR_RECORD_VERSION) return null;
  const { sceneId, stationId, clockUtcMs, phones } = parsed;
  if (typeof sceneId !== 'string' || typeof stationId !== 'string') return null;
  if (typeof clockUtcMs !== 'number' || !Number.isFinite(clockUtcMs)) return null;
  if (!isRecord(phones)) return null;
  const read: Record<string, PhoneRecord> = {};
  for (const [id, value] of Object.entries(phones)) {
    const phone = readPhone(value);
    if (phone === null) return null;
    read[id] = phone;
  }
  return { version: SIMULATOR_RECORD_VERSION, sceneId, stationId, clockUtcMs, phones: read };
}

/**
 * The session over `keeper`. `knows` says whether the catalogue has the scene and the post: a record
 * that names one it does not have is dropped like any other that cannot be used.
 */
export function createSimulatorSession(
  keeper: SessionKeeper | undefined,
  knows: (sceneId: string, stationId: string) => boolean,
  fallback: { readonly sceneId: string; readonly stationId: string; readonly clockUtcMs: number },
): SimulatorSession {
  let notice: string | null = null;
  let record: SimulatorRecord | null = null;
  if (keeper !== undefined) {
    const text = keeper.read(SIMULATOR_KEY);
    if (text !== null) {
      const parsed = parseSimulatorRecord(text);
      if (parsed !== null && knows(parsed.sceneId, parsed.stationId)) {
        record = parsed;
      } else {
        notice = SIMULATOR_DROPPED_NOTICE;
        keeper.remove(SIMULATOR_KEY);
      }
    }
  }
  const restored: RestoredSimulator | null =
    record === null
      ? null
      : { sceneId: record.sceneId, stationId: record.stationId, clockUtcMs: record.clockUtcMs };
  let current: SimulatorRecord = record ?? {
    version: SIMULATOR_RECORD_VERSION,
    sceneId: fallback.sceneId,
    stationId: fallback.stationId,
    clockUtcMs: fallback.clockUtcMs,
    phones: {},
  };

  const flush = (): void => {
    keeper?.write(SIMULATOR_KEY, JSON.stringify(current));
  };
  const phone = (stationId: string): PhoneRecord => {
    let held = current.phones[stationId];
    if (held === undefined) {
      held = { state: null, backup: null, inbox: [] };
      current.phones[stationId] = held;
    }
    return held;
  };

  return {
    restored,
    notice,
    openScene(sceneId, stationId, resume) {
      if (resume && current.sceneId === sceneId) return;
      current = {
        version: SIMULATOR_RECORD_VERSION,
        sceneId,
        stationId,
        clockUtcMs: current.clockUtcMs,
        phones: {},
      };
      flush();
    },
    setHand(stationId) {
      if (current.stationId === stationId) return;
      current.stationId = stationId;
      flush();
    },
    setClock(clockUtcMs) {
      if (Number.isFinite(clockUtcMs) && clockUtcMs > current.clockUtcMs) {
        current.clockUtcMs = clockUtcMs;
      }
    },
    storageOf(stationId) {
      return {
        read: () => ok(phone(stationId).state),
        write: (text) => {
          phone(stationId).state = text;
          flush();
          return ok(undefined);
        },
        remove: () => {
          phone(stationId).state = null;
          flush();
          return ok(undefined);
        },
        readBackup: () => ok(phone(stationId).backup),
        writeBackup: (text) => {
          phone(stationId).backup = text;
          flush();
          return ok(undefined);
        },
        removeBackup: () => {
          phone(stationId).backup = null;
          flush();
          return ok(undefined);
        },
        persistent: false,
      };
    },
    inboxOf(stationId) {
      return {
        read: () => [...phone(stationId).inbox],
        write: (codes) => {
          phone(stationId).inbox = [...codes];
          flush();
        },
      };
    },
  };
}
