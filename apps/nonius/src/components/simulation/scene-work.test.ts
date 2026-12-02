// The slot of the Simulator's scenes (Req 13.12, 2026-12-02): one record, a part for each scene.

import { describe, expect, it } from 'vitest';
import { createMemoryStorage } from '../../adapters/storage';
import { createSceneWorkStore } from './scene-work';

describe('the work of the scenes in one slot', () => {
  it('gives each scene its own state and Sight time, and the scene in hand', () => {
    const slot = createMemoryStorage();
    const work = createSceneWorkStore(slot);
    expect(work.sceneId()).toBeNull();
    work.storageFor('a').write('state of a');
    work.storageFor('b').write('state of b');
    work.setSightIndex('a', 2);
    work.setScene('b');
    const again = createSceneWorkStore(slot);
    expect(again.storageFor('a').read()).toEqual({ ok: true, value: 'state of a' });
    expect(again.storageFor('b').read()).toEqual({ ok: true, value: 'state of b' });
    expect(again.storageFor('c').read()).toEqual({ ok: true, value: null });
    expect(again.sightIndexOf('a')).toBe(2);
    expect(again.sightIndexOf('b')).toBe(0);
    expect(again.sceneId()).toBe('b');
  });

  it('removes only the scene’s own state', () => {
    const work = createSceneWorkStore(createMemoryStorage());
    work.storageFor('a').write('A');
    work.storageFor('b').write('B');
    work.storageFor('a').remove();
    expect(work.storageFor('a').read()).toEqual({ ok: true, value: null });
    expect(work.storageFor('b').read()).toEqual({ ok: true, value: 'B' });
  });

  it.each([
    'not json',
    '[]',
    'null',
    '{"version":2,"sceneId":null,"works":{}}',
    '{"version":1,"sceneId":5,"works":{}}',
    '{"version":1,"sceneId":null,"works":[]}',
    '{"version":1,"sceneId":null,"works":{"a":{"state":3,"sightIndex":0}}}',
    '{"version":1,"sceneId":null,"works":{"a":{"state":null,"sightIndex":-1}}}',
    '{"version":1,"sceneId":null,"works":{"a":{"state":null,"sightIndex":1.5}}}',
    '{"format":"nonius-state","version":1,"sights":[]}',
  ])('drops a slot that cannot be read (%s): a first visit, then rewritten', (text) => {
    const slot = createMemoryStorage();
    slot.write(text);
    const work = createSceneWorkStore(slot);
    expect(work.sceneId()).toBeNull();
    expect(work.storageFor('a').read()).toEqual({ ok: true, value: null });
    work.storageFor('a').write('A');
    expect(createSceneWorkStore(slot).storageFor('a').read()).toEqual({ ok: true, value: 'A' });
  });

  it('shares the backup and the persistence of the slot', () => {
    const slot = createMemoryStorage();
    const own = createSceneWorkStore(slot).storageFor('a');
    own.writeBackup('raw');
    expect(slot.readBackup()).toEqual({ ok: true, value: 'raw' });
    expect(own.persistent).toBe(false);
  });
});
