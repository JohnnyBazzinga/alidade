// The Simulation shell (design §10, D20; Req 13): one store over the simulation's own storage, one
// environment per Sight time, UI's Simulator panel in its compact presentation on the Sight screen
// and the phone bar under the banner. The Comparison and the Index error take the scene's truth and
// ask no Sensor source.

import { POSITION_CONFIDENCE_SCALE, type SensorSourceOptions } from '@alidade/sensors';
import {
  SimulatorPanel,
  type ObserveElementSize,
  type Session,
  type SessionParameters,
  type SimulatorContext,
  type TapGuard,
  type TileSource,
} from '@alidade/ui';
import { useCallback, useEffect, useMemo, useState } from 'react';
import type { NoniusStorage } from '../../adapters/storage';
import type { NoniusParameters } from '../../math/parameters';
import { catalogueSceneAt, type NoniusScene } from '../../math/scenes/sun-scenes';
import { ok, type NoniusFailure } from '../../result';
import { App } from '../../App';
import type { NoniusEnvironment, NoniusMode, TileSourceNote } from '../environment';
import { FailureNotice } from '../FailureNotice';
import { ModeControl } from '../ModeControl';
import { createNoniusStore } from '../store';
import { ReviewerPath } from './ReviewerPath';
import { createSceneWorkStore, type SceneWorkStore } from './scene-work';
import { SightTimeBar, SightTimeNote } from './SightTimeBar';

/** The Adapters and settings of the page, shared by every scene. */
export interface SimulationBase {
  readonly parameters: NoniusParameters;
  readonly timer: NoniusEnvironment['timer'];
  /**
   * The simulation's own storage (`nonius.simulation.state`): never the phone's. It holds the work
   * of every scene and the scene in hand (Req 13.12).
   */
  readonly storage: NoniusStorage;
  readonly loadMap: NoniusEnvironment['loadMap'];
  readonly tiles: TileSource | null;
  readonly tilesFailure: NoniusFailure | null;
  readonly tileSourceNote?: TileSourceNote | undefined;
}

export interface SimulationShellProps {
  readonly scenes: readonly NoniusScene[];
  readonly base: SimulationBase;
  readonly sessionParameters: SessionParameters;
  readonly sensorOptions: SensorSourceOptions;
  /** From Sensors' `browserEnvironment()`: the mode control is shown only then (Req 13.1). */
  readonly hasDeviceOrientation: boolean;
  readonly onModeChange?: (mode: NoniusMode) => void;
  /** Ignores the tap that follows a change of view by a moment (Req 4.18); none: all are taken. */
  readonly tapGuard?: TapGuard;
  readonly observe?: ObserveElementSize;
  /** Sees every Session the panel reports, with its scene and Station (diagnostics and tests). */
  readonly onSession?: (session: Session, context: SimulatorContext) => void;
}

/** A page that accepts no history entry: the phone's own Back is off in Simulation mode (Req 17.4). */
const INERT_PAGE: NoniusEnvironment['page'] = {
  pushEntry: () => false,
  goBack: () => false,
  onPop: () => () => undefined,
};

/** The simulated "now" is this long after the current Sight time, so that ages and advice are read from just after it. Unit: ms. */
const NOW_AFTER_SIGHT_MS = 60_000;

function makeStore(scene: NoniusScene, environment: NoniusEnvironment) {
  // A scene that has never been used starts with its own Index error record; a scene that has
  // work, a reload or a change back to it included, starts with what it has, even when the user
  // removed the record (Req 13.12).
  const first = environment.storage.read();
  const store = createNoniusStore(environment);
  if (first.ok && first.value === null && scene.indexError !== null) {
    const state = store.getSnapshot().state;
    if (state.sights.length === 0 && state.indexError === null) {
      store.dispatch({ kind: 'save_index_error', indexError: scene.indexError });
    }
  }
  return store;
}

/** The Sight time a scene was left at, if the scene still has it. */
function savedSightIndex(work: SceneWorkStore, scene: NoniusScene): number {
  const saved = work.sightIndexOf(scene.id);
  return saved < scene.sightTimesUtcMs.length ? saved : 0;
}

export function SimulationShell(props: SimulationShellProps) {
  const { scenes, base, hasDeviceOrientation, onModeChange } = props;
  // The work of each scene, kept in the simulation's one slot (Req 13.12): a reload shows the scene
  // that was in hand, at its Sight time, with its sights; a change of scene deletes nothing.
  const work = useMemo(() => createSceneWorkStore(base.storage), [base.storage]);
  const [sceneIndex, setSceneIndex] = useState(() =>
    Math.max(
      0,
      scenes.findIndex((s) => s.id === work.sceneId()),
    ),
  );
  const [sightIndex, setSightIndex] = useState(() => {
    const kept = scenes[sceneIndex];
    return kept === undefined ? 0 : savedSightIndex(work, kept);
  });
  const scene = scenes[sceneIndex] ?? scenes[0];
  useEffect(() => {
    if (scene === undefined) return;
    work.setScene(scene.id);
    work.setSightIndex(scene.id, sightIndex);
  }, [work, scene, sightIndex]);

  const environmentFor = useCallback(
    (
      forScene: NoniusScene,
      k: number,
      sighting: NoniusEnvironment['sighting'],
    ): NoniusEnvironment => ({
      mode: 'simulation',
      parameters: base.parameters,
      clock: () => (forScene.sightTimesUtcMs[k] ?? 0) + NOW_AFTER_SIGHT_MS,
      timer: base.timer,
      storage: work.storageFor(forScene.id),
      askLocation: () => {
        const accuracyM = base.parameters.simulationLocationAccuracyM;
        return Promise.resolve(
          ok({
            position: forScene.truth,
            reportedAccuracyM: accuracyM,
            sigmaM: accuracyM / POSITION_CONFIDENCE_SCALE,
            timeUtcMs: (forScene.sightTimesUtcMs[k] ?? 0) + NOW_AFTER_SIGHT_MS,
          }),
        );
      },
      simulatedTruth: forScene.truth,
      // The phone's own Back is off in Simulation mode (Req 17.4).
      page: INERT_PAGE,
      loadMap: base.loadMap,
      tiles: base.tiles,
      tilesFailure: base.tilesFailure,
      ...(base.tileSourceNote === undefined ? {} : { tileSourceNote: base.tileSourceNote }),
      sighting,
    }),
    [base, work],
  );

  const [store, setStore] = useState(() => {
    const kept = scenes[sceneIndex] ?? scenes[0];
    if (kept === undefined) throw new Error('no scene');
    return makeStore(
      kept,
      environmentFor(kept, sightIndex, { kind: 'simulation', render: () => null }),
    );
  });

  const built = useMemo(
    () => (scene === undefined ? null : catalogueSceneAt(scene, sightIndex, base.parameters)),
    [scene, sightIndex, base.parameters],
  );

  const environment = useMemo(() => {
    if (scene === undefined) return null;
    return environmentFor(scene, sightIndex, {
      kind: 'simulation',
      render: (onSession) =>
        built === null || !built.ok ? (
          built !== null && !built.ok ? (
            <FailureNotice failure={built} />
          ) : null
        ) : (
          <SimulatorPanel
            key={built.value.scene.id}
            catalogue={[built.value]}
            timer={base.timer}
            parameters={props.sessionParameters}
            sensorOptions={props.sensorOptions}
            tapSigmaPx={base.parameters.simulationTapSigmaPx}
            initialSceneId={built.value.scene.id}
            selectedStationId={`sight-${sightIndex + 1}`}
            presentation="compact"
            hideSceneChooser
            // The simulated Sun stands still between two captures: the next sight is at the next
            // Sight time, not another at this one (Req 13.10, 2026-12-01).
            capturedControl={{
              label: 'Next sight time',
              onPress: () => setSightIndex((sightIndex + 1) % scene.sightTimesUtcMs.length),
            }}
            {...(props.observe === undefined ? {} : { observe: props.observe })}
            onSession={(session, context) => {
              onSession(session);
              props.onSession?.(session, context);
            }}
          >
            <SightTimeNote sightTimesUtcMs={scene.sightTimesUtcMs} sightIndex={sightIndex} />
          </SimulatorPanel>
        ),
    });
  }, [scene, sightIndex, built, base, environmentFor, props]);

  if (scene === undefined || environment === null) return null;

  const chooseScene = (sceneId: string): void => {
    const index = scenes.findIndex((s) => s.id === sceneId);
    const next = scenes[index];
    if (next === undefined || index === sceneIndex) return;
    // Nothing is deleted: the scene being left keeps its work, and the new one gets its own.
    const nextSightIndex = savedSightIndex(work, next);
    setSceneIndex(index);
    setSightIndex(nextSightIndex);
    setStore(
      makeStore(
        next,
        environmentFor(next, nextSightIndex, { kind: 'simulation', render: () => null }),
      ),
    );
  };

  return (
    <App
      environment={environment}
      store={store}
      phoneBar={
        <SightTimeBar
          scenes={scenes.map((s) => ({ id: s.id, shortName: s.shortName }))}
          sceneId={scene.id}
          sightTimesUtcMs={scene.sightTimesUtcMs}
          sightIndex={sightIndex}
          onScene={chooseScene}
          onSightIndex={setSightIndex}
        />
      }
      reviewerPath={<ReviewerPath sceneId={scene.id} />}
      scopeKey={scene.id}
      sightKey={`${scene.id}:${sightIndex}`}
      {...(props.tapGuard === undefined ? {} : { tapGuard: props.tapGuard })}
      {...(hasDeviceOrientation && onModeChange !== undefined
        ? { modeControl: <ModeControl mode="simulation" onModeChange={onModeChange} /> }
        : {})}
    />
  );
}
