// The App (design §9): three tabs (Fix, Sights, Map), three full screens (Sight, Index error, How
// it works), one column of the screen's height: banner and phone bar in Simulation mode, the
// scrolling screen, the primary-action row, and the tab bar. Nothing is a layer over anything.

import {
  BackHistoryProvider,
  BODY_FONT_STACK,
  COLOURS,
  TapGuardProvider,
  useBackViews,
  useMarkView,
  type BackView,
  type TapGuard,
} from '@alidade/ui';
import { Fragment, useEffect, useMemo, useRef, useState, type ReactNode } from 'react';
import { buildVersionText } from './components/build-version';
import { EnvironmentProvider, type NoniusEnvironment } from './components/environment';
import { FixScreen } from './components/FixScreen';
import { FROZEN_NOT_SAVED_TEXT, FrozenGuardContext } from './components/frozen-sight';
import { HowItWorks } from './components/HowItWorks';
import { IndexErrorScreen } from './components/IndexErrorScreen';
import { LOOK } from './components/look';
import { MapScreen } from './components/MapScreen';
import { PrimaryRowProvider } from './components/PrimaryAction';
import { SightScreen } from './components/SightScreen';
import { SightsScreen } from './components/SightsScreen';
import { Header, headerCaption } from './components/Header';
import { SimulationBanner } from './components/SimulationBanner';
import { StoreProvider, useNonius, type NoniusStore } from './components/store';
import { TabBar, TABS, type TabId } from './components/TabBar';

/** Mira is a phone's design: on a wide screen the App is a column of this width, in the middle. */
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
  readonly environment: NoniusEnvironment;
  readonly store: NoniusStore;
  /** In Simulation mode: the bar under the banner that says what the reviewer holds (design §10). */
  readonly phoneBar?: ReactNode;
  /** In Simulation mode: the three short lines of the reviewer's path, on the first screen. */
  readonly reviewerPath?: ReactNode;
  /** Where the sights come from, shown on the first screen when the browser offers both. */
  readonly modeControl?: ReactNode;
  /**
   * What the screens' own state belongs to (Req 13.9, 2026-12-01): in the Simulator, the scene.
   * When it changes every screen is mounted again, so that the Index error screen's sights, a
   * receipt and a confirmation of the old scene are not the new scene's. The route is kept.
   */
  readonly scopeKey?: string;
  /**
   * What the Sight screen's own state belongs to: the scene and its Sight time. A receipt of a
   * sight taken at one Sight time is not shown at the next (Req 13.9).
   */
  readonly sightKey?: string;
  /** Ignores the tap that follows a change of view by a moment (Req 4.18); none: all are taken. */
  readonly tapGuard?: TapGuard;
}

type Route =
  | { readonly kind: 'tab'; readonly tab: TabId }
  | { readonly kind: 'sight'; readonly back: TabId }
  | { readonly kind: 'index_error'; readonly back: TabId }
  | { readonly kind: 'how'; readonly back: TabId };

function Shell({
  phoneBar,
  reviewerPath,
  modeControl,
  environment,
  scopeKey,
  sightKey,
}: Omit<AppProps, 'store'>) {
  const { state } = useNonius();
  const [route, setRoute] = useState<Route>({ kind: 'tab', tab: 'fix' });
  const main = useRef<HTMLElement | null>(null);
  const [primaryRow, setPrimaryRow] = useState<HTMLDivElement | null>(null);

  useEffect(() => {
    if (main.current !== null) main.current.scrollTop = 0;
  }, [route]);

  useMarkView(route.kind === 'tab' ? `tab:${route.tab}` : route.kind);
  const currentTab: TabId = route.kind === 'tab' ? route.tab : route.back;
  const toTab = (tab: TabId) => setRoute({ kind: 'tab', tab });

  // A frozen sight that is dropped is said on the screen that follows (Req 17.5, 2026-12-02): by
  // Back on the Index error screen, and by the Simulator's Sight time, which makes a new Sight
  // screen. The panes report whether their Session is frozen; nothing is saved by any of it.
  const frozen = useRef(false);
  const guard = useMemo(
    () => ({
      report: (isFrozen: boolean) => {
        frozen.current = isFrozen;
      },
    }),
    [],
  );
  const here = route.kind === 'tab' ? `tab:${route.tab}` : `${route.kind}:${sightKey ?? ''}`;
  const [lostFrozenAt, setLostFrozenAt] = useState<string | null>(null);
  const leaveTo = (tab: TabId) => {
    if (frozen.current) {
      frozen.current = false;
      setLostFrozenAt(`tab:${tab}`);
    }
    toTab(tab);
  };
  const lastSightKey = useRef(sightKey);
  const lostOnNext = useRef(false);
  if (lastSightKey.current !== sightKey) {
    // Read now: the new Sight screen reports its own Session as it mounts.
    lostOnNext.current = frozen.current && route.kind === 'sight';
    lastSightKey.current = sightKey;
    frozen.current = false;
  }
  useEffect(() => {
    setLostFrozenAt((at) => (at === here ? at : null));
    frozen.current = false;
  }, [here]);
  useEffect(() => {
    if (!lostOnNext.current) return;
    lostOnNext.current = false;
    setLostFrozenAt(here);
  }, [here]);

  // The views that the phone's own Back closes (Req 17.1), each with its own control's handler:
  // the tabs register nothing, so a Back from a tab is the browser's. Nothing is saved by it: a
  // sight that is frozen and not captured is dropped as the screen's Back drops it (Req 17.2).
  const backViews: BackView[] =
    route.kind === 'tab'
      ? []
      : [
          {
            key: route.kind,
            onBack: () => (route.kind === 'index_error' ? leaveTo(route.back) : toTab(route.back)),
          },
        ];
  useBackViews(backViews);

  let content;
  if (route.kind === 'sight') {
    content = <SightScreen key={sightKey ?? ''} onDone={() => toTab(route.back)} />;
  } else if (route.kind === 'index_error') {
    content = (
      <IndexErrorScreen onDone={() => toTab(route.back)} onCancel={() => leaveTo(route.back)} />
    );
  } else if (route.kind === 'how') {
    content = <HowItWorks onBack={() => toTab(route.back)} />;
  } else if (route.tab === 'sights') {
    content = (
      <SightsScreen onMeasureIndexError={() => setRoute({ kind: 'index_error', back: 'sights' })} />
    );
  } else if (route.tab === 'map') {
    content = <MapScreen />;
  } else {
    content = (
      <div style={{ display: 'flex', flexDirection: 'column', gap: 12 }}>
        {modeControl}
        <p data-testid="version" style={{ ...LOOK.dim, fontSize: 13 }}>
          {buildVersionText()}
        </p>
        {state.sights.length === 0 && reviewerPath}
        <FixScreen
          onSight={() => setRoute({ kind: 'sight', back: currentTab })}
          onMeasureIndexError={() => setRoute({ kind: 'index_error', back: currentTab })}
          onHowItWorks={() => setRoute({ kind: 'how', back: currentTab })}
        />
      </div>
    );
  }

  return (
    <div
      data-testid="app-shell"
      style={{
        display: 'flex',
        flexDirection: 'column',
        height: '100dvh',
        width: '100%',
        maxWidth: APP_MAX_WIDTH_PX,
        margin: '0 auto',
        background: COLOURS.bg,
        color: COLOURS.ink,
        fontFamily: BODY_FONT_STACK,
      }}
    >
      {route.kind === 'tab' && (
        <Header
          caption={headerCaption(
            TABS.find((t) => t.id === route.tab)?.label ?? '',
            state.sights.length,
          )}
        />
      )}
      {environment.mode === 'simulation' && <SimulationBanner />}
      {environment.mode === 'simulation' && phoneBar}
      <main
        ref={main}
        data-testid="app-main"
        style={{
          flex: '1 1 auto',
          minHeight: 0,
          overflowY: 'auto',
          overflowX: 'hidden',
          ...scrollerSides(20),
          paddingTop: route.kind === 'tab' ? 16 : 28,
          paddingBottom: 16,
        }}
      >
        {lostFrozenAt === here && (
          <p data-testid="frozen-notice" role="status" style={{ ...LOOK.dim, marginBottom: 12 }}>
            {FROZEN_NOT_SAVED_TEXT}
          </p>
        )}
        <FrozenGuardContext.Provider value={guard}>
          <PrimaryRowProvider value={primaryRow}>
            <Fragment key={scopeKey ?? ''}>{content}</Fragment>
          </PrimaryRowProvider>
        </FrozenGuardContext.Provider>
      </main>
      <div
        ref={setPrimaryRow}
        data-testid="primary-row"
        style={{ flex: '0 0 auto', background: COLOURS.bg }}
      />
      {route.kind === 'tab' && <TabBar current={route.tab} onSelect={toTab} />}
    </div>
  );
}

export function App({
  environment,
  store,
  phoneBar,
  reviewerPath,
  modeControl,
  scopeKey,
  sightKey,
  tapGuard,
}: AppProps) {
  return (
    <EnvironmentProvider value={environment}>
      <StoreProvider value={store}>
        <BackHistoryProvider page={environment.page}>
          <TapGuardProvider guard={tapGuard}>
            <Shell
              environment={environment}
              {...(phoneBar === undefined ? {} : { phoneBar })}
              {...(reviewerPath === undefined ? {} : { reviewerPath })}
              {...(modeControl === undefined ? {} : { modeControl })}
              {...(scopeKey === undefined ? {} : { scopeKey })}
              {...(sightKey === undefined ? {} : { sightKey })}
            />
          </TapGuardProvider>
        </BackHistoryProvider>
      </StoreProvider>
    </EnvironmentProvider>
  );
}
