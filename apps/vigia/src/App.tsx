// The App (design §9 navigation, D15; Req 1.5, 1.10, 10.3, 17.1, 17.4): the four tabs, the Sight
// screen and the sheets, the Simulation banner, and the Overlays. It is the only importer of
// `./overlays` (the cut build replaces that module by `./overlays-empty`).
//
// The layout is one column the height of the screen: the banner, then the screen, which scrolls,
// then the tab bar, so that the tabs stay under the thumb with no fixed layer over anything
// (skeleton-ui Req 13.13, 18.11). The tabs are hidden on the Sight screen and in a sheet. A sheet
// replaces the screen in the page's flow rather than covering it.
//
// Task group 21 (design §9, note of 2026-11-20): between the part that scrolls and the tab bar is
// the row of the screen's primary action (`PrimaryAction`), so that it is under the thumb however
// long the screen is; in Simulation mode the bar of the phone in hand is under the banner on every
// screen, and the first screen gives the reviewer's path while this phone has sighted nothing.

import {
  BODY_FONT_STACK,
  COLOURS,
  TapGuardProvider,
  useMarkView,
  type BackPage,
  type TapGuard,
} from '@alidade/ui';
import { Fragment, useEffect, useRef, useState } from 'react';
import { BackHistoryProvider, useBackViews, type BackView } from './components/back-history';
import { SENT_BACK_TEXT, SIM_HERE_LINE, SIM_MOVE_LINE } from './math/texts';
import { EmergencyScreen } from './components/EmergencyScreen';
import {
  EnvironmentProvider,
  useEnvironment,
  type VigiaEnvironment,
  type VigiaMode,
} from './components/environment';
import { InboxSheet } from './components/InboxSheet';
import { LOOK } from './components/look';
import { MapScreen } from './components/MapScreen';
import { PrivacyPage } from './components/PrivacyPage';
import { ShareSheet } from './components/ShareSheet';
import { SightingsScreen } from './components/SightingsScreen';
import { SightScreen } from './components/SightScreen';
import { SimulationBanner } from './components/SimulationBanner';
import { SmokeScreen } from './components/SmokeScreen';
import {
  StoreProvider,
  useStore,
  useVigia,
  type VigiaSnapshot,
  type VigiaStore,
} from './components/store';
import { TabBar, type TabId } from './components/TabBar';
import { Header } from './components/art/Header';
import { HeaderProvider, type HeaderSpec } from './components/header-context';
import { PhoneInHandBar, type PhoneInHand } from './components/PhoneInHandBar';
import { PrimaryRowProvider } from './components/PrimaryAction';
import { ReviewerPath } from './components/ReviewerPath';
import { OVERLAYS } from './overlays';
import { useOverlaySlot } from './overlays/shared/components/OverlayPanel';

/** The App's column at most (Mira's design is drawn at 390; a large phone is 430). */
export const APP_MAX_WIDTH_PX = 480;

/**
 * The sides of `main`, the page's one scroller (2026-12-01, the judges' list part 3). The column is
 * `APP_MAX_WIDTH_PX` wide and in the middle, so that a wheel over the margins of a laptop used to
 * scroll nothing. `main` reaches both edges of the page by a margin of `50% - 50vw` (`50%` is half
 * the column), and a padding of `50vw - 50% + sidePx` puts its content back in the column with the
 * page margin. The header, the banners, the primary row and the tab bar stay in the column, where
 * they were; at the width of the column and under it both are `0` and `sidePx`.
 */
export function scrollerSides(sidePx: number): {
  readonly marginLeft: string;
  readonly marginRight: string;
  readonly paddingLeft: string;
  readonly paddingRight: string;
} {
  const padding = `calc(50vw - 50% + ${sidePx}px)`;
  return {
    marginLeft: 'calc(50% - 50vw)',
    marginRight: 'calc(50% - 50vw)',
    paddingLeft: padding,
    paddingRight: padding,
  };
}

export interface AppProps {
  readonly environment: VigiaEnvironment;
  readonly store: VigiaStore;
  /** From Sensors' `browserEnvironment()`: the mode control is shown only then (Req 17.1). */
  readonly hasDeviceOrientation: boolean;
  readonly onModeChange?: (mode: VigiaMode) => void;
  /** In Simulation mode: which simulated phone is in hand, and the control that changes it. */
  readonly phoneInHand?: PhoneInHand;
  /**
   * What the screens' own state belongs to (Req 17.11, 2026-12-01): in the Simulator one phone of
   * one scene. When it changes, every screen is mounted again, with none of the state the others
   * had: a pending capture, an open confirmation, a copied text. The route is kept (the Sight
   * screen stays), but not a sheet of another phone.
   */
  readonly scopeKey?: string;
  /**
   * Ignores the tap that follows a change of view by a moment (Req 22.27, 2026-12-01). None: every
   * tap is taken, as in the tests of the screens.
   */
  readonly tapGuard?: TapGuard;
  /**
   * The history entries the views use (Req 22.20 (f), 2026-12-02): in the Simulator the page's own,
   * which the shell hands in, while each simulated phone's page has none. Without it the
   * environment's page is used.
   */
  readonly backPage?: BackPage;
}

type Route =
  | {
      readonly kind: 'tab';
      readonly tab: TabId;
      /** The Smoke screen right after a capture: "Sighting saved" and "Send this sighting" (Req 4.11). */
      readonly saved?: string;
      /** The Smoke screen right after a join, an add or a new smoke: its one line (Req 4.12). */
      readonly line?: string;
      /**
       * The phone of the Simulator where `saved` and `line` happened: a notice belongs to the
       * phone where it happened and is not shown on another (Req 22.19 (h)).
       */
      readonly at?: string;
      /**
       * The smoke that was open when `saved` and `line` were made (`null`: none): they belong to
       * it and go when the open smoke changes (Req 4.18, 2026-12-01).
       */
      readonly for?: string | null;
    }
  | {
      readonly kind: 'sight';
      /** The tab the Sight screen was opened from: Back returns to it (Req 22.20 (g4)). */
      readonly back?: TabId;
    }
  | {
      readonly kind: 'share';
      readonly sightingId: string;
      readonly back: TabId;
      /** The sighting's shares when the sheet opened (`shareMark`): Close compares. */
      readonly mark: string;
    }
  | { readonly kind: 'inbox'; readonly back: TabId }
  | {
      readonly kind: 'privacy';
      readonly back: Exclude<Route, { readonly kind: 'privacy' }>;
    };

function ModeControl({
  mode,
  onModeChange,
}: {
  readonly mode: VigiaMode;
  readonly onModeChange: (mode: VigiaMode) => void;
}) {
  const option = (which: VigiaMode, label: string) => (
    <button
      type="button"
      aria-pressed={mode === which}
      onClick={() => {
        if (mode !== which) onModeChange(which);
      }}
      style={{
        ...LOOK.button,
        flex: '1 1 0',
        ...(mode === which
          ? { border: 'none', background: COLOURS.ink, color: COLOURS.panel, fontWeight: 800 }
          : {}),
      }}
    >
      {label}
    </button>
  );
  return (
    <div
      data-testid="mode-control"
      role="group"
      aria-label="Where the sightings come from"
      style={LOOK.stack}
    >
      <p style={LOOK.dim}>Where the sightings come from</p>
      <div style={LOOK.controls}>
        {option('device', 'This phone')}
        {option('simulation', 'Simulator')}
      </div>
    </div>
  );
}

/**
 * The header of a route (Req 22.2 as amended 2026-11-27): Mira's row of the mark and the pill on
 * the four tabs; none on the Sight screen and on the views opened from a tab, which say what they
 * are in their own title.
 */
function headerFor(route: Route): HeaderSpec {
  return route.kind === 'tab' ? { variant: 'full' } : { variant: 'none' };
}

/**
 * What a sighting's share records are now, as a string to compare: their count and the time of the
 * last. The "Sent it?" line is shown only when it changed while the sheet was open (2026-11-28, both
 * reviewers: opening and closing the sheet sent nothing).
 */
function shareMark(state: VigiaSnapshot['state'], sightingId: string): string {
  for (const incident of state.incidents) {
    const entry = incident.entries.find((e) => e.sighting.sightingId === sightingId);
    if (entry !== undefined) {
      const last = entry.shared[entry.shared.length - 1];
      return `${entry.shared.length}:${last?.atUtcMs ?? ''}:${last?.channel ?? ''}`;
    }
  }
  return '';
}

const SMOKE_TAB: Route = { kind: 'tab', tab: 'smoke' };

/** The views that are sheets of one phone: another phone does not inherit them (Req 17.11). */
function isSheet(route: Route): boolean {
  return route.kind === 'share' || route.kind === 'inbox' || route.kind === 'privacy';
}

function Shell({
  hasDeviceOrientation,
  onModeChange,
  phoneInHand,
  scopeKey,
}: Omit<AppProps, 'environment' | 'store'>) {
  const environment = useEnvironment();
  const store = useStore();
  const snapshot = useVigia();
  const station = phoneInHand?.stationId ?? '';
  const [routeState, setRouteState] = useState<Route>(SMOKE_TAB);
  // The phone the route was made for. A route is given the phone it opens on (`setRoute(r, id)`),
  // the phone in hand otherwise; a sheet made for another phone is not shown on this one.
  const [routeFor, setRouteFor] = useState(station);
  const route: Route = routeFor !== station && isSheet(routeState) ? SMOKE_TAB : routeState;
  const setRoute = (next: Route, forStation: string = station): void => {
    setRouteState(next);
    setRouteFor(forStation);
  };
  useEffect(() => {
    if (routeFor === station) return;
    setRouteState((r) => (isSheet(r) ? SMOKE_TAB : r));
    setRouteFor(station);
  }, [routeFor, station]);
  const openIncidentId = snapshot.state.openIncidentId;
  // The view a tap lands on: the second tap of a double tap is ignored for a moment after it
  // changes (Req 22.27).
  useMarkView(
    route.kind === 'tab'
      ? `tab:${route.tab}`
      : route.kind === 'share'
        ? `share:${route.sightingId}`
        : route.kind,
  );
  // What a notice was made for: the smoke open now (read from the store, which is current when a
  // handler runs, as the render's snapshot may not be).
  const openNow = (): string | null => store.getSnapshot().state.openIncidentId;
  const seenArrivals = useRef(0);
  const main = useRef<HTMLElement | null>(null);
  const [primaryRow, setPrimaryRow] = useState<HTMLDivElement | null>(null);
  const slot = useOverlaySlot(OVERLAYS, environment, snapshot.open);
  // A view may set the header while it is shown (the question after a capture, the QR view).
  const [headerOverride, setHeaderOverride] = useState<HeaderSpec | null>(null);

  // A code that arrived in the page's address opens the Inbox sheet over the Smoke screen.
  useEffect(() => {
    if (snapshot.linkArrivals > seenArrivals.current) {
      seenArrivals.current = snapshot.linkArrivals;
      setRouteState({ kind: 'inbox', back: 'smoke' });
      setRouteFor(station);
    }
  }, [snapshot.linkArrivals, station]);

  // Every screen opens at its top: the first thing to do is the first thing on it.
  useEffect(() => {
    if (main.current !== null) main.current.scrollTop = 0;
  }, [route]);

  // A notice belongs to the smoke it was made for: when another smoke is open on the phone it was
  // made on, or none, it goes for good, and the screen opens at its top (Req 4.18). A notice of
  // another simulated phone is left alone: it comes back with that phone (Req 22.19 (h)).
  useEffect(() => {
    setRouteState((r) =>
      r.kind === 'tab' &&
      (r.saved !== undefined || r.line !== undefined) &&
      (r.at === undefined || r.at === station) &&
      r.for !== openIncidentId
        ? { kind: 'tab', tab: r.tab }
        : r,
    );
    if (main.current !== null) main.current.scrollTop = 0;
  }, [openIncidentId, station]);

  const toTab = (tab: TabId) => setRoute({ kind: 'tab', tab });
  const singleSighting =
    snapshot.open !== null &&
    snapshot.open.assessment.ok &&
    snapshot.open.assessment.value.used.length === 1 &&
    !(snapshot.open.assessment.value.fix !== null && snapshot.open.assessment.value.fix.ok);
  const currentTab: TabId = route.kind === 'tab' ? route.tab : 'smoke';
  const inbox = () => setRoute({ kind: 'inbox', back: currentTab });
  const privacy = () => {
    if (route.kind !== 'privacy') setRoute({ kind: 'privacy', back: route });
  };

  const post =
    phoneInHand === undefined || environment.mode !== 'simulation'
      ? undefined
      : phoneInHand.stations.find((s) => s.id === phoneInHand.stationId);
  // In the Simulator the second place is the other post, another phone (2026-11-28).
  // The post to go to is the one the shell names, or, when it does not say, the next one; when every
  // other phone has sighted, sending is the next step and the yellow card is "Send this sighting".
  const otherPost =
    post === undefined || phoneInHand === undefined || phoneInHand.nextPost === null
      ? undefined
      : (phoneInHand.nextPost ?? phoneInHand.stations.find((s) => s.id !== phoneInHand.stationId));
  const sendIsNext = post !== undefined && phoneInHand?.nextPost === null;
  // A notice belongs to the phone where it happened (Req 22.19 (h)): the route remembers which.
  const atHere = phoneInHand === undefined ? {} : { at: phoneInHand.stationId };
  const ownsNotice =
    route.kind !== 'tab' ||
    ((route.at === undefined || route.at === phoneInHand?.stationId) &&
      (route.for === undefined || route.for === openIncidentId));
  const move =
    otherPost === undefined || phoneInHand === undefined
      ? undefined
      : otherPost.id === phoneInHand.stationId
        ? {
            title: `Sight it from here, the ${otherPost.name}`,
            line: SIM_HERE_LINE,
            onGo: () => setRoute({ kind: 'sight' }),
          }
        : {
            title: `Sight it from the ${otherPost.name}`,
            line: SIM_MOVE_LINE,
            onGo: () => {
              phoneInHand.onSelect(otherPost.id);
              setRoute({ kind: 'sight' }, otherPost.id);
            },
          };
  const reviewerPath =
    post !== undefined && snapshot.state.incidents.length === 0 ? (
      <ReviewerPath postName={post.name} postCount={phoneInHand?.stations.length ?? 2} />
    ) : null;

  const closeShare = (r: Extract<Route, { readonly kind: 'share' }>): void => {
    // With one sighting and no position, the Smoke screen says what to wait for (Req 22.18),
    // once something was shared while the sheet was open.
    if (
      r.back === 'smoke' &&
      singleSighting &&
      shareMark(snapshot.state, r.sightingId) !== r.mark
    ) {
      setRoute({ kind: 'tab', tab: 'smoke', line: SENT_BACK_TEXT, for: openNow(), ...atHere });
    } else {
      toTab(r.back);
    }
  };
  // The views that the phone's own Back closes (Req 22.20), each with its own control's handler.
  const viewsOf = (r: Route): BackView[] => {
    switch (r.kind) {
      case 'tab':
        // A tab other than Smoke is a view: Back goes to the Smoke tab (Req 22.20 (g5)).
        return r.tab === 'smoke' ? [] : [{ key: `tab:${r.tab}`, onBack: () => toTab('smoke') }];
      case 'sight':
        return [{ key: 'sight', onBack: () => toTab(r.back ?? 'smoke') }];
      case 'share':
        return [{ key: 'share', onBack: () => closeShare(r) }];
      case 'inbox':
        return [{ key: 'inbox', onBack: () => toTab(r.back) }];
      case 'privacy':
        return [...viewsOf(r.back), { key: 'privacy', onBack: () => setRoute(r.back) }];
    }
  };
  useBackViews(viewsOf(route));

  let content;
  if (route.kind === 'sight') {
    content = (
      <SightScreen
        windShown={slot?.windShown ?? false}
        onBack={() => toTab(route.back ?? 'smoke')}
        onAdded={(sightingId, line) =>
          setRoute({
            kind: 'tab',
            tab: 'smoke',
            saved: sightingId,
            ...(line === undefined ? {} : { line }),
            for: openNow(),
            ...atHere,
          })
        }
        {...(hasDeviceOrientation && onModeChange !== undefined
          ? { onTrySimulator: () => onModeChange('simulation') }
          : {})}
      />
    );
  } else if (route.kind === 'share') {
    content = (
      <ShareSheet
        sightingId={route.sightingId}
        onClose={() => closeShare(route)}
        onPrivacy={privacy}
        {...(phoneInHand !== undefined && environment.mode === 'simulation'
          ? {
              onGoToPeer: (peerId: string) => {
                phoneInHand.onSelect(peerId);
                setRoute({ kind: 'inbox', back: 'smoke' }, peerId);
              },
            }
          : {})}
      />
    );
  } else if (route.kind === 'inbox') {
    content = (
      <InboxSheet
        onClose={() => toTab(route.back)}
        onTaken={(line) => setRoute({ kind: 'tab', tab: 'smoke', line, for: openNow(), ...atHere })}
      />
    );
  } else if (route.kind === 'privacy') {
    content = <PrivacyPage onBack={() => setRoute(route.back)} />;
  } else if (route.tab === 'sightings') {
    content = (
      <SightingsScreen
        onShare={(sightingId) =>
          setRoute({
            kind: 'share',
            sightingId,
            back: 'sightings',
            mark: shareMark(snapshot.state, sightingId),
          })
        }
        onInbox={inbox}
      />
    );
  } else if (route.tab === 'map') {
    content = <MapScreen overlays={slot} />;
  } else if (route.tab === 'emergency') {
    content = <EmergencyScreen onSight={() => setRoute({ kind: 'sight', back: 'emergency' })} />;
  } else {
    content = (
      <SmokeScreen
        onSight={() => setRoute({ kind: 'sight' })}
        onShowMap={() => toTab('map')}
        onSend={(sightingId) =>
          setRoute({
            kind: 'share',
            sightingId,
            back: 'smoke',
            mark: shareMark(snapshot.state, sightingId),
          })
        }
        {...(route.saved === undefined || !ownsNotice
          ? {}
          : { saved: { sightingId: route.saved } })}
        {...(route.line === undefined || !ownsNotice ? {} : { statusLine: route.line })}
        onInbox={inbox}
        onPrivacy={privacy}
        {...(reviewerPath === null ? {} : { reviewerPath })}
        {...(move === undefined ? {} : { move })}
        {...(sendIsNext ? { sendIsNext } : {})}
        {...(phoneInHand?.sendStillToSend === false ? { sendStillToSend: false } : {})}
        modeControl={
          hasDeviceOrientation && onModeChange !== undefined ? (
            <ModeControl mode={environment.mode} onModeChange={onModeChange} />
          ) : undefined
        }
      />
    );
  }

  const header = headerOverride ?? headerFor(route);
  return (
    <div
      data-testid="app-shell"
      style={{
        display: 'flex',
        flexDirection: 'column',
        height: '100dvh',
        // Mira is a phone's design (Req 22.16): on a wide screen the App is a column of a phone's
        // width, in the middle of the page, as a reviewer on a laptop sees it.
        width: '100%',
        maxWidth: APP_MAX_WIDTH_PX,
        margin: '0 auto',
        background: COLOURS.bg,
        color: COLOURS.ink,
        fontFamily: BODY_FONT_STACK,
      }}
    >
      {header.variant === 'full' && (
        <Header
          onEmergency={() => toTab('emergency')}
          showPill={!(route.kind === 'tab' && route.tab === 'emergency')}
        />
      )}
      {environment.mode === 'simulation' && <SimulationBanner />}
      {environment.mode === 'simulation' && phoneInHand !== undefined && (
        <PhoneInHandBar hand={phoneInHand} />
      )}
      <main
        ref={main}
        data-testid="app-main"
        style={{
          flex: '1 1 auto',
          minHeight: 0,
          overflowY: 'auto',
          overflowX: 'hidden',
          // The phone's Sight screen is the whole column, `100dvh` high (Req 3.10, D23.1): any
          // padding would make the page scroll.
          ...(route.kind === 'sight' && environment.mode === 'device'
            ? { ...scrollerSides(0), paddingTop: 0, paddingBottom: 0 }
            : {
                ...scrollerSides(20),
                paddingTop: route.kind === 'tab' ? 16 : 28,
                paddingBottom: 16,
              }),
        }}
      >
        <HeaderProvider value={setHeaderOverride}>
          <PrimaryRowProvider value={primaryRow}>
            <Fragment key={scopeKey ?? ''}>{content}</Fragment>
          </PrimaryRowProvider>
        </HeaderProvider>
      </main>
      <div
        ref={setPrimaryRow}
        data-testid="primary-row"
        style={{ flex: '0 0 auto', background: COLOURS.bg }}
      />
      {route.kind === 'tab' && (
        <TabBar current={route.tab} inboxCount={snapshot.inbox.length} onSelect={toTab} />
      )}
    </div>
  );
}

export function App({
  environment,
  store,
  hasDeviceOrientation,
  onModeChange,
  phoneInHand,
  scopeKey,
  tapGuard,
  backPage,
}: AppProps) {
  return (
    <EnvironmentProvider value={environment}>
      <StoreProvider value={store}>
        <BackHistoryProvider page={backPage ?? environment.page}>
          <TapGuardProvider guard={tapGuard}>
            <Shell
              hasDeviceOrientation={hasDeviceOrientation}
              {...(onModeChange === undefined ? {} : { onModeChange })}
              {...(phoneInHand === undefined ? {} : { phoneInHand })}
              {...(scopeKey === undefined ? {} : { scopeKey })}
            />
          </TapGuardProvider>
        </BackHistoryProvider>
      </StoreProvider>
    </EnvironmentProvider>
  );
}
