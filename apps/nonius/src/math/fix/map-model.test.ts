// What the Map screen gives UI's MapView (Req 9.4, 9.5, 11.4; design D16).

import { ellipse95 } from '@alidade/core';
import { CATALOGUE_ORIGIN, MAX_APP_LAYERS } from '@alidade/ui';
import { describe, expect, it } from 'vitest';
import { noiseFreeSights } from '../../test-support/noise-free';
import { DEG_TO_RAD } from '../degrees';
import { defaultParameters } from '../parameters';
import { assess, type Assessment } from './assess';
import { compare } from './comparison';
import { mapModel } from './map-model';

const D = DEG_TO_RAD;
const params = defaultParameters();
const T = [
  Date.UTC(2026, 11, 21, 11, 40),
  Date.UTC(2026, 11, 21, 14, 40),
  Date.UTC(2026, 11, 21, 17, 40),
];
const IE = {
  valueRad: -3.3 * D,
  sigmaRad: 0.25 * D,
  sightCount: 3,
  measuredUtcMs: T[2] ?? 0,
  simulated: false,
};

function assessed(times: number[], sunSide: boolean, indexError = IE): Assessment {
  const sights = noiseFreeSights(CATALOGUE_ORIGIN, times, -3.3 * D, sunSide, params);
  const r = assess(sights, indexError, null, params);
  if (!r.ok) throw new Error(r.reason);
  return r.value;
}

function model(a: Assessment, gps = null as Parameters<typeof mapModel>[1]) {
  const r = mapModel(a, gps, params);
  if (!r.ok) throw new Error(r.reason);
  return r.value;
}

const kindsOf = (m: ReturnType<typeof model>, layer: string): string[] =>
  (m.layers.find((l) => l.id === layer)?.collection.features ?? []).map((f) => f.properties.kind);

describe('mapModel', () => {
  it('has at most five layers, well under UI’s limit, with stable ids', () => {
    const m = model(assessed(T, true));
    expect(m.layers.map((l) => l.id)).toEqual([
      'circles-used',
      'circles-set-aside',
      'places-area',
      'places-point',
      'gps',
    ]);
    expect(m.layers.length).toBeLessThanOrEqual(5);
    expect(m.layers.length).toBeLessThanOrEqual(MAX_APP_LAYERS);
  });

  it('gives the Fix only as `fix`, with one arc per used Sight near it, and no places', () => {
    const a = assessed(T, true);
    if (a.kind !== 'fix') throw new Error(a.kind);
    const m = model(a);
    expect(m.fix).toBe(a.fix);
    expect(kindsOf(m, 'circles-used')).toEqual(['circle-used', 'circle-used', 'circle-used']);
    expect(kindsOf(m, 'places-area')).toEqual([]);
    expect(kindsOf(m, 'places-point')).toEqual([]);
  });

  it('draws Two places as renamed fixFeatures features and no `fix`', () => {
    const a = assessed([T[0] ?? 0, T[2] ?? 0], false);
    if (a.kind !== 'two_places') throw new Error(a.kind);
    const m = model(a);
    expect(m.fix).toBeNull();
    expect(kindsOf(m, 'places-point')).toEqual(['place-point', 'place-point']);
    expect(kindsOf(m, 'places-area')).toEqual(['place-area', 'place-area']);
    const ids = (m.layers.find((l) => l.id === 'places-point')?.collection.features ?? []).map(
      (f) => f.id,
    );
    expect(ids).toEqual(['place-A', 'place-B']);
    const all = m.layers.flatMap((l) => l.collection.features.map((f) => f.properties.kind));
    expect(all).not.toContain('fix');
    expect(all).not.toContain('fix-ellipse-95');
  });

  it('draws the GPS marker in its own layer and never as the Fix', () => {
    const a = assessed(T, true);
    if (a.kind !== 'fix') throw new Error(a.kind);
    const c = compare(a.fix, CATALOGUE_ORIGIN, params);
    if (!c.ok) throw new Error(c.reason);
    const m = model(a, c.value);
    expect(kindsOf(m, 'gps')).toEqual(['gps']);
    expect(m.fix).toBe(a.fix);
  });

  it('draws set-aside Circles apart from the used ones', () => {
    const low = noiseFreeSights(CATALOGUE_ORIGIN, T, -3.3 * D, true, params).map((s, i) =>
      i === 0 ? { ...s, rawApparentAltitudeRad: 0.5 * D } : s,
    );
    const r = assess(low, IE, null, params);
    if (!r.ok) throw new Error(r.reason);
    const m = model(r.value);
    expect(kindsOf(m, 'circles-set-aside')).toEqual(['circle-set-aside']);
    expect(kindsOf(m, 'circles-used').length).toBe(2);
  });

  it('draws nothing for no sight or one sight (the circle is in words only)', () => {
    for (const times of [[], [T[0] ?? 0]]) {
      const m = model(assessed(times, true));
      expect(m.fix).toBeNull();
      expect(m.layers.every((l) => l.collection.features.length === 0)).toBe(true);
    }
  });

  it('refuses a Fix whose covariance is not finite, and returns no Fix with it (shrunk counterexample of P-2.6, seed 62556104)', () => {
    const a = assessed(T, true);
    if (a.kind !== 'fix') throw new Error(a.kind);
    const bad = {
      ...a,
      fix: { ...a.fix, covariance: { ...a.fix.covariance, varEastM2: Number.NaN } },
    } as Assessment;
    expect(mapModel(bad, null, params)).toMatchObject({ ok: false, reason: 'invalid_number' });
    const infinite = {
      ...a,
      fix: { ...a.fix, ellipse: { ...a.fix.ellipse, semiMajorM: Number.POSITIVE_INFINITY } },
    } as Assessment;
    expect(mapModel(infinite, null, params).ok).toBe(false);
  });

  it('refuses parameters that are not valid', () => {
    expect(mapModel(assessed(T, true), null, { ...params, circleArcStepRad: Number.NaN }).ok).toBe(
      false,
    );
  });
});

// Req 9.10 (2026-12-01, the judges' list part 3): the caption that gives the oval its size.
describe('mapModel: the caption of the oval (Req 9.10)', () => {
  it('writes the 95 % semi-axes in kilometres rounded up to 10 km, the long one first', () => {
    const a = assessed(T, true);
    if (a.kind !== 'fix') throw new Error(a.kind);
    const e95 = ellipse95(a.fix.ellipse);
    if (!e95.ok) throw new Error('ellipse95');
    // The rounding of Requirement 11.3's neighbour: up to 10 km below 1 000 km.
    const km = (m: number) => `${Math.ceil(m / 10_000 - 1e-9) * 10} km`;
    expect(model(a).ellipseCaption).toBe(
      `Yellow oval: the 95 % area, ${km(e95.value.semiMajorM)} and ${km(e95.value.semiMinorM)} from its centre along its axes`,
    );
  });

  it('is null with no Fix, with one sight and with Two places', () => {
    expect(model(assessed([T[0] ?? 0], false)).ellipseCaption).toBeNull();
    expect(model(assessed([T[0] ?? 0, T[2] ?? 0], false)).ellipseCaption).toBeNull();
  });
});
