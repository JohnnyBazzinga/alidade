# Requirement coverage — vigia

Generated at the final checkpoint (task 18) by the rule of skeleton-ui’s file: a criterion is listed
against every test file that cites it (`Req N.M`, lists, ranges and a whole requirement `Req N`) or
names a property of design §11 whose row lists it (`P-N.M`). File names are relative to
`apps/vigia/src`, without `.test`. The criteria that no test cites by number are listed with what
covers them, read by hand; two are marked **gap** or **partial**. Requirement 12 (the hotspot
Overlay) is the second release and is not built: its criteria are marked so.

Every FOR ALL criterion of the first release has its property in design §11 and a test: P-2.6,
P-3.9, P-4.7, P-4.10, P-5.10 to P-5.13, P-6.2, P-6.8, P-6.9, P-6.10, P-7.7, P-7.8, P-8.8, P-8.9,
P-8.10, P-9.6, P-9.7, P-10.9, P-10.10, P-11.9, P-13.6, P-14.8, P-14.9, P-15.9, P-16.4, P-17.9
(28 properties). Each names itself and its requirements in a comment above it and runs at least
200 cases in `pnpm test`. P-12.10 and P-12.11 are the second release.

| Criterion | Covered by |
|---|---|
| 1.1 | purity |
| 1.2 | purity |
| 1.3 | adapters/clipboard, adapters/page-address, adapters/storage, purity |
| 1.4 | purity |
| 1.5 | components/App, purity, system |
| 1.6 | purity |
| 1.7 | math/degrees, purity |
| 1.8 | purity |
| 1.9 | purity |
| 1.10 | components/App, components/MapScreen, components/overlays-cut, components/simulation/SimulationShell.integration, overlays/wind/components/wind-definition, purity |
| 2.1 | adapters/network-gate, hostile-totality.property, math/degrees, math/fix/advice, math/fix/map-model, math/incident/apply-action, math/incident/join, math/incident/sighting, math/network/request-boxes, overlays/wind/math/wind-features, overlays/wind/math/wind-words, result |
| 2.2 | math/messages, reasons |
| 2.3 | components/FailureNotice, hostile-totality.property, math/messages |
| 2.4 | math/messages |
| 2.5 | components/FailureNotice, components/store, math/messages |
| 2.6 | hostile-totality.property, math/assessment/assess, math/fix/format, math/incident/join, math/network/request-boxes |
| 3.1 | components/SightScreen, components/simulation/sight-first-screen (the docked column), components/SightScreen.simulator-offer |
| 3.2 | components/SightScreen |
| 3.3 | components/SightScreen |
| 3.4 | adapters/random, components/SightScreen, components/store, math/incident/ids, math/incident/ids.property, math/incident/sighting |
| 3.5 | components/SightScreen |
| 3.6 | components/SightScreen, components/SightingsScreen, components/question-sigma (the one rule), math/civil-time, math/fix/format |
| 3.7 | components/SightScreen (the line and "How to aim"), components/SightScreen.look (the aiming row), components/common-parts (GuidanceBlock) |
| 3.8 | components/SightScreen, components/store, math/incident/sighting |
| 3.9 | math/incident/ids.property, math/incident/sighting |
| 3.10 | components/simulation/sight-first-screen (device mode, docked: the column, the budget at 390 × 664 and 375 × 667), components/App (the route has no padding) |
| 4.1 | adapters/random, math/incident/ids |
| 4.2 | components/InboxSheet, components/SightScreen (a capture with no smoke open starts it), components/flow-next-step, components/store, math/incident/apply-action |
| 4.3 | components/SightScreen (the question as a view of its own, neither answer preselected), components/store, math/texts |
| 4.4 | adapters/storage, components/store |
| 4.5 | components/SmokeScreen, components/store, math/incident/apply-action, math/incident/storage-format |
| 4.6 | math/incident/merge |
| 4.7 | math/incident/incident-state.property, math/incident/join, math/incident/storage-format |
| 4.8 | components/InboxSheet, components/simulation/SimulationShell.integration, components/store, math/incident/incident-state.property, math/incident/join, math/incident/join.property; 2026-12-01: components/InboxSheet.confirm (title, line, direction and age, Add it to this smoke / Cancel) |
| 4.9 | components/InboxSheet, components/simulation/SimulationShell.integration, components/store, math/incident/join, math/incident/storage-format |
| 4.10 | math/incident/join.property |
| 4.11 | components/SmokeScreen.first-view (the saved line, "Send this sighting"), components/flow-next-step, math/fix/format (savedLineText), hostile-totality |
| 4.12 | components/InboxSheet (Join, Add, Open: onTaken), components/flow-next-step, math/texts (countLineText) |
| 4.13 | components/InboxSheet.confirm (the card with no smoke open: title, line, Add it, no second confirmation, opens the smoke), components/flow-next-step |
| 4.14 | math/incident/apply-action (the last Sighting deletes its smoke: open, not open, with others), math/incident/incident-state.property (P-4.7: the model follows the amended requirement), components/store.smokes (an empty smoke stored by an earlier version is dropped at load), components/SightScreen.open-smoke (no question for an empty open smoke), components/InboxSheet.open-smoke, components/simulation/delete-sighting.integration (the lead's sequence) |
| 4.15 | math/incident/open-smoke-line (direction, count, age, received), components/SightScreen.open-smoke (the line under the title, before the answers), hostile-totality (P-2.6) |
| 4.16 | components/SmokeScreen.delete-smoke (in Details and limits and beside each other smoke; Keep it; "1 sighting"), components/simulation/delete-sighting.integration (a mistaken "A different smoke" repaired) |
| 4.17 | components/store.smokes (`incident_not_joinable` in both directions; the same kind as before), components/simulation/kinds.integration (the reviewers' sequence: no question, the reason, no position), math/texts, hostile-totality (`kindLineText`) |
| 4.18 | components/simulation/notices.integration ("Sighting saved" and "Send this sighting" of the other smoke; "New smoke opened" after another smoke and after Delete everything), components/ux-1128 (22.19 (h): a notice stays with its phone) |
| 4.19 | components/store.smokes (Delete everything clears the Inbox; a read replaces a failure), components/InboxSheet.notices ("Nothing added", the smoke named), components/simulation/notices.integration (the waiting card, the badge, the guide) |
| 4.20 | components/InboxSheet.notices (too old: only Ignore; just inside the limit as before), components/store.smokes (`sighting_too_old` for Add, as new smoke and join), math/texts (`tooOldText`, with the shrunk counterexample of P-2.6) |
| 4.21 | components/SmokeScreen.expiry (silent at load, one line after the tick, gone at the next act, the count in the snapshot), math/texts (`expiredLineText`), hostile-totality |
| 5.1 | components/SightingsScreen, math/assessment/assess, math/assessment/assess.property |
| 5.2 | components/SightingsScreen, math/assessment/assess, math/assessment/assess.property |
| 5.3 | math/assessment/assess, math/assessment/assess.property |
| 5.4 | components/SmokeScreen, components/simulation/SimulationShell.integration, math/assessment/statements, math/scenes/smoke-scenes |
| 5.5 | components/SmokeScreen, math/assessment/assess, math/assessment/assess.property, math/assessment/statements |
| 5.6 | components/SightingsScreen |
| 5.7 | math/assessment/assess |
| 5.8 | math/fix/fix-words |
| 5.9 | **gap:** no Vigia test states it. By construction only: `assess` gives Core’s `solve` the used Bearings, and the time decides only the set-aside causes (math/assessment/assess covers each cause at and either side of its limit) |
| 5.10 | math/assessment/assess, math/assessment/assess.property, test-support/generators |
| 5.11 | math/assessment/assess.property, test-support/generators |
| 5.12 | math/assessment/assess.property |
| 5.13 | math/assessment/assess.property |
| 6.1 | components/MapScreen, components/SmokeScreen, math/assessment/assess |
| 6.2 | components/SmokeScreen, math/fix/emergency-text.property, math/fix/fix-words, math/fix/fix-words.property, math/fix/format, math/fix/format.property |
| 6.3 | components/SmokeScreen, math/fix/fix-words, math/fix/fix-words.property, math/texts |
| 6.4 | components/SmokeScreen, math/fix/emergency-text.property, math/fix/format, math/fix/from-you, math/fix/geometry.property; 2026-12-01: components/SmokeScreen (the sentence on the result card under the position, once, outside the details) |
| 6.5 | components/SmokeScreen |
| 6.6 | components/SmokeScreen |
| 6.7 | math/fix/fix-words |
| 6.8 | math/fix/fix-words.property |
| 6.9 | math/fix/from-you, math/fix/geometry.property |
| 6.10 | math/fix/fix-words.property |
| 6.11 | components/MapScreen, math/fix/emergency-text, math/fix/fix-words, math/fix/map-model |
| 6.12 | components/SmokeScreen.first-view (the first view, its words, the two disclosures), components/App ("Show on map") |
| 7.1 | math/fix/geometry-class, math/fix/geometry.property |
| 7.2 | components/SmokeScreen, math/fix/advice |
| 7.3 | components/SmokeScreen, math/fix/advice |
| 7.4 | components/SmokeScreen, components/SmokeScreen.look (the card with the schematic), math/fix/advice |
| 7.5 | components/SmokeScreen, math/fix/advice |
| 7.6 | math/fix/advice |
| 7.7 | math/fix/advice.property |
| 7.8 | math/fix/geometry.property |
| 7.9 | math/fix/advice |
| 8.1 | math/code/sighting-code |
| 8.2 | math/code/alphabet |
| 8.3 | *not cited:* math/code/sighting-code.property (P-8.9: the link on a 109-character address is at most 160), math/code/code-link (110 characters is `link_too_long`), adapters/qr-encoder (a 77-character link is version 5); the reading at arm’s length is Device check V1 |
| 8.4 | math/code/sighting-code, math/code/sighting-code.property, math/incident/sighting |
| 8.5 | math/code/sighting-code |
| 8.6 | math/code/gf31-check, math/code/sighting-code, math/code/sighting-code.property |
| 8.7 | math/code/sighting-code |
| 8.8 | math/code/sighting-code.property |
| 8.9 | math/code/sighting-code.property |
| 8.10 | math/code/sighting-code.property |
| 8.11 | math/code/sighting-code |
| 9.1 | adapters/transport/manual-transport, adapters/transport/memory-network |
| 9.2 | adapters/transport/memory-network |
| 9.3 | components/ShareSheet, components/store |
| 9.4 | components/InboxSheet, components/store, math/fix/format, math/incident/apply-action |
| 9.5 | adapters/transport/transports.property, components/SightingsScreen, math/incident/apply-action, math/incident/merge |
| 9.6 | adapters/transport/transports.property |
| 9.7 | adapters/transport/transports.property |
| 9.8 | *not cited:* components/store (`transport_unavailable` when the Transport stops), components/ShareSheet (the link, QR and text stay offered); adapters/transport/manual-transport, adapters/transport/memory-network |
| 9.9 | adapters/transport/transports.property, test-support/relay-like-transport |
| 10.1 | adapters/clipboard, adapters/transport/manual-transport, components/ShareSheet, math/privacy-table; 2026-12-01: adapters/clipboard (the share text) |
| 10.2 | math/code/code-link, math/code/code-link.property, math/privacy-table |
| 10.3 | adapters/page-address, components/App, components/InboxSheet, components/store, components/store.property, math/privacy-table |
| 10.4 | components/InboxSheet, math/code/code-link, math/code/code-link.property, math/privacy-table |
| 10.5 | adapters/qr-encoder, components/QrImage, components/ShareSheet, math/privacy-table, purity |
| 10.6 | adapters/qr-encoder, components/QrImage, components/ShareSheet, math/privacy-table |
| 10.7 | components/ShareSheet, components/simulation/SimulationShell.integration, math/privacy-table, readme |
| 10.8 | components/ShareSheet, math/privacy-table |
| 10.9 | math/assessment/assess, math/code/code-link, math/code/code-link.property, math/privacy-table, test-support/generators |
| 10.10 | components/store.property, math/privacy-table |
| 10.11 | components/ShareSheet (the order, the statement, the two choices, Other ways, the QR view), components/simulation/SimulationShell.integration |
| 10.12 | components/flow-next-step (every view opens at the top), components/ShareSheet, components/InboxSheet |
| 10.13 | components/ShareSheet (a simulated sighting on a phone: no Copy text, no text code), components/store (`markShared` refuses `text`), components/store.smokes |
| 10.14 | components/ShareSheet.forward (who stood there; the forwarding text; own sightings as before), adapters/clipboard (the text given to `shareLink`) |
| 11.1 | adapters/network-gate, adapters/network-gate.property, purity |
| 11.2 | math/network/host-list, purity |
| 11.3 | adapters/network-gate, adapters/network-gate.property, hostile-totality.property, math/network/gate-decision, math/network/gate-decision.property |
| 11.4 | build-output, math/network/host-list, math/network/tile-setup |
| 11.5 | purity |
| 11.6 | purity, readme |
| 11.7 | adapters/network-gate, adapters/network-gate.property |
| 11.8 | *not cited:* components/MapScreen (the plain background with no Tile source), components/simulation/SimulationShell.integration (the whole flow with a refusing gate and while offline) |
| 11.9 | adapters/network-gate, adapters/network-gate.property, hostile-totality.property, math/network/gate-decision, math/network/gate-decision.property |
| 12.1 | *second release (the hotspot Overlay): not built*; cited by overlays/wind/components/wind-controller |
| 12.2 | *second release (the hotspot Overlay): not built*; cited by overlays/wind/components/wind-controller |
| 12.3 | *second release (the hotspot Overlay): not built*; cited by math/network/request-boxes |
| 12.4 | *second release (the hotspot Overlay): not built* |
| 12.5 | *second release (the hotspot Overlay): not built* |
| 12.6 | *second release (the hotspot Overlay): not built* |
| 12.7 | *second release (the hotspot Overlay): not built* |
| 12.8 | *second release (the hotspot Overlay): not built* |
| 12.9 | *second release (the hotspot Overlay): not built* |
| 12.10 | *second release (the hotspot Overlay): not built* |
| 12.11 | *second release (the hotspot Overlay): not built* |
| 13.1 | components/MapScreen, components/simulation/SimulationShell.integration, overlays/wind/components/wind-controller, overlays/wind/components/wind-definition, purity |
| 13.2 | components/simulation/SimulationShell.integration, components/store.property, math/network/host-list, math/network/request-boxes, overlays/wind/components/wind-controller, overlays/wind/math/wind-features, overlays/wind/math/wind-parse |
| 13.3 | components/simulation/SimulationShell.integration, overlays/wind/components/wind-controller, overlays/wind/math/wind-features, overlays/wind/math/wind-parse.property, overlays/wind/math/wind-words |
| 13.4 | components/simulation/SimulationShell.integration, overlays/wind/components/wind-controller, overlays/wind/math/wind-words |
| 13.5 | components/simulation/SimulationShell.integration, math/texts |
| 13.6 | components/simulation/SimulationShell.integration, overlays/wind/math/wind-parse, overlays/wind/math/wind-parse.property |
| 13.7 | components/simulation/SimulationShell.integration, components/store.property, overlays/wind/components/wind-controller, overlays/wind/components/wind-definition, overlays/wind/math/wind-words |
| 14.1 | math/civil-time, math/fix/emergency-text, math/fix/emergency-text.property; 2026-12-01: math/fix/emergency-text (the order of the lines, the sentence only with the own position, the semi-axes before "Written at") |
| 14.2 | components/EmergencyScreen, math/fix/emergency-text |
| 14.3 | components/EmergencyScreen, math/fix/emergency-text, math/fix/emergency-text.property |
| 14.4 | adapters/clipboard, components/EmergencyScreen |
| 14.5 | components/EmergencyScreen, components/SmokeScreen, math/texts |
| 14.6 | components/EmergencyScreen, math/fix/emergency-text.property |
| 14.7 | components/EmergencyScreen, math/fix/emergency-text |
| 14.8 | math/fix/emergency-text.property; 2026-12-01: math/fix/emergency-text (worst case 1010) |
| 14.9 | math/fix/emergency-text.property |
| 14.10 | math/fix/emergency-text |
| 14.11 | math/fix/emergency-text, math/parameters |
| 14.12 | components/EmergencyScreen.kind (a simulated smoke on a phone; a real one in the Simulator; the two as before) |
| 15.1 | components/store.property |
| 15.2 | components/ShareSheet (the statement, always visible), math/texts |
| 15.3 | components/PrivacyPage, math/privacy-table, readme |
| 15.4 | components/store.property, readme |
| 15.5 | components/SightingsScreen, components/store |
| 15.6 | components/ShareSheet |
| 15.7 | components/InboxSheet (the line and "Why check this?") |
| 15.8 | components/InboxSheet |
| 15.9 | components/store.property |
| 16.1 | components/SmokeScreen, components/common-parts, math/texts |
| 16.2 | components/SightScreen, components/common-parts, math/texts |
| 16.3 | **partial:** the Messages of `compass_unreliable` and `coarse_location` are UI’s, shown by UI’s `DeviceSighting` (skeleton-ui’s tests); Vigia’s components/FailureNotice shows every UI reason through `messageFor`, but no Vigia screen test makes the sensor report them |
| 16.4 | math/fix/emergency-text.property |
| 16.5 | *not cited:* components/SightScreen.simulator-offer (no sensor: the refusal is shown and the simulator offered), components/InboxSheet and components/simulation/SimulationShell.integration (a received sighting, the Fix and the Emergency text with no sensor) |
| 17.1 | components/App, components/Root, components/SightScreen.simulator-offer, components/simulation/SimulationShell, components/simulation/simulated-phone, math/start-mode |
| 17.2 | math/scenes/smoke-scenes |
| 17.3 | components/simulation/SimulationShell.integration |
| 17.4 | components/App, components/InboxSheet, components/ShareSheet, components/common-parts, components/simulation/SimulationShell, components/simulation/SimulationShell.integration, components/simulation/simulated-phone, overlays/wind/components/wind-controller, purity |
| 17.5 | components/simulation/SimulationShell, components/simulation/simulated-phone |
| 17.6 | components/simulation/SimulationShell.integration |
| 17.7 | components/simulation/SimulationShell.integration |
| 17.8 | math/scenes/smoke-scenes |
| 17.9 | math/scenes/coverage.property, test-support/capture-from-script |
| 17.10 | components/simulation/SimulationShell (the post and Start outside, the Scene chooser and its note inside the folded controls), math/texts |
| 17.11 | components/simulation/phone-state.integration (a pending capture, with East empty and with East holding a smoke; the Delete everything confirmation; an open Share sheet; the join confirmation; Emergency's consent and "Copied"; a change of scene) |
| 18.1 | components/MapScreen |
| 18.2 | components/MapScreen, purity |
| 18.3 | components/MapScreen, math/fix/map-model |
| 18.4 | components/MapScreen, overlays/wind/components/wind-controller, overlays/wind/math/wind-features |
| 18.5 | components/MapScreen |
| 18.6 | components/MapScreen, math/network/tile-setup |
| 18.7 | math/fix/map-model |
| 18.8 | math/fix/map-model (the caption equals the Fix's words; none with no Fix), components/MapScreen (the scale control once; the caption directly above the legend) |
| 18.9 | components/MapScreen (nothing to draw: "No sighting yet" and the background only; all set aside; a used sighting as before) |
| 19.1 | adapters/network-gate, defaults, math/fix/emergency-text, math/parameters; 2026-12-01: math/parameters, defaults (1010) |
| 19.2 | math/parameters, purity |
| 19.3 | adapters/network-gate, hostile-totality.property, math/assessment/assess, math/fix/format, math/incident/join, math/network/request-boxes, math/parameters |
| 19.4 | defaults |
| 20.1 | purity |
| 20.2 | purity |
| 20.3 | purity |
| 20.4 | adapters/qr-encoder, purity |
| 20.5 | purity |
| 21.1 | *not cited:* every `*.property.test.ts` (a comment names the property and its requirements; 200 cases in `pnpm test` by test-support/fast-check-setup), test-support/generators (domains stated); P-2.6’s list is complete by its own test |
| 21.2 | components/simulation/SimulationShell.integration |
| 21.3 | *not cited:* the files of `adapters/` (each against a fake of the browser object it wraps) |
| 21.4 | components/FailureNotice |
| 21.5 | *not cited:* purity (no clock, random or network in the Math layer), test-support/fake-* and seeded-normal (seeds and times are arguments) |
| 21.6 | *not cited:* the shrunk counterexamples kept as examples (math/incident/join: seeds 456561989 and 679858833; components/store.property: seed 1160607519); the fixtures are synthetic and no test writes them |
| 21.7 | *not cited:* package.json (`test` is `vitest run`); no task starts a server or a watch mode |
| 22.1 | components/SmokeScreen.look, components/SightScreen.look, components/field-screens.look (the departures: inks, sizes, the header, equal answers) |
| 22.2 | components/art/Header, components/App (the header by route), components/header-context |
| 22.3 | components/theme-choice |
| 22.4 | components/look, components/no-colour-literals; skeleton-ui components/theme/palette (the pairs) |
| 22.5 | components/TabBar |
| 22.6 | components/SmokeScreen.look, components/SmokeScreen.first-view, components/SmokeScreen |
| 22.7 | components/field-screens.look (Sightings), components/SightingsScreen |
| 22.8 | components/SightScreen.look, components/simulation/sight-first-screen (the budget) |
| 22.9 | components/SightScreen (the question), components/question-sigma, components/header-context |
| 22.10 | components/field-screens.look (Share, QR, Emergency, privacy, Delete), components/InboxSheet, components/ShareSheet |
| 22.11 | components/SmokeScreen.look, components/field-screens.look, components/TabBar; skeleton-ui components/Icon, components/icon-use, components/Disclosure |
| 22.12 | components/art/Schematic |
| 22.13 | skeleton-ui components/ImageSurface (the frame), components/SightScreen.look |
| 22.14 | the tests above; the pixels and the references are Device checks 12 to 14 of skeleton-ui |
| 22.15 | math/texts (word for word) |
| 22.16 | components/SmokeScreen.first-view, components/SmokeScreen.look and components/SmokeScreen (the statement's one line first, in the danger note, not at the foot), math/texts; components/art/Header ((a) the pill opens the Emergency tab and names no number), components/TabBar ((b)), components/SmokeScreen.first-view and components/SmokeScreen ((c)), components/SightScreen and components/simulation/sight-first-screen ((d)), components/ShareSheet ((e)), components/SightingsScreen and components/mira-screens.look ((f), (e) the QR, (h)), components/MapScreen ((g)), components/PrivacyPage, components/theme-choice, components/look, components/screens-look (Mira's least sizes), components/art/Schematic |
| 22.17 | components/simulation/sight-mira (the App's column of 480; the Simulator's Sight screen as the dial, its landscape, the plume, the numeral, the bezel's north), skeleton-ui components/dial |
| 22.18 | components/SmokeScreen.first-view (the two cards, the yellow one primary, no fixed row, no outline "Sight the smoke", the later visit, unchanged with a position), components/flow-next-step (the line after Close, the steps kept after a tab); 2026-12-01: components/SmokeScreen.first-view (a smoke of received sightings only: Sight it from here) |
| 22.19 | components/ux-1128 ((a) the judge's path from post to post, Go to the phone; (b) "Not saved yet" and Discard; (c) the waiting card; (d) the siren, no pill on Emergency, Sight the smoke there; (e) "Sent it?" only after a share; (f) the step line), components/simulation/SimulationShell (no question for a capture already given), components/App, components/SmokeScreen.first-view ((g) Show on map the primary action with a position), components/SightScreen (Discard); 2026-12-01: components/ux-1128 ((f1) to (f3) the counts, the same step in the line and the card in the scenes two and three posts, Done; (h) a notice stays on its phone; (i) the line under "1 of 2 places"), math/texts ((f1) the title and the lines of the path), hostile-totality ((f) the step line, the path) |
| 22.20 | adapters/page-address (the push, the back, the pop listener, their failures), components/back-history (the entries kept in step with the views; the browser's Back runs the view's handler; no stale entry), components/App and components/SightScreen and components/ShareSheet (each view, with the fake page's real stack), components/simulation/SimulationShell (off), purity (`history` in the adapter alone) |
| 22.21 | components/ways-back (the table: pages with the round Back first, sheets with the outline Close in the foot row, the decisions unchanged, the device Sight screen's exception), components/SightScreen, components/ShareSheet |
| 22.22 | App (`scrollerSides`; `main` carries the margin and the padding; the phone's Sight route keeps no padding; the column and the tab bar stay) |
| 22.23 | components/SmokeScreen.first-view (the card under the result, its line, the sheet it opens, gone once shared, the cases where it is not shown, a set-aside sighting never offered) |
| 22.24 | components/SmokeScreen.first-view (neither the schematic nor the send with every sighting received; kept with one of this phone's) |
| 22.25 | components/simulation/received-only-smoke.integration (the dead end of the reviewers; "Sight it from here"; the step line; Done after sighting from here) |
| 22.26 | components/SightingsScreen.statement (all set aside; nothing listed; some used) |
| 22.27 | components/simulation/double-tap.integration ("The same smoke" then the control under it; a row's Share then "What leaves this phone"; no guard), skeleton-ui components/tap-guard |
| 21.8 | components/simulation/sight-first-screen (rewritten), components/SmokeScreen.first-view, components/ShareSheet, components/InboxSheet, components/SightScreen, components/flow-next-step, components/look |

The judges' list part 5 (2026-12-01, task group 30) added criteria 4.14 to 4.21, 10.13, 10.14, 14.12, 17.11, 18.9 and 22.25 to 22.27, with the rows above; `ux-1128` (22.19 (h)) was kept as it was. The other tests that changed were changed because the requirement did: `math/incident/apply-action` and `incident-state.property` (4.14), `components/ShareSheet` and `components/store` (10.13).

The reviewers' flow audit (2026-12-02, task group 31):

| Requirement | Tests |
|---|---|
| 3.11 | components/SightScreen.zoom (the control, the scaled image and the fixed crosshair, the same bearing at 1× and 4×, 1× on a new screen), components/simulation/zoom.integration (the same in the Simulator, a Mark at 4×, the reset), skeleton-ui math/image-layout.zoom.property (P-12.12) |
| 10.3 (2026-12-02) | components/store.waiting (a link, then a reload; Ignore; Add; Delete everything; a code that does not decode; no keeper), adapters/session-keeper |
| 17.12 | components/simulation/simulator-keeps-work.integration (the work, the scene and the post, the Inbox, the clock, a new scene, a record that cannot be read), components/Root (the switch of mode), math/incident/storage-format.kind |
| 17.13, 22.20 (f) | components/simulation/simulator-history.integration (one entry for a view, the Back, a change of phone, the first view of the Smoke tab) |
| 22.20 (g) | components/App.back-views (g1 to g6), components/simulation/simulator-history.integration (the same in the Simulator), skeleton-ui components/back-history (a popstate on a fragment) |
| 22.21 (c) | components/App.back-views (Cancel and Back are the same) |

The reviewers' flow audit (2026-12-02, task group 31) added the rows above. `App.test.tsx` changed three tests of 22.20 because the requirement did (a tab is a view; Close on the Share sheet returns to a tab that has its own entry).

## The field test of 2026-12-01 (task group 32, 2026-12-02)

| Criterion | Tests (relative to `apps/vigia/src`, without `.test`) |
|---|---|
| 3.12 | components/SightScreen.compass-check (the card before Start, Done, kept for the page session, never in the Simulator, "compass not checked" then "compass checked"), skeleton-ui components/SightingScreen.compass-check |
| 4.22 | math/fix/sight-from-here (the field case, both sides, the 200 m limit, a position that cannot be used), components/SmokeScreen.first-view (the line with the position known and unknown), hostile-totality.property |
| 4.23 | components/InboxSheet.notices (`browser-note` under the line "Taken …") |
| 6.13 | math/assessment/crossing-behind (forward, the field case with 176.9° and 143.4° or 146.0°, near parallel, one place, the swap), math/assessment/crossing-behind.property (P-6.13), math/assessment/assess (the verdict through `assess`) |
| 6.14 | math/assessment/statements (the sentence; no "different place"), components/SmokeScreen (the sentence, none of the three words that blame the place) |
| 6.15 | components/SmokeScreen.first-view (the line before the coordinates; the caption; absent with good geometry) |
| 6.16 | math/assessment/places, math/assessment/places.property (P-6.16), math/texts (the caption), components/SmokeScreen.first-view |
| 6.17 | math/assessment/places (44°, the limit `3 · hypot(σ₁, σ₂)`, across north, two places), math/assessment/places.property (P-6.17), components/SmokeScreen.first-view |
| 6.18 | components/SmokeScreen.first-view (the line with repeats, none without) |
| 10.15 | components/ShareSheet ("Handed to the app you chose: check that it arrived."; "Copied.") |
| 15.10 | math/privacy-table (`plainText`), components/PrivacyPage (no label of the specs on the page) |
| 19.5 | math/assessment/crossing-behind (the limit is Core's `POOR_GEOMETRY_CROSSING_RAD`) |
| 19.6 | defaults (19 constants, `PLACE_FLOOR_M` with its unit and basis), math/assessment/places |
| 22.28 | math/texts (the caption), components/SmokeScreen.first-view |
| 22.29 | components/build-version, components/SmokeScreen |
