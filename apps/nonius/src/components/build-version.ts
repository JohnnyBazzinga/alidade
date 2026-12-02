// The build stamp: the date and time of the build, in UTC, so that two phones can be compared
// before a test (2026-12-02: an iPhone ran a stale cached build and nothing on the screen said so).
// `vite.config.ts` sets `__BUILD_UTC__` through `define` at build time; no git command is run.

declare const __BUILD_UTC__: string | undefined;

/** "Version 2026-12-02 14:05 UTC" for an ISO 8601 instant; "Version unknown" when it is not one. */
export function versionText(isoInstant: string): string {
  const instantUtcMs = Date.parse(isoInstant);
  if (!Number.isFinite(instantUtcMs)) return 'Version unknown';
  return `Version ${new Date(instantUtcMs).toISOString().slice(0, 16).replace('T', ' ')} UTC`;
}

/** The line of this build. A run with no `define` (the tests) has no stamp and says so. */
export function buildVersionText(): string {
  return versionText(typeof __BUILD_UTC__ === 'string' ? __BUILD_UTC__ : '');
}
