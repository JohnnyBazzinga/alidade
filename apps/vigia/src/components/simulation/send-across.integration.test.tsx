// Req 22.19 (i), amended 2026-12-01 (the judges' list part 4, item 1): "Each post is its own phone.
// Send this sighting across." is shown only while THIS post's sighting still has to go to another
// post. After the scene is Done the line is on no phone. Run through the reviewer's flow on the
// scene, phone by phone.

import { describe, expect, it } from 'vitest';
import { SIM_SEND_ACROSS_TEXT } from '../../math/texts';
import { mountSimulation, noiseFree, scenesOfTheApp } from '../../test-support/simulation-driver';

type Harness = ReturnType<typeof mountSimulation>;

/** Which of the phones shows the line, from its Smoke screen. */
async function phonesShowing(m: Harness, stations: readonly string[]): Promise<string[]> {
  const shown: string[] = [];
  for (const station of stations) {
    await m.switchTo(station);
    const line = m.queryByTestId('send-across');
    if (line !== null) {
      expect(line.textContent).toBe(SIM_SEND_ACROSS_TEXT);
      shown.push(station);
    }
  }
  return shown;
}

async function exchange(m: Harness, from: string, to: string, toLabel: string) {
  await m.switchTo(from);
  await m.shareOwnSightingTo(toLabel);
  await m.switchTo(to);
  await m.addByJoining();
}

async function begin(m: Harness, sceneId: string, stations: readonly string[]) {
  if (sceneId !== 'two-posts') {
    await m.openSight();
    await m.chooseScene(sceneId);
    await m.click('Back');
  }
  for (const [k, station] of stations.entries()) {
    await m.sight(station, k % 2 === 1 ? 'mark' : 'crosshair', 'new');
  }
}

describe('the send-across line shows only while this post still has to send (Req 22.19 (i))', () => {
  it('three-posts: on all three phones once every post has sighted, then on Side only, then on none after Done', async () => {
    const scenes = noiseFree(scenesOfTheApp());
    const m = mountSimulation({ scenes });
    await m.settle();
    const stations = ['west', 'east', 'side'];
    await begin(m, 'three-posts', stations);
    expect(await phonesShowing(m, stations)).toEqual(['west', 'east', 'side']);

    // West sends to East: East has a position; West's sighting is there; Side's is not.
    await exchange(m, 'west', 'east', 'the phone at the east post');
    expect(await phonesShowing(m, stations)).toEqual(['side']);

    // Side sends to East: Done. No phone has anything left to send.
    await exchange(m, 'side', 'east', 'the phone at the east post');
    await m.switchTo('east');
    expect(m.text('phone-in-hand')).toContain('Done');
    expect(await phonesShowing(m, stations)).toEqual([]);
  });

  it('two-posts: on both phones once both have sighted, on none once one has sent to the other', async () => {
    const scenes = noiseFree(scenesOfTheApp());
    const m = mountSimulation({ scenes });
    await m.settle();
    const stations = ['west', 'east'];
    await begin(m, 'two-posts', stations);
    expect(await phonesShowing(m, stations)).toEqual(['west', 'east']);

    await exchange(m, 'west', 'east', 'the phone at the east post');
    expect(await phonesShowing(m, stations)).toEqual([]);
  });
});
