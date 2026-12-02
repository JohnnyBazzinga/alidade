// The Simulation shell (design D16, §10; Req 17.1, 17.4, 17.5): the page of a reviewer on a laptop
// with no sensor, no camera and no network. It holds one simulated phone for each Station of the
// chosen scene, shows UI's Simulator panel as the source of the Sight screen, and shows the App
// of the phone the panel is on: changing the Station in the panel changes the phone, and the
// others keep their sightings. Every screen is the App's own code.
//
// The Simulator panel holds the scene, the Station, the seed and the running Simulator in its own
// state, so it must outlive the Sight screen, which the App unmounts when the reviewer goes back to
// the Smoke screen. The panel is therefore rendered once, here, into a node that React owns and
// that is moved into the Sight screen while that screen is there and back into a hidden stash
// when it is not. A Session the panel reports reaches the Sight screen that is there; a capture
// that was delivered to one Sight screen is not delivered again to the next.
//
// Task group 21 (skeleton-ui task group 30): the panel is in its compact presentation, for a
// reviewer, and the phone in hand is chosen under the banner on every screen ("You hold the phone
// at"); the shell owns that choice and hands it to the panel as `selectedStationId`.

import {
  SimulatorPanel,
  type BackPage,
  type TapGuard,
  type CatalogueScene,
  type ObserveElementSize,
  type Session,
  type SessionParameters,
  type SimulatorContext,
} from '@alidade/ui';
import type { SensorSourceOptions } from '@alidade/sensors';
import { useCallback, useEffect, useLayoutEffect, useMemo, useRef, useState } from 'react';
import { createPortal } from 'react-dom';
import { App } from '../../App';
import type { SessionKeeper } from '../../adapters/storage';
import {
  reviewerStep,
  SCENE_NOTE_TEXT,
  sightingStillToSend,
  type PostState,
} from '../../math/texts';
import type { SightingSource, VigiaMode } from '../environment';
import {
  createSimulatedPhones,
  createSimulationClock,
  type SimulatedPhone,
  type SimulationBase,
} from './simulated-phone';
import { createSimulatorSession } from './simulator-session';

export interface SimulationShellProps {
  /** The scenes of the panel, in order; the first is shown first. */
  readonly catalogue: readonly CatalogueScene[];
  /** The Adapters of the page, shared by every phone. */
  readonly base: SimulationBase;
  readonly sessionParameters: SessionParameters;
  readonly sensorOptions: SensorSourceOptions;
  /** From Sensors' `browserEnvironment()`: the mode control is shown only then (Req 17.1). */
  readonly hasDeviceOrientation: boolean;
  readonly onModeChange?: (mode: VigiaMode) => void;
  /** Ignores the tap that follows a change of view by a moment (Req 22.27); none: all are taken. */
  readonly tapGuard?: TapGuard;
  readonly observe?: ObserveElementSize;
  /**
   * Where the Simulator keeps its work for a reload of the tab (Req 17.12, 2026-12-02): the
   * session storage of the page, through the Storage adapter. None: it keeps nothing.
   */
  readonly keeper?: SessionKeeper;
  /**
   * The page's history entries, which the phone in hand's views use (Req 22.20 (f) as amended
   * 2026-12-02). None: the Simulator's history is off, as the simulated phones' own pages are.
   */
  readonly history?: BackPage;
  /** Sees every Session the panel reports, with its scene and Station (diagnostics and tests). */
  readonly onSession?: (session: Session, context: SimulatorContext) => void;
}

type SessionListener = (session: Session) => void;

/** Where the panel's Sessions go: the Sight screen that is on screen, if any. */
interface PanelBridge {
  /** The node the panel is rendered into; React owns it, the slot moves it. */
  host: HTMLElement | null;
  listener: SessionListener | null;
  latest: Session | null;
  /** The captures already given to a Sight screen. */
  readonly delivered: WeakSet<object>;
  /** Called when the Sight screen that held the panel closes (Req 3.11: the zoom is 1× again). */
  onSlotClosed: (() => void) | null;
}

function createBridge(): PanelBridge {
  return { host: null, listener: null, latest: null, delivered: new WeakSet(), onSlotClosed: null };
}

function deliver(bridge: PanelBridge, session: Session): void {
  if (bridge.listener === null) return;
  if (session.state === 'captured' && session.captured !== null) {
    bridge.delivered.add(session.captured);
  }
  bridge.listener(session);
}

/**
 * The place of the panel inside a Sight screen. The Sight screen that mounts it receives the
 * latest Session, unless that is a capture it has already been given.
 */
function PanelSlot({ bridge, listener }: { bridge: PanelBridge; listener: SessionListener }) {
  const slot = useRef<HTMLDivElement | null>(null);

  useLayoutEffect(() => {
    const place = slot.current;
    const host = bridge.host;
    if (place === null || host === null) return undefined;
    const stash = host.parentElement;
    place.appendChild(host);
    return () => {
      stash?.appendChild(host);
      bridge.onSlotClosed?.();
    };
  }, [bridge]);

  useEffect(() => {
    bridge.listener = listener;
    const latest = bridge.latest;
    const given =
      latest !== null && latest.captured !== null && bridge.delivered.has(latest.captured);
    if (latest !== null && !(latest.state === 'captured' && given)) deliver(bridge, latest);
    return () => {
      if (bridge.listener === listener) bridge.listener = null;
    };
  }, [bridge, listener]);

  return <div ref={slot} data-testid="simulator-slot" />;
}

interface PhoneSet {
  readonly sceneId: string;
  readonly phones: readonly SimulatedPhone[];
}

export function SimulationShell(props: SimulationShellProps) {
  const { catalogue, hasDeviceOrientation, onModeChange } = props;
  const first = catalogue[0];
  const firstStation = first?.scene.stations[0];
  const firstScript = firstStation === undefined ? undefined : first?.scripts[firstStation.id];

  // What a reload of the tab brings back (Req 17.12): the record of the last visit, if it can be
  // read and the catalogue has its scene and its post; else a first visit.
  const [session] = useState(() =>
    createSimulatorSession(
      props.keeper,
      (sceneId, stationId) =>
        catalogue.some(
          (c) => c.scene.id === sceneId && c.scene.stations.some((s) => s.id === stationId),
        ),
      {
        sceneId: first?.scene.id ?? '',
        stationId: firstStation?.id ?? '',
        clockUtcMs: firstScript?.startUtcMs ?? 0,
      },
    ),
  );
  const [clock] = useState(() =>
    createSimulationClock(
      Math.max(firstScript?.startUtcMs ?? 0, session.restored?.clockUtcMs ?? 0),
    ),
  );
  const [bridge] = useState(createBridge);
  // The panel outlives the Sight screen, so its zoom is brought back to 1× each time the screen
  // closes (Req 3.11, skeleton-ui 12.12 (f)).
  const [zoomResetKey, setZoomResetKey] = useState(0);
  useEffect(() => {
    bridge.onSlotClosed = () => setZoomResetKey((n) => n + 1);
    return () => {
      bridge.onSlotClosed = null;
    };
  }, [bridge]);
  const [host, setHost] = useState<HTMLElement | null>(null);
  const [where, setWhere] = useState({
    sceneId: session.restored?.sceneId ?? first?.scene.id ?? '',
    stationId: session.restored?.stationId ?? firstStation?.id ?? '',
  });
  /** The scene the record was kept for, until the reviewer chooses another. */
  const resumeScene = useRef(session.restored?.sceneId ?? null);
  /** The scene the panel starts on. */
  const [initialSceneId] = useState(where.sceneId);
  const whereNow = useRef(where);
  whereNow.current = where;
  const [set, setSet] = useState<PhoneSet | null>(null);

  // The latest props, read by the effect that makes the phones without making it depend on them.
  const latest = useRef(props);
  latest.current = props;

  const entry = catalogue.find((c) => c.scene.id === where.sceneId);

  const hostRef = useCallback(
    (element: HTMLDivElement | null) => {
      bridge.host = element;
      setHost(element);
    },
    [bridge],
  );

  const renderSlot = useCallback(
    (listener: SessionListener) => <PanelSlot bridge={bridge} listener={listener} />,
    [bridge],
  );

  // One set of phones for the scene the panel is on; a new scene is new phones.
  useEffect(() => {
    if (entry === undefined) return undefined;
    const sighting: SightingSource = { kind: 'simulation', render: renderSlot };
    const phones = createSimulatedPhones({
      entry,
      clock: clock.now,
      sighting,
      base: latest.current.base,
      session,
    });
    // A reload brings the phones of the scene back; a new scene is new, empty phones (Req 17.10).
    const resume = resumeScene.current === entry.scene.id;
    if (!resume) resumeScene.current = null;
    session.openScene(entry.scene.id, whereNow.current.stationId, resume);
    for (const phone of phones) phone.store.start();
    setSet({ sceneId: entry.scene.id, phones });
    return () => {
      for (const phone of phones) phone.stop();
    };
  }, [entry, clock, renderSlot, session]);

  // The phone in hand is kept with the scene (Req 17.12).
  useEffect(() => {
    session.setHand(where.stationId);
  }, [session, where.stationId]);

  const onPanelSession = useCallback(
    (panelSession: Session, context: SimulatorContext) => {
      if (panelSession.nowUtcMs !== null) clock.report(panelSession.nowUtcMs);
      session.setClock(clock.now());
      setWhere((before) =>
        before.sceneId === context.scene.id && before.stationId === context.station.id
          ? before
          : { sceneId: context.scene.id, stationId: context.station.id },
      );
      bridge.latest = panelSession;
      deliver(bridge, panelSession);
      latest.current.onSession?.(panelSession, context);
    },
    [bridge, clock, session],
  );

  // While the phones of a new scene are being made, the App stays on the phone it had: it must
  // not be unmounted, or the reviewer would be taken off the Sight screen by choosing a scene.
  const active =
    set === null
      ? null
      : (set.phones.find((p) => p.stationId === where.stationId) ?? set.phones[0] ?? null);

  // Every phone's state, for the reviewer's step line: the shell listens to all the phones' stores.
  const [changes, setChanges] = useState(0);
  useEffect(() => {
    if (set === null) return undefined;
    const stops = set.phones.map((phone) => phone.store.subscribe(() => setChanges((n) => n + 1)));
    return () => {
      for (const stop of stops) stop();
    };
  }, [set]);
  const progress = useMemo(() => {
    if (set === null || entry === undefined) return undefined;
    // The ids of the sightings the phone with the position holds, to know which posts have sent.
    const heldIds = new Set<string>();
    for (const phone of set.phones) {
      const open = phone.store.getSnapshot().open;
      const heldFix = open !== null && open.assessment.ok ? open.assessment.value.fix : null;
      if (open !== null && heldFix !== null && heldFix.ok) {
        for (const e of open.incident.entries) heldIds.add(e.sighting.sightingId);
      }
    }
    const posts: PostState[] = set.phones.map((phone) => {
      const snapshot = phone.store.getSnapshot();
      const fix =
        snapshot.open !== null && snapshot.open.assessment.ok
          ? snapshot.open.assessment.value.fix
          : null;
      return {
        id: phone.stationId,
        name: entry.scene.stations.find((s) => s.id === phone.stationId)?.name ?? '',
        // Its own sightings of the smoke it has open: one received from another phone was not
        // taken at this post, and a sighting of another smoke is not this smoke's (Req 22.25).
        sightings:
          snapshot.open === null
            ? 0
            : snapshot.open.incident.entries.filter((e) => e.sighting.origin === 'local').length,
        waiting: snapshot.inbox.length,
        located: fix !== null && fix.ok,
        held: snapshot.open === null ? 0 : snapshot.open.incident.entries.length,
        inLocated:
          snapshot.open !== null &&
          snapshot.open.incident.entries.some(
            (e) => e.sighting.origin === 'local' && heldIds.has(e.sighting.sightingId),
          ),
      };
    });
    // The next post to sight from: this one if its phone has not sighted, else another that has not.
    const here = posts.find((p) => p.id === where.stationId);
    const next =
      here !== undefined && here.sightings === 0
        ? here
        : posts.find((p) => p.id !== where.stationId && p.sightings === 0);
    return {
      step: reviewerStep(posts, where.stationId),
      nextPost: next === undefined ? null : { id: next.id, name: next.name },
      sendStillToSend: sightingStillToSend(posts, where.stationId),
    };
    // `changes` is the phones' stores ticking.
    // eslint-disable-next-line react-hooks/exhaustive-deps
  }, [set, entry, where.stationId, changes]);
  const choosePost = useCallback((stationId: string) => {
    setWhere((before) =>
      before.stationId === stationId ? before : { sceneId: before.sceneId, stationId },
    );
  }, []);
  const phoneInHand = useMemo(
    () =>
      entry === undefined
        ? undefined
        : {
            stationId: where.stationId,
            stations: entry.scene.stations.map((s) => ({ id: s.id, name: s.name })),
            onSelect: choosePost,
            ...(progress === undefined ? {} : progress),
            ...(session.notice === null ? {} : { notice: session.notice }),
          },
    [entry, where.stationId, choosePost, progress, session],
  );

  return (
    <>
      <div hidden data-testid="simulator-stash">
        <div ref={hostRef} />
      </div>
      {host !== null &&
        createPortal(
          <SimulatorPanel
            catalogue={catalogue}
            timer={props.base.timer}
            parameters={props.sessionParameters}
            sensorOptions={props.sensorOptions}
            tapSigmaPx={props.base.parameters.simulationTapSigmaPx}
            {...(initialSceneId === '' ? {} : { initialSceneId })}
            {...(props.observe === undefined ? {} : { observe: props.observe })}
            onSession={onPanelSession}
            presentation="compact"
            selectedStationId={where.stationId}
            sceneNote={SCENE_NOTE_TEXT}
            zoomControl
            zoomResetKey={zoomResetKey}
          />,
          host,
        )}
      {active !== null && (
        <App
          environment={active.environment}
          store={active.store}
          hasDeviceOrientation={hasDeviceOrientation}
          {...(onModeChange === undefined ? {} : { onModeChange })}
          {...(phoneInHand === undefined ? {} : { phoneInHand })}
          {...(props.history === undefined ? {} : { backPage: props.history })}
          // One phone of one scene owns the screens' state (Req 17.11): a change of either mounts
          // the screens again. The App itself stays, and with it the route and the Back history.
          scopeKey={`${set?.sceneId ?? ''}:${active.stationId}`}
          {...(props.tapGuard === undefined ? {} : { tapGuard: props.tapGuard })}
        />
      )}
    </>
  );
}
