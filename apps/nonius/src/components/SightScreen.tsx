// The Sight screen (design §9; Req 4.1 to 4.9, 6.5), full screen with no tabs. After a capture it
// makes a Sight from the capture and the Sun side of the Frozen sighting and gives it to the
// store; a refusal is shown beside the controls through `messageFor`.

import {
  Icon,
  useMarkView,
  type CapturedResult,
  type FrozenSighting,
  type Session,
} from '@alidade/ui';
import { useCallback, useState } from 'react';
import { toDeg } from '../math/degrees';
import { calibrationText, sigmaDegText } from '../math/fix/format';
import { calibrationInUse } from '../math/sight/index-error';
import { sightFromCapture, independentSigmaRad, type Sight } from '../math/sight/sight';
import { sunSideFromFrozen } from '../math/sight/sun-side';
import type { NoniusFailure } from '../result';
import { useEnvironment } from './environment';
import { FailureNotice } from './FailureNotice';
import { GuidanceBlock } from './GuidanceBlock';
import { LOOK } from './look';
import { PrimaryAction } from './PrimaryAction';
import { SunSightingPane } from './SunSightingPane';
import { useNonius, useStore } from './store';

export interface SightScreenProps {
  /** Back to the screen the user came from. */
  readonly onDone: () => void;
}

/**
 * The saved sight (Req 4.15): the number the Sight list and the Fix will use, with the 1-sigma that
 * includes the calibration. The capture's raw reading is under "Measurement details".
 */
function takenText(
  sight: Sight,
  correctedRad: number,
  sigmaRad: number,
  indexErrorApplied: boolean,
): string {
  const altitude = toDeg(correctedRad);
  const sigma = sigmaDegText(sigmaRad);
  const side =
    sight.sunSide === null
      ? 'Sun side: none (the compass helps to tell two places apart)'
      : 'Sun side: yes';
  // "With calibration" only when an index error was applied (Req 4.17, 2026-12-01): a sight taken
  // with none was not calibrated, as the Sights screen says.
  const basis = indexErrorApplied ? 'with calibration' : 'no index error applied';
  return `Saved Sun altitude ${altitude.ok ? altitude.value.toFixed(1) : '?'}° ± ${sigma.ok ? sigma.value : '?'}° (1-sigma, ${basis}). ${side}.${sight.simulated ? ' This sight is simulated.' : ''}`;
}

/** The one line that stays above Start on a phone: the first sentence of the guidance (Req 4.13). */
const SUN_SAFETY_TEXT = 'Look only at the screen, never at the Sun.';

export function SightScreen({ onDone }: SightScreenProps) {
  const environment = useEnvironment();
  const store = useStore();
  const { state } = useNonius();
  const [taken, setTaken] = useState<string | null>(null);
  const [failure, setFailure] = useState<NoniusFailure | null>(null);
  const [count, setCount] = useState(0);
  // The Session's state, for the bar (Req 4.16), and the element that takes the current action.
  const [sessionState, setSessionState] = useState<Session['state'] | null>(null);
  const [actionSlot, setActionSlot] = useState<HTMLElement | null>(null);
  const calibration = calibrationInUse(state.indexError);
  const calibrationLine = calibrationText(calibration, environment.clock(), environment.parameters);

  const onCapture = useCallback(
    (captured: CapturedResult, frozen: FrozenSighting | null) => {
      const current = store.getSnapshot().state;
      const inUse = calibrationInUse(current.indexError);
      const sunSide = frozen === null ? null : sunSideFromFrozen(frozen, environment.parameters);
      const made = sightFromCapture(
        captured,
        sunSide,
        current.sights.map((s) => s.id),
        inUse,
        environment.mode === 'simulation',
        environment.parameters,
      );
      if (!made.ok) {
        setFailure(made);
        setTaken(null);
        return;
      }
      const added = store.dispatch({ kind: 'capture', sight: made.value });
      if (!added.ok) {
        setFailure(added);
        setTaken(null);
        return;
      }
      const corrected =
        made.value.rawApparentAltitudeRad -
        (inUse.kind === 'index_error' ? inUse.indexError.valueRad : 0);
      const independent = independentSigmaRad(
        made.value.sampleStdDevRad,
        made.value.markSigmaRad,
        corrected,
        environment.parameters,
      );
      const common = inUse.kind === 'index_error' ? inUse.indexError.sigmaRad : inUse.sigmaRad;
      setFailure(null);
      setTaken(
        takenText(
          made.value,
          corrected,
          Math.hypot(independent.ok ? independent.value : 0, common),
          inUse.kind === 'index_error',
        ),
      );
      setCount((n) => n + 1);
    },
    [store, environment],
  );

  const onSession = useCallback((session: Session) => setSessionState(session.state), []);
  // Start, Freeze, Capture and Done are at one place: the tap that follows a change of the view is
  // ignored for a moment, so that a double tap on Capture is not Capture and Done (Req 4.18).
  useMarkView(`${sessionState ?? 'none'}:${taken !== null}`);

  const simulation = environment.mode === 'simulation';
  const device = environment.sighting.kind === 'device';
  const savedSight =
    taken === null ? null : (
      <p data-testid="sight-taken" style={LOOK.readout}>
        {taken}
      </p>
    );

  return (
    <section data-testid="sight-screen" style={LOOK.stack}>
      <h1 style={LOOK.title}>Sight the Sun</h1>
      {/* The controls come first, so that Start, then the altitude and Freeze, are in the first
          view of a phone (Req 4.13). On a phone one line of safety stays above them; the whole
          guidance and the Calibration line follow the controls, as they do in Simulation mode,
          where the guidance is about the real Sun. */}
      {!simulation && (
        <p data-testid="sun-safety" style={LOOK.readout}>
          {SUN_SAFETY_TEXT}
        </p>
      )}
      {/* The saved sight leads, above the capture's raw reading (Req 4.15). */}
      {savedSight}
      <SunSightingPane
        onCapture={onCapture}
        onSession={onSession}
        {...(device ? { actionHost: actionSlot } : {})}
      />
      {failure !== null && <FailureNotice failure={failure} />}
      <section data-testid="calibration-line" style={LOOK.panel}>
        <p style={LOOK.readout}>{calibrationLine.ok ? calibrationLine.value : ''}</p>
      </section>
      <GuidanceBlock collapsed={count > 0} />
      {device ? (
        // Req 4.16: the round Back at the left, the Session's current action at the right (hosted
        // by the skeleton's screen into the slot), and Done in its place after a capture.
        <PrimaryAction>
          <div data-part="bar-row" style={{ display: 'flex', gap: 10, alignItems: 'center' }}>
            <button type="button" aria-label="Back" onClick={onDone} style={LOOK.roundButton}>
              <Icon name="chevron-left" style={{ width: 18, height: 18 }} />
            </button>
            {sessionState === 'captured' && taken !== null ? (
              <button
                type="button"
                data-primary="true"
                onClick={onDone}
                style={{ ...LOOK.primaryButton, flex: '1 1 0' }}
              >
                Done
              </button>
            ) : (
              <div
                ref={setActionSlot}
                data-testid="action-slot"
                style={{ display: 'flex', flex: '1 1 0', minWidth: 0 }}
              />
            )}
          </div>
        </PrimaryAction>
      ) : (
        // Simulation mode: the Simulator's own controls are in its panel. Until a sight is captured
        // the pinned control is a way back, not an action (Req 4.14).
        <PrimaryAction>
          {count > 0 ? (
            <button type="button" data-primary="true" onClick={onDone} style={LOOK.primaryButton}>
              Done
            </button>
          ) : (
            <button type="button" onClick={onDone} style={LOOK.button}>
              Back
            </button>
          )}
        </PrimaryAction>
      )}
    </section>
  );
}
