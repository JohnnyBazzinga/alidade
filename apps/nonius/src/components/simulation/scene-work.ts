// The work of each scene of the Simulator (Req 13.12, 2026-12-02): its saved state (the Sights and
// the Index error) and its Sight time, with the scene in hand, in the one slot the Simulator has
// (`nonius.simulation.state`, Req 12.1). A scene's own `NoniusStorage` reads and writes only its
// part, so that the store of a scene does not know the others exist and a change of scene deletes
// nothing. A slot that cannot be read is dropped: the record is rewritten at the next change, and
// the Simulator starts as a first visit.

import type { NoniusStorage } from '../../adapters/storage';
import { ok } from '../../result';

/** The version of the record in the slot. */
export const SCENE_WORK_VERSION = 1;

interface Work {
  /** The saved state of the scene (the text the store writes), or `null` when it has none. */
  state: string | null;
  /** The index of the Sight time the scene was at. */
  sightIndex: number;
}

interface SlotRecord {
  version: typeof SCENE_WORK_VERSION;
  /** The scene in hand. */
  sceneId: string | null;
  works: Record<string, Work>;
}

export interface SceneWorkStore {
  /** The scene that was in hand, or `null` on a first visit or when the slot cannot be read. */
  sceneId(): string | null;
  setScene(sceneId: string): void;
  /** The Sight time the scene was at; `0` when it has none saved. */
  sightIndexOf(sceneId: string): number;
  setSightIndex(sceneId: string, sightIndex: number): void;
  /** The storage of one scene's store: its part of the slot, and the shared backup. */
  storageFor(sceneId: string): NoniusStorage;
}

function isObject(value: unknown): value is Record<string, unknown> {
  return typeof value === 'object' && value !== null && !Array.isArray(value);
}

function parse(text: string | null): SlotRecord | null {
  if (text === null) return null;
  let value: unknown;
  try {
    value = JSON.parse(text);
  } catch {
    return null;
  }
  if (!isObject(value) || value['version'] !== SCENE_WORK_VERSION) return null;
  const { sceneId, works } = value;
  if (sceneId !== null && typeof sceneId !== 'string') return null;
  if (!isObject(works)) return null;
  const read: Record<string, Work> = {};
  for (const [id, raw] of Object.entries(works)) {
    if (!isObject(raw)) return null;
    const { state, sightIndex } = raw;
    if (state !== null && typeof state !== 'string') return null;
    if (typeof sightIndex !== 'number' || !Number.isInteger(sightIndex) || sightIndex < 0) {
      return null;
    }
    read[id] = { state, sightIndex };
  }
  return { version: SCENE_WORK_VERSION, sceneId, works: read };
}

/** The work of the scenes over `slot`, which holds the whole record as one text. */
export function createSceneWorkStore(slot: NoniusStorage): SceneWorkStore {
  const load = (): SlotRecord => {
    const read = slot.read();
    return (
      (read.ok ? parse(read.value) : null) ?? {
        version: SCENE_WORK_VERSION,
        sceneId: null,
        works: {},
      }
    );
  };
  const save = (record: SlotRecord) => slot.write(JSON.stringify(record));
  const workOf = (record: SlotRecord, sceneId: string): Work => {
    let work = record.works[sceneId];
    if (work === undefined) {
      work = { state: null, sightIndex: 0 };
      record.works[sceneId] = work;
    }
    return work;
  };
  return {
    sceneId: () => load().sceneId,
    setScene(sceneId) {
      const record = load();
      if (record.sceneId === sceneId) return;
      record.sceneId = sceneId;
      save(record);
    },
    sightIndexOf: (sceneId) => load().works[sceneId]?.sightIndex ?? 0,
    setSightIndex(sceneId, sightIndex) {
      const record = load();
      const work = workOf(record, sceneId);
      if (work.sightIndex === sightIndex) return;
      work.sightIndex = sightIndex;
      save(record);
    },
    storageFor(sceneId) {
      return {
        read: () => ok(load().works[sceneId]?.state ?? null),
        write(text) {
          const record = load();
          workOf(record, sceneId).state = text;
          return save(record);
        },
        remove() {
          const record = load();
          workOf(record, sceneId).state = null;
          return save(record);
        },
        readBackup: () => slot.readBackup(),
        writeBackup: (text) => slot.writeBackup(text),
        removeBackup: () => slot.removeBackup(),
        persistent: slot.persistent,
      };
    },
  };
}
