# Requirement coverage — skeleton-ui

Generated at checkpoint 26, again after the corrections of D29 and D30, and extended by hand for task group 27 (criteria 15.14 to 15.17 and 17.13 to 17.15) and task group 29 (13.13, 13.14, 15.18, 18.11), checked against the test files with the same rule, from the test files: a criterion is listed against every test file that
cites it (`Req N.M`, lists, ranges and a whole requirement `Req N`) or names its property
(`P-N.M`). File names are relative to `skeleton/ui/src` (or `playground/`), without `.test`.
Criteria no test cites by number are listed with what covers them.

| Criterion | Covered by |
|---|---|
| 1.1 | purity |
| 1.2 | purity |
| 1.3 | purity |
| 1.4 | adapters/map/maplibre-loader, purity |
| 1.5 | purity |
| 1.6 | purity |
| 1.7 | purity |
| 1.8 | purity |
| 1.9 | purity |
| 1.10 | math/degrees, purity |
| 2.1 | math/hostile-map-scene.property, math/hostile.property |
| 2.2 | math/messages, reasons |
| 2.3 | reasons |
| 2.4 | reasons |
| 2.5 | *not cited:* step.property (P-8.12: every carried failure is in `failure` or the Notice), components/FailureNotice, adapters/camera (failures reach the `onEnded` listeners), components/MapView (adapter failures shown) |
| 2.6 | math/hostile-map-scene.property, math/hostile.property, math/panel/panel-bounds, math/session/step |
| 3.1 | *not cited:* messages (completeness against `UI_REASONS`), components/FailureNotice (one test per UI reason) |
| 3.2 | math/messages |
| 3.3 | math/messages, math/messages.property |
| 3.4 | math/messages, math/session/step |
| 3.5 | math/messages |
| 3.6 | components/FailureNotice |
| 3.7 | math/messages |
| 3.8 | math/display-format |
| 3.9 | math/display-format, math/display-format.property |
| 3.10 | math/display-format, math/display-format.property |
| 3.11 | math/messages, math/messages.property |
| 4.1 | math/camera-calibration, math/camera-calibration.property |
| 4.2 | *not cited:* camera-calibration ("has no default"), defaults (Req 19.3), playground/Playground.integration (`calibration_missing` before the values are applied) |
| 4.3 | math/camera-calibration, math/image-geometry |
| 4.4 | math/image-geometry |
| 4.5 | math/image-geometry |
| 4.6 | math/camera-calibration.property |
| 4.7 | math/camera-calibration.property |
| 5.1 | math/image-layout |
| 5.2 | math/image-geometry, math/image-geometry.property, math/scene/limits, math/scene/scene.property |
| 5.3 | math/image-geometry |
| 5.4 | components/MarkRing, math/image-geometry |
| 5.5 | math/image-geometry |
| 5.6 | *not cited:* by construction: `pointToRayOffset(layout, calibration, point)` takes no sample and no Screen angle; review only |
| 5.7 | math/image-geometry.property |
| 5.8 | math/image-geometry, math/image-geometry.property |
| 5.9 | math/image-geometry.property |
| 5.10 | math/image-geometry.property |
| 5.11 | math/image-geometry.property |
| 5.12 | math/image-geometry.property |
| 5.13 | math/image-geometry.property |
| 5.14 | math/image-geometry.property |
| 5.15 | math/image-geometry.property |
| 5.16 | *not cited:* step.property (P-8.11: every run twice, deep-equal), purity (no clock, randomness or I/O in the Math layer) |
| 6.1 | math/ray-uncertainty |
| 6.2 | math/ray-uncertainty |
| 6.3 | *not cited:* capture (the Mark and its Image angular sigma in the captured result), components/CaptureSummary ("Lens and tap ±…") |
| 6.4 | math/ray-uncertainty.property |
| 6.5 | math/ray-uncertainty.property |
| 6.6 | math/ray-uncertainty |
| 7.1 | adapters/camera/camera-adapter |
| 7.2 | adapters/camera/camera-adapter |
| 7.3 | adapters/camera/camera-adapter |
| 7.4 | adapters/camera/camera-adapter |
| 7.5 | adapters/camera/camera-adapter |
| 7.6 | adapters/camera/camera-adapter |
| 7.7 | adapters/camera/camera-adapter |
| 7.8 | adapters/camera/camera-adapter |
| 7.9 | adapters/camera/camera-adapter |
| 7.10 | adapters/camera/camera-adapter |
| 7.11 | *not cited:* adapters/camera/camera-adapter (50 example tests against `FakeCameraSurface`, by criterion 7.1 to 7.10) |
| 8.1 | *not cited:* step.property (P-8.11 on deep-frozen states), purity |
| 8.2 | *not cited:* the `SessionEvent` type, and step (every event kind in the table-driven transition tests) |
| 8.3 | components/SightingScreen, components/session-driver, math/session/step, math/session/step.property |
| 8.4 | math/session/step, math/session/step.property |
| 8.5 | math/session/step |
| 8.6 | math/session/step |
| 8.7 | math/session/step, math/session/notice-lifetime (2026-12-01: a failed sample's Notice is marked and cleared by the next accepted sample; the Notices of a refused action, a Position fix, a Declination and a late permission result are not), math/session/notice-lifetime.property (P-8.17) |
| 8.8 | math/session/step |
| 8.9 | math/session/step.property |
| 8.10 | math/session/step.property |
| 8.11 | math/session/step.property |
| 8.12 | math/session/step, math/session/step.property |
| 8.13 | components/session-driver, math/session/step |
| 8.14 | math/session/step, math/session/yaw-loss.property |
| 8.15 | math/session/step, math/session/yaw-loss.property |
| 8.16 | math/session/freeze.property, math/session/step.property, math/session/yaw-loss, math/session/yaw-loss.property |
| 8.17 | math/session/notice-lifetime.property (P-8.17), math/session/notice-lifetime |
| 9.1 | components/Readout |
| 9.2 | math/session/readout |
| 9.3 | math/session/readout |
| 9.4 | math/session/readout |
| 9.5 | math/session/readout |
| 9.6 | math/session/readout |
| 9.7 | components/session-driver |
| 9.8 | components/session-driver |
| 9.9 | math/session/readout.property |
| 9.10 | math/session/readout.property |
| 9.11 | math/session/readout.property |
| 9.12 | components/session-driver |
| 10.1 | math/session/capture, math/session/freeze.property |
| 10.2 | math/session/capture |
| 10.3 | math/session/capture, math/session/step |
| 10.4 | components/CameraImage |
| 10.5 | math/session/capture |
| 10.6 | math/session/capture |
| 10.7 | math/session/capture |
| 10.8 | math/session/step.property, math/session/yaw-loss |
| 10.9 | math/session/freeze.property |
| 10.10 | math/session/freeze.property |
| 11.1 | components/KnownAzimuthForm, math/session/capture, math/session/step.property |
| 11.2 | *not cited:* readout ("Relative frame, no valid Yaw reference: relative"), components/YawStatusBar (`none`), components/SightingScreen ("says north is not set") |
| 11.3 | math/session/yaw-status |
| 11.4 | components/SightingScreen, components/YawStatusBar |
| 11.5 | math/session/capture |
| 11.6 | math/session/capture |
| 11.7 | math/session/yaw-status, math/session/yaw-status.property |
| 11.8 | math/session/yaw-status.property |
| 11.9 | components/SightingScreen, math/session/step, math/session/yaw-loss, math/session/yaw-loss.property |
| 11.10 | components/SightingScreen.north-expiry (the warning with the age, in Instrument and Mira; not while young, not frozen; Freeze stays primary) |
| 11.11 | components/SightingScreen.north-expiry (a stale north: "Set north from the compass" is primary on the Absolute frame, and acts) |
| 12.1 | math/session/capture |
| 12.2 | math/session/capture |
| 12.3 | math/session/capture |
| 12.4 | math/session/capture |
| 12.5 | math/session/capture |
| 12.6 | components/CaptureSummary, math/session/capture, math/session/capture-details, math/session/capture-details.property |
| 12.7 | math/session/capture |
| 12.8 | math/session/capture, math/session/capture-details.property, math/session/freeze.property |
| 12.9 | math/session/capture, math/session/step.property |
| 12.10 | math/session/capture, math/session/freeze.property |
| 12.11 | math/session/capture (north before a stale or coarse position; the position alone and north alone unchanged) |
| 13.1 | components/Reticle |
| 13.2 | components/theme, components/theme/palette (every pair of every theme), math/contrast, math/map/map-style |
| 13.3 | components/MarkRing |
| 13.4 | components/Readout (the readout cards: numeral 32, the words 20), components/StatusCard (the headline 20, the instruction 16), components/SightingScreen, components/theme (the two stacks, the sizes and the palette typed in the test) |
| 13.5 | components/CaptureSummary, math/session/capture-details, math/session/capture-details.property |
| 13.6 | components/CaptureSummary, components/FixSummary, components/MapView |
| 13.7 | components/ControlBar |
| 13.8 | components/ImageSurface |
| 13.9 | components/SightingScreen |
| 13.10 | math/contrast, math/contrast.property |
| 13.11 | components/theme |
| 13.12 | components/ControlBar, components/MarkRing, components/Reticle |
| 13.13 | components/SightingScreen.layout (the flow, the screen's height, the image's own height, the order around the control bar, the Simulator panel's wrapper), components/ControlBar (the bar is not sticky); overlap at 360, 390 and 430 px is checked by the lead in a real browser |
| 13.14 | components/SightingScreen.layout (a refused Freeze and a refused Capture after a lost north, shown directly above the bar; the Message cleared by the next action; the compass control primary on the Relative frame without a valid north) |
| 13.15 | components/SightingScreen.docked (the column, the bar last, the current action in every state, the text part and its cap, the image's floor, the slots), components/SightingScreen.docked-budget (the arithmetic at 390 × 664 and 375 × 667) |
| 13.16 | components/Readout (compact), components/CaptureSummary (compact), components/YawStatusBar (lineOnly), components/SightingScreen.docked-parts |
| 13.17 | components/SightingScreen.docked-parts (the hint; a tap with no calibration), components/DeviceSighting, playground/Playground.integration |
| 13.18 | components/SightingScreen.docked-parts ("Other ways to set north") |
| 13.18 (amended 2026-11-29) | components/SightingScreen.docked-parts (the round Back, first, named "Back", the chevron alone) |
| 13.19 | the tests of 13.15 to 13.18, which check structure; Device check 11 holds the pixels |
| 13.20 | components/SightingScreen.action-host (the action in the host in each state, the handlers, "Back to live" kept in the bar, nothing in `captured`, `null` and an absent host, Mira's pill and no empty bar) |
| 13.21 | components/tap-guard (the window to the millisecond; a new mark starts it again; a window or a clock that is not a number never blocks; an ignored tap reaches nothing, inside or outside; no guard; the same key marks nothing) |
| 14.1 | math/map/map-geometry |
| 14.2 | math/map/map-geometry |
| 14.3 | math/map/map-geometry |
| 14.4 | math/map/map-geometry |
| 14.5 | math/map/map-geometry |
| 14.6 | math/map/map-geometry |
| 14.7 | math/map/map-geometry, math/map/map-geometry.property |
| 14.8 | math/map/map-geometry.property |
| 14.9 | math/map/map-geometry.property |
| 14.10 | math/map/map-geometry.property |
| 14.11 | math/map/map-geometry.property |
| 14.12 | math/map/map-geometry.property |
| 14.13 | math/map/map-geometry.property |
| 14.14 | math/map/map-geometry |
| 15.1 | adapters/map/map-adapter, adapters/map/maplibre-loader, adapters/map/maplibre-loader-adapt |
| 15.2 | adapters/map/map-adapter, math/map/map-style |
| 15.3 | adapters/map/map-adapter |
| 15.4 | math/map/map-style |
| 15.5 | adapters/map/map-adapter (with a Fix the fit holds the observers and the ellipse, D34), components/MapView (the fit's result shown, the height) |
| 15.6 | adapters/map/map-adapter |
| 15.7 | math/map/map-style (the ellipse seen over the lines, the small Fix dot, D34) |
| 15.8 | adapters/map/map-adapter |
| 15.9 | adapters/map/map-adapter, math/map/map-style |
| 15.10 | adapters/map/map-adapter |
| 15.11 | adapters/map/map-adapter.property |
| 15.12 | adapters/map/map-adapter.property |
| 15.13 | *not cited:* adapters/map/map-adapter (example tests against `FakeMapLibre`, by criterion 15.1 to 15.10) |
| 15.14 | math/map/app-feature, adapters/map/app-feature.property (P-15.18), adapters/map/map-adapter.layers, adapters/map/map-adapter, components/MapView, math/map/app-layer, math/map/app-layer.property (P-15.15) |
| 15.15 | adapters/map/map-adapter.layers, adapters/map/map-adapter.property (P-15.17), math/map/app-layer, math/map/app-layer.property (P-15.15) |
| 15.16 | adapters/map/map-adapter.layers, adapters/map/map-adapter.property (P-15.17), math/map/map-style |
| 15.17 | adapters/map/map-adapter.property (P-15.17, with P-15.11 and P-15.12 on the same sequences), components/MapView |
| 15.18 | adapters/map/maplibre-loader-adapt (the worker's address given before any map; worker failure to `unavailable`), adapters/map/maplibre-loader-worker (no `setWorkerUrl`: `map_unavailable`), adapters/map/map-adapter (`map_unavailable` once, never `tiles_unavailable`), components/MapView (the Message kept), math/messages (its wording), playground/build-output (the worker emitted unchanged, referred to by a relative address) |
| 15.19 | adapters/map/map-adapter (the scale control, once, with or without tiles; a throw does not fail the map), adapters/map/maplibre-loader-adapt (the library's ScaleControl, metric, through addControl) |
| 16.1 | math/scene/scene |
| 16.2 | math/scene/scene |
| 16.3 | math/scene/end-to-end.property, math/scene/scene, math/scene/scene.property |
| 16.4 | math/scene/scene, purity |
| 16.5 | components/SceneImage |
| 16.6 | components/SceneImage |
| 16.7 | math/scene/limits, math/scene/scene.property |
| 16.8 | math/scene/end-to-end.property, math/scene/limits |
| 16.9 | math/scene/scene, math/scene/scene.property |
| 16.10 | math/scene/scene.property |
| 16.11 | math/scene/scene |
| 17.1 | components/catalogue-scenes |
| 17.2 | components/catalogue-scenes |
| 17.3 | components/catalogue-scenes |
| 17.4 | components/SimulatorPanel, components/SimulatorPanel.compact (the compact presentation, Start that plays, the Station chosen by the app, D34), math/panel/panel-state; since 2026-11-28 the Scene chooser inside the disclosure and `sceneNote`) |
| 17.5 | components/SimulatorPanel, math/hostile-map-scene.property, math/panel/panel-bounds, math/panel/panel-state |
| 17.6 | components/SimulatorPanel, components/SimulatorPanel.failure |
| 17.7 | components/SimulatorPanel |
| 17.8 | math/panel/panel-state.property |
| 17.9 | *not cited:* components/SimulatorPanel, components/SimulatorPanel.failure (criteria 17.4 to 17.7, 17.10, 17.11), components/catalogue-scenes (17.2, 17.3, one per scene) |
| 17.10 | components/ImageSurface, components/SimulatorPanel, math/scene/scene |
| 17.11 | components/ImageSurface, components/SimulatorPanel |
| 17.12 | math/scene/scene.property |
| 17.13 | math/scene/script-for-station, math/hostile-map-scene.property (P-2.6) |
| 17.14 | math/scene/catalogue-regression (against `fixtures/catalogue-before-task-27.json`) |
| 17.15 | math/scene/script-for-station, math/scene/script-for-station.property (P-17.15) |
| 17.16 | components/SimulatorPanel.compact ("Take another" with none; the control instead, pressed, calls the application and not the session; not in the other states) |
| 18.1 | *not cited:* purity (the fixed file list; index.ts exports nothing from `playground`), `build:playground` at checkpoint 26 |
| 18.2 | playground/Playground.integration |
| 18.3 | playground/Playground.integration |
| 18.4 | components/FixSummary, components/KnownAzimuthForm, playground/Playground.integration |
| 18.5 | *not cited:* `playground/main.tsx` reads the two variables; adapters/map/map-adapter ("no Tile source": no raster source, no request); playground/Playground.integration runs with `tiles: null` |
| 18.6 | math/panel/panel-state |
| 18.7 | purity |
| 18.8 | *not cited:* playground/Playground.integration (every alert equals a `messageFor` text) |
| 18.9 | playground/Playground.integration |
| 18.10 | components/DeviceSighting (the `kind` tests of task group 32: an altitude Session, the capture equal to Sensors' `captureAltitude`, no `startPosition`; no `kind` gives a bearing Session), playground/Playground.integration (the Playground's device-mode tests, unchanged) |
| 18.11 | playground/Playground.integration (device mode: the sighting screen first, the calibration form after it in a closed `details`; simulator mode unchanged) |
| 18.12 | playground/Playground.integration (the title, the two sentences, the instruction in Simulator mode only and above the Simulator block, the import line of each block), site-page |
| 18.13 | playground/Playground.integration (`?mode=simulator` with the device event; the other addresses, a query that is not the mode, the fragment) |
| 19.1 | defaults, math/session/parameters |
| 19.2 | math/session/parameters |
| 19.3 | math/session/parameters |
| 19.4 | math/session/parameters, math/session/step, math/session/yaw-loss.property |
| 19.5 | defaults |
| 19.6 | defaults (the test of the two constants) |
| 20.1 | purity |
| 20.2 | *not cited:* purity (exactly the five runtime dependencies); the justifications are in design §3 |
| 20.3 | *not cited:* purity (the dependency list is exact, six packages since Req 20.7); review |
| 20.4 | purity |
| 20.5 | purity |
| 20.6 | *not cited:* design §3 records each publication date; checked by hand at each install (tasks 1.2 to 1.4); not testable |
| 21.1 | *not cited:* every `*.property.test.ts` (each names its property and requirements); the count check of checkpoint 26 |
| 21.2 | *not cited:* every `components/*.test.tsx` and playground/Playground.integration (jsdom, Simulator, `FakeTimer`, `FakeCameraSurface`, `FakeMapLibre`) |
| 21.3 | *not cited:* adapters/camera/camera-adapter, adapters/map/map-adapter, adapters/map/map-adapter.property |
| 21.4 | components/FailureNotice, components/session-driver, math/session/step |
| 21.5 | *not cited:* messages (completeness), step.property (P-8.10) |
| 21.6 | *not cited:* the kept counterexamples: scene (P-16.9 horizon), components/MarkRing (the Mark at the corner, found by the Playground test) |
| 21.7 | *not cited:* `package.json` scripts (`vitest run`, no watch); no task runs `dev` |
| 13.11 | components/theme/palette (each pair at its threshold, every theme), components/theme.test (Instrument's pairs) |
| 13.13 | components/SightingScreen.layout, components/SightingScreen.docked (the brackets are the only other thing out of the flow, inside the image or the idle frame) |
| 20.7 | purity (six runtime packages), components/Icon (every name exists in the installed package), components/icon-use (lucide-react imported by Icon.tsx alone) |
| 22.1 | components/theme/themes (three themes, every role, no theme known to a component: the literal scan) |
| 22.2 | components/theme/themes (the roles, Instrument's values typed, the constant roles equal), components/theme.test (the aliases) |
| 22.3 | components/theme/palette (text 7, icons and outlines 3, the gradients' ends, a role without a pair fails) |
| 22.4 | components/theme/apply-theme, components/theme/theme-change (redraw on a change; the map needs none), components/theme/var-in-jsdom (the spike) |
| 22.5 | components/theme/colour-scheme |
| 22.6 | components/theme/no-colour-literals |
| 22.7 | components/theme/themes (shapes, gradients, the three flags) |
| 22.8 | components/Icon, components/icon-use |
| 22.9 | components/Disclosure (the chevron of each state; every details of the package through it), components/SightingScreen.docked-parts (the chevron-right of "Other ways", the chevron-left of Back) |
| 22.10 | components/ImageSurface (the radius and the four brackets) |
| 22.11 | components/Readout (two cards), components/SightingScreen.docked-budget (their heights) |
| 22.12 | components/CaptureSummary (sigmaText) |
| 22.13 | components/StatusCard (Field, Field night, Instrument; FailureNotice and YawStatusBar through it) |
| 22.14 | playground/theme-entry, the Nonius suite unchanged (task 35.8); since 2026-11-28 Nonius's theme-entry applies Mira (Nonius Req 16.1) |
| 22.15 | components/SightingScreen.idle-image |
| 22.16 | components/theme/themes (Mira's colours, shapes, fonts, flags and map), components/theme/palette (Mira's pairs at 7), components/theme/apply-theme, components/theme (the stacks as `var()` with the system's as fallback), components/ControlBar, components/Disclosure, components/StatusCard (the tile radius, the control's fill and edge) |
| 22.17 | components/dial (the lens and its ring, the crosshair, no brackets, the numeral and caption, Details and the tiles, the Frozen badge, the bar's round Back; the lens's size), components/Icon, components/icon-use (an icon alone only with a name), math/dial.property (P-22.2, the lens's side); the status card at `15` and `13` and the sizes are by the same files, the reserves by Vigia's sight-first-screen |
| 22.18 | components/dial ((a) the bezel turned, still, no north; (b) the flow layout in Mira), math/dial.property (P-22.1, the bezel's turn and its north tick), components/SceneImage ((c) the landscape, the plume, the label; the dark sky unchanged in Field) |
| 22.19 | site-page ((b) Mira's colours, (c) the two links of each card and which is primary by pointer, the two cards' words, the skeleton card, the fonts as data, fluid width by structure; the page's drawing and the sizes of its text are Device check 12), nonius theme-entry and fix-mira ((a) Nonius in Mira) |
| 22.20 | components/mira-text-parts (size and background of the four parts under Mira and under Instrument) |
| 23.1 | components/back-history (the hook and provider), adapters/page/page-history (the Page adapter), index |
| 23.2 | components/back-history (one entry for each view; the newest handler on the user's Back; the app's own pops run none; a close and an open in one step) |
| 23.3 | components/back-history (a deferred back; a refused push; a throwing handler; no provider), adapters/page/page-history (false on a refusal) |
| 23.4 | components/back-history (dispose) |
| 23.5 | components/back-history, adapters/page/page-history |

| 12.12 | math/image-layout.zoom (by hand; fails without the zoom in the layout), math/image-layout.zoom.property (P-12.12), math/image-layout (the factor, refused when not positive), components/ImageSurface (the scale, the layout at the zoom for a tap), components/SightingScreen (the control, its name, the cycle, not a Mark, kept through Freeze, 1× on a new screen), components/DeviceSighting (the same bearing), components/SimulatorPanel (`zoomControl`, `zoomResetKey`) |
| 23.6 | components/back-history (a popstate that lands on a fragment is not the user's Back; a page with no `fragment()` is as it was) |
| 23.7 | components/Disclosure (`onOpenChange`; the initial state is not reported; a followed `open` prop) |

| 13.22 | components/SightingScreen.compass-check (the card with Done and "Other ways to set north"; absent without `compassCheck`, live and for an altitude Session; Other ways opens its view when the camera is live), purity |
| 13.23 | components/SightingScreen.compass-check ("compass not checked", "compass checked", none without `compassCheck`, none for an altitude; "declination applied" after a change seen, not for a screen opened with a true north) |
