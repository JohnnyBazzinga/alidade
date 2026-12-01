// The phone's own Back (Req 22.20, design D26.12). The controller and the hook moved to the
// skeleton on 2026-12-01 (skeleton-ui Requirement 23), when Nonius needed them too; Vigia's `VigiaPage`
// is a `BackPage`, so its views register exactly as before. This file keeps the names that the
// screens and the tests import.

export { BackHistoryProvider, createBackHistory, useBackViews } from '@alidade/ui';
export type { BackHistory, BackView } from '@alidade/ui';
