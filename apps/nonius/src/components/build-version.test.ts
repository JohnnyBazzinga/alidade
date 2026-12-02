// The build stamp (2026-12-02, after the field test: an iPhone ran a stale cached build and nothing
// on the screen showed which). The date and time are UTC and set at build time by `define` in
// `vite.config.ts`; no git command is run.

import { describe, expect, it } from 'vitest';
import { buildVersionText, versionText } from './build-version';

describe('versionText', () => {
  it('writes the build instant as "Version YYYY-MM-DD HH:MM UTC"', () => {
    expect(versionText('2026-12-02T14:05:33.123Z')).toBe('Version 2026-12-02 14:05 UTC');
    expect(versionText('2026-01-09T00:00:00.000Z')).toBe('Version 2026-01-09 00:00 UTC');
  });

  it('reads the instant as UTC whatever the offset it was written with', () => {
    expect(versionText('2026-12-02T23:30:00-03:00')).toBe('Version 2026-12-03 02:30 UTC');
  });

  it('says so when there is no usable stamp, and writes no NaN', () => {
    for (const bad of ['', 'yesterday', 'NaN']) {
      expect(versionText(bad)).toBe('Version unknown');
    }
  });
});

describe('buildVersionText', () => {
  it('is a version line (the test run has no build stamp, so it says unknown)', () => {
    expect(buildVersionText()).toMatch(/^Version (unknown|\d{4}-\d{2}-\d{2} \d{2}:\d{2} UTC)$/);
  });
});
