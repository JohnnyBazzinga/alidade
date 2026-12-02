// "Sight it from here": the measured distances instead of the unconditional line (Req 4.22; 2026-12-02,
// after the field test: B was told "You are at another place" 120 m from A and the lines crossed at
// 13.9°). Synthetic places only: offsets in metres from 30° N, 40° W.

import { describe, expect, it } from 'vitest';
import { bearingOf, offsetFromOrigin } from '../../test-support/incident-fixtures';
import { SIDEWAYS_MIN_M, sightFromHereLine } from './sight-from-here';

const deg = (d: number) => (d * Math.PI) / 180;
const theirs = (azimuthDeg: number) =>
  bearingOf(1, { observer: offsetFromOrigin(0, 0), azimuthRad: deg(azimuthDeg) });

describe('sightFromHereLine (Req 4.22)', () => {
  it('the field case: 103 m east and 64.5 m north of A, whose line is 176.9°: close and near the line, so it says move farther', () => {
    const line = sightFromHereLine(offsetFromOrigin(103, 64.5), theirs(176.9));
    expect(line).toBe(
      'You are 120 m from where they stood, 110 m to the side of their line. Move farther to the side: about a third of the smoke\u2019s distance or more.',
    );
  });

  it('far to the side: the distances and nothing to add', () => {
    expect(sightFromHereLine(offsetFromOrigin(800, 0), theirs(0))).toBe(
      'You are 800 m from where they stood, 800 m to the side of their line.',
    );
  });

  it('on their line, a long way behind it: far away and no side at all, so it says move farther', () => {
    expect(sightFromHereLine(offsetFromOrigin(0, -500), theirs(0))).toBe(
      'You are 500 m from where they stood, 0 m to the side of their line. Move farther to the side: about a third of the smoke\u2019s distance or more.',
    );
  });

  it('the side is measured to their line, either side of it and whatever its azimuth', () => {
    const west = sightFromHereLine(offsetFromOrigin(-800, 0), theirs(0));
    const east = sightFromHereLine(offsetFromOrigin(800, 0), theirs(0));
    expect(west).toBe(east);
    // Their line runs east: a place 300 m north of the observer is 300 m to the side.
    expect(sightFromHereLine(offsetFromOrigin(0, 300), theirs(90))).toContain('300 m to the side');
  });

  it('the limit is under 200 m to the side: at 200 m and above no advice is added', () => {
    expect(SIDEWAYS_MIN_M).toBe(200);
    expect(sightFromHereLine(offsetFromOrigin(199, 0), theirs(0))).toContain('Move farther');
    expect(sightFromHereLine(offsetFromOrigin(201, 0), theirs(0))).not.toContain('Move farther');
  });

  it('says nothing when a position cannot be used', () => {
    expect(sightFromHereLine({ latRad: Number.NaN, lonRad: 0 }, theirs(0))).toBeNull();
  });
});
