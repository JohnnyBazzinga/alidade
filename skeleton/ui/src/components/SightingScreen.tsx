// The sighting screen (Req 8, 9, 10, 11.4, 13): what is shown and offered in each Session state.
//
//   permission  intro text, the limits line, Start.
//   starting    the image with the Reticle, "Starting the motion sensors."
//   live        the image with the Reticle, the Live readout, the Yaw status (bearing), a hint,
//               Freeze, and for a bearing "Set north from the compass" and the known-azimuth form.
//   frozen      the frozen image with the Reticle and the Mark, the Yaw status (bearing), a hint,
//               Capture, Back to live, Clear mark (with a Mark), and the known-azimuth form.
//   captured    the result with its 1-sigma, what it is made of and the limits line; Take another.
//   failed      the failure's Message; Start again.
//
// A Notice is shown in every state but `failed`; `portrait_required` is shown in `live` and
// `frozen` while the newest sample's Screen angle is not 0.
//
// Layout (Req 13.13, 13.14; amendments of 2026-11-19). Every part lies in the normal flow and the
// screen is as tall as its content; only the Reticle and the Mark are placed over the image, which
// clips them. The image has a height of its own (`IMAGE_HEIGHT`). The control bar follows directly
// after the parts it belongs to, and the longer forms come after it. Directly above the bar are, in
// this order, the Yaw status (with its prompt) and the Message of a Notice, so that a refused action
// is shown where the user is looking when the control is pressed. While a bearing Session on the
// Relative frame has no valid north, "Set north from the compass" is the primary control and Freeze
// a secondary one.
//
// Task 30.4 (2026-11-20): on a phone held up at smoke the control must be reachable without
// scrolling, so the bar comes directly after the image and the readout. Above it are only what
// Req 13.14 puts there: the Yaw status while north must be set (the Relative frame without a valid
// north), the portrait warning and the Message of a Notice. The instruction ("Aim the crosshair
// …"), the Yaw status when it asks nothing, the limits line and the known-azimuth form follow
// the bar. The image is 28 % of the small viewport, so that at 844 CSS px of height the readout
// and the bar fit under an app's banner and Back (Vigia's `sight-first-screen.test.tsx`).

import { wrapPi } from '@alidade/core';
import { useRef, useState, type ReactNode } from 'react';
import { createPortal } from 'react-dom';
import type { CameraCalibration } from '../math/camera-calibration';
import { bezelTurnDeg } from '../math/dial';
import type { ImageFit, ImageLayout, SourceSize } from '../math/image-layout';
import type { SessionParameters } from '../math/session/parameters';
import type { Session } from '../math/session/session';
import type { UiReason } from '../reasons';
import type { ActionRequest } from '../math/session/session-events';
import { yawStatus } from '../math/session/yaw-status';
import { CompassCheckCard } from './CompassCheckCard';
import { CaptureSummary } from './CaptureSummary';
import { DOCKED_IMAGE_MIN_HEIGHT_PX, YAW_EXPIRY_WARNING_MS } from '../defaults';
import { ControlBar, controlStyle, DockedBar, HostedAction, type ControlSpec } from './ControlBar';
import type { ObserveElementSize } from './dom-size';
import { FailureNotice } from './FailureNotice';
import { Brackets, ImageSurface, type AimGesture } from './ImageSurface';
import { KnownAzimuthForm } from './KnownAzimuthForm';
import { LimitsNote } from './LimitsNote';
import { Disclosure } from './Disclosure';
import { Icon, type IconName } from './Icon';
import { Readout } from './Readout';
import {
  DialBar,
  DialDetails,
  DialHostedAction,
  DialLens,
  dialLensSize,
  DialReadout,
  DialTiles,
  DIAL_LENS_MAX_PX,
  DIAL_RESERVE_PX,
} from './dial';
import { useActiveTheme } from './theme/apply-theme';
import { BODY_FONT_STACK, COLOURS, DISPLAY_FONT_STACK, ROLE_VARS, SIZES } from './theme';
import { YawStatusBar } from './YawStatusBar';

export interface SightingScreenProps {
  readonly session: Session;
  readonly parameters: SessionParameters;
  /** Called from the Start tap. */
  readonly onRequestPermission: () => void;
  readonly onAction: (action: ActionRequest) => void;
  readonly sourceSize: SourceSize | null;
  readonly fit: ImageFit;
  /** `null` until the user has one: a Mark then fails with `calibration_missing`. */
  readonly calibration: CameraCalibration | null;
  /** The 1-sigma of a tap in CSS pixels; `NaN` while the user has not given one. */
  readonly tapSigmaPx: number;
  readonly renderImage: (layout: ImageLayout | null, frozen: boolean) => ReactNode;
  readonly onAim?: (gesture: AimGesture) => void;
  readonly onLayout?: (layout: ImageLayout | null) => void;
  readonly observe?: ObserveElementSize;
  readonly imageLabel?: string;
  /**
   * `flow` (the default): every part in the page's normal flow, as tall as its content. `docked`
   * (Req 13.15): a column of `100dvh`: a middle part that alone scrolls, and the bar as its last
   * row. The caller gives the column a parent with no padding.
   */
  readonly layout?: SightingLayout;
  /**
   * Whether a tap on the frozen image is taken (Req 13.17, 18.10 as amended). Default: whether a
   * calibration is given. A caller that holds a calibration and withholds it until the tap's
   * 1-sigma is valid passes `true`, so that the tap is refused with `calibration_missing`.
   */
  readonly tapsEnabled?: boolean;
  /**
   * Docked: the way out of the screen (Vigia: Back, task 36), first in the bar's first row with a
   * chevron-left, as wide as its words, beside the current action. Not while frozen, where "Back to
   * live" is the way back: a "Back" beside it would be the one tap that drops the frozen image.
   */
  readonly back?: { readonly label: string; readonly onPress: () => void };
  /** Docked: the aiming line, at the top of the middle part, in place of the screen's own hint. */
  readonly aim?: ReactNode;
  /** Docked: rows at the end of the middle part. */
  readonly extra?: ReactNode;
  /**
   * In the state `captured`, this control replaces "Take another" (Req 17.16, 2026-12-01): an
   * application whose scene does not change between two captures offers its own next step. With
   * none, "Take another".
   */
  readonly capturedControl?: { readonly label: string; readonly onPress: () => void };
  /**
   * Docked, before Start only (Req 22.15): a picture in the place the camera will take, inside a
   * frame of the theme's image radius with the four brackets. Decorative: no text. Without it the
   * screen before Start is as it was.
   */
  readonly idleImage?: ReactNode;
  /**
   * Docked, before Start only: what the screen says before Start, in place of its own sentence and
   * the limits note (Vigia: a how-to card and a tip card that holds the limits line).
   */
  readonly intro?: ReactNode;
  /** The application's icon for a control, by its id (Vigia Req 22.8: Capture a camera, …). */
  readonly controlIcons?: Readonly<Partial<Record<string, IconName>>>;
  /**
   * Flow layout (Req 13.20): an element of the caller's page that takes the current action (Start,
   * Freeze, Capture, Start again), so that an app with a pinned row keeps it in view. `null`: the
   * element is not attached yet, the action is rendered nowhere for that moment. Absent: the action
   * is in the screen's own bar. Nothing is hosted in the state `captured`. The docked layout has a
   * bar of its own and ignores it.
   */
  readonly actionHost?: HTMLElement | null;
  /**
   * Shows the digital zoom (Req 12.12): one round button near the lens that shows the factor and
   * takes the next, `1×`, `2×`, `4×`. Off by default: Nonius sights the Sun, a glare that zoom does
   * not help. The factor is the screen's own state and is `1×` each time it opens.
   */
  readonly zoomControl?: boolean;
  /**
   * The compass check (Req 13.22, 13.23): the caller keeps `done` for the page session. Docked,
   * in the state `permission`, with `done` false, a card takes the place of the idle image; the
   * dial readout says "compass not checked" or "compass checked" beside the hand's steadiness.
   * Absent (the Simulator, Nonius): neither.
   */
  readonly compassCheck?: { readonly done: boolean; readonly onDone: () => void };
}

/** The digital zoom factors, in the order the control cycles through them (Req 12.12). */
export const ZOOM_FACTORS = [1, 2, 4] as const;

/** The idle image's height: in the middle part, which scrolls, so the budget is unchanged. */
export const IDLE_IMAGE_HEIGHT = 'clamp(160px, 30svh, 260px)';

/** A card of the "Other ways to set north" view (task 35.6). */
const wayCard = {
  display: 'flex',
  flexDirection: 'column',
  gap: SIZES.gapPx,
  padding: 12,
  background: ROLE_VARS.card,
  border: `1px solid ${ROLE_VARS.rule}`,
  borderRadius: 'var(--alidade-card-radius)',
  boxShadow: 'var(--alidade-shadow)',
} as const;

const wayHeading = {
  margin: 0,
  display: 'flex',
  alignItems: 'center',
  gap: SIZES.gapPx,
  fontFamily: BODY_FONT_STACK,
  fontSize: SIZES.labelPx,
  fontWeight: 700,
  lineHeight: 1.25,
  color: ROLE_VARS.ink,
} as const;

/** A row that opens another view: its words, then a chevron-right at the end (Req 22.9). */
const navRowStyle = {
  display: 'flex',
  alignItems: 'center',
  justifyContent: 'space-between',
  gap: SIZES.gapPx,
  textAlign: 'start',
} as const;

/**
 * The way back of a view that replaces the screen: a round control of 44 at the view's top left,
 * the chevron alone (Vigia Requirement 22.21; skeleton-ui Requirement 13.18 as amended). The same
 * circle as Vigia's `LOOK.roundButton`, which the skeleton cannot import.
 */
const roundBackStyle = {
  display: 'inline-flex',
  alignItems: 'center',
  justifyContent: 'center',
  flex: '0 0 auto',
  alignSelf: 'flex-start',
  boxSizing: 'border-box',
  width: 44,
  height: 44,
  minHeight: 44,
  padding: 0,
  borderRadius: '50%',
  border: `1.5px solid ${ROLE_VARS.ruleStrong}`,
  background: 'transparent',
  color: ROLE_VARS.ink,
  cursor: 'pointer',
} as const;

export type SightingLayout = 'flow' | 'docked';

/**
 * The height of the image: 28 % of the small viewport, and never under 200 or over 480 CSS px,
 * so that the readout and the controls follow it inside a phone's first screen (task 30.4). A height of its own, not a share of
 * the screen's, so that the screen grows with its content and nothing spills out of it.
 */
export const IMAGE_HEIGHT = 'clamp(200px, 28svh, 480px)';

export const SCREEN_TEXT = {
  permission:
    'Hold the phone upright in portrait, tap Start, then aim the crosshair at the target.',
  starting: 'Starting the motion sensors.',
  liveHint: 'Aim the crosshair at the target, then tap Freeze.',
  frozenHint: 'Tap the image to mark the target, or capture on the crosshair.',
  /** Where no tap can mark (no Camera calibration, Req 13.17). */
  frozenHintNoMark: 'Capture takes the direction of the crosshair.',
  marked: 'Mark set: the capture will use the point you tapped.',
  notMarked: 'No mark: the capture will use the crosshair.',
} as const;

/** The frame of the newest sample, or `null` before the first (Req 11.4). */
function newestFrame(session: Session): 'absolute' | 'relative' | null {
  let newest = null;
  for (const s of session.history.samples) {
    if (newest === null || s.timeUtcMs >= newest.timeUtcMs) newest = s;
  }
  return newest === null ? null : newest.frame;
}

/** Whether the newest sample's Screen angle is 0 (Req 13.9); `null` and any other angle are not. */
function portraitProblem(session: Session, parameters: SessionParameters): boolean {
  let newest = null;
  for (const s of session.history.samples) {
    if (newest === null || s.timeUtcMs >= newest.timeUtcMs) newest = s;
  }
  if (newest === null) return false;
  if (newest.screenAngleRad === null) return true;
  const wrapped = wrapPi(newest.screenAngleRad);
  return !wrapped.ok || Math.abs(wrapped.value) > parameters.screenAngleToleranceRad;
}

/** The Message that the Yaw status's prompt shows, to show a Notice of the same reason once. */
function promptReason(status: string, frame: string | null): UiReason | null {
  if (status === 'none') return frame === 'absolute' ? null : 'no_yaw_reference';
  if (status === 'stale') return 'stale_yaw_reference';
  if (status === 'invalidated') return 'frame_reset';
  return null;
}

export function SightingScreen(props: SightingScreenProps) {
  const { session, parameters, onAction } = props;
  const docked = props.layout === 'docked';
  const [otherWays, setOtherWays] = useState(false);
  // The zoom (Req 12.12): this screen's own state, kept through Freeze, gone with the screen.
  const [zoomStep, setZoomStep] = useState(0);
  const zoomOn = props.zoomControl === true;
  const zoomFactor = zoomOn ? (ZOOM_FACTORS[zoomStep] ?? 1) : 1;
  // Mira's drawing of the docked layout (Req 22.17): the same parts, as a lens, a numeral, tiles.
  const dial = useActiveTheme().flags.dial;
  // The dial's bezel turns with the live azimuth on a true or magnetic north, and holds the last
  // one while frozen (Req 22.17): the frozen image is the scene at the Freeze.
  const bezel = useRef<number | null>(null);
  if (session.state === 'live') {
    const az = session.readout?.azimuth;
    bezel.current =
      az !== undefined && az.ok && bezelTurnDeg(az.value) !== null ? az.value.azimuthRad : null;
  } else if (session.state !== 'frozen') {
    bezel.current = null;
  }
  const bezelRad = bezel.current;
  // Req 13.23: the north word of a bearing readout, and whether it changed from magnetic to true
  // while this screen was open (the declination was applied and the number jumped).
  const sawMagnetic = useRef(false);
  const northWord =
    session.kind === 'bearing' && session.readout?.azimuth.ok === true
      ? session.readout.azimuth.value.northReference
      : null;
  if (northWord === 'magnetic') sawMagnetic.current = true;
  else if (northWord === 'relative') sawMagnetic.current = false;
  const declinationApplied = northWord === 'true' && sawMagnetic.current;
  const compassState =
    props.compassCheck === undefined
      ? undefined
      : props.compassCheck.done
        ? 'checked'
        : 'unchecked';
  const compassCard =
    props.compassCheck !== undefined && !props.compassCheck.done && session.kind === 'bearing' ? (
      <CompassCheckCard
        onDone={props.compassCheck.onDone}
        onOtherWays={() => {
          props.compassCheck?.onDone();
          setOtherWays(true);
        }}
      />
    ) : null;
  const state = session.state;
  const bearing = session.kind === 'bearing';
  const frozen = state === 'frozen';
  const showImage = state === 'starting' || state === 'live' || frozen;
  const mark = session.frozen?.mark ?? null;
  const marking = props.tapsEnabled ?? props.calibration !== null;
  const status = yawStatus(
    session.yawReference,
    session.history.frameResets,
    session.nowUtcMs ?? 0,
    parameters.yawReferenceMaxAgeMs,
  );
  const frame = newestFrame(session);
  // Req 13.14: with no valid north on the Relative frame, a bearing cannot be captured; setting
  // north is what the user must do first.
  // Req 11.11: and with a north that is stale or lost on either frame, whatever the user aims at.
  const northFirst =
    bearing &&
    ((frame === 'relative' && status.status !== 'valid') ||
      status.status === 'stale' ||
      status.status === 'invalidated');
  // Req 11.10: a valid north that is about to expire, said before the Freeze.
  const expiring =
    bearing &&
    state === 'live' &&
    status.status === 'valid' &&
    status.ageMs >= parameters.yawReferenceMaxAgeMs - YAW_EXPIRY_WARNING_MS;

  const controls: ControlSpec[] = [];
  if (state === 'permission') {
    controls.push({
      id: 'start',
      label: 'Start',
      primary: true,
      onPress: props.onRequestPermission,
    });
  } else if (state === 'live') {
    const freeze: ControlSpec = {
      id: 'freeze',
      label: 'Freeze',
      primary: !northFirst,
      onPress: () => onAction({ kind: 'freeze' }),
    };
    const north: ControlSpec = {
      id: 'north-compass',
      label: 'Set north from the compass',
      primary: northFirst,
      onPress: () => onAction({ kind: 'establishYaw', from: { kind: 'compass' } }),
    };
    // Docked: the current action only (Req 13.15); the compass is also in "Other ways".
    if (docked) controls.push(northFirst ? { ...north, primary: true } : freeze);
    else if (!bearing) controls.push(freeze);
    else if (northFirst) controls.push(north, freeze);
    else controls.push(freeze, north);
  } else if (frozen) {
    controls.push({
      id: 'capture',
      label: 'Capture',
      primary: true,
      onPress: () => onAction({ kind: 'capture' }),
    });
    controls.push({
      id: 'unfreeze',
      label: 'Back to live',
      onPress: () => onAction({ kind: 'unfreeze' }),
    });
    if (mark !== null) {
      controls.push({
        id: 'clear-mark',
        label: 'Clear mark',
        onPress: () => onAction({ kind: 'clearMark' }),
      });
    }
  } else if (state === 'captured') {
    controls.push(
      props.capturedControl === undefined
        ? { id: 'again', label: 'Take another', onPress: () => onAction({ kind: 'again' }) }
        : {
            id: 'next-sight-time',
            label: props.capturedControl.label,
            onPress: props.capturedControl.onPress,
          },
    );
  } else if (state === 'failed') {
    controls.push({
      id: 'restart',
      label: 'Start again',
      onPress: () => onAction({ kind: 'restart' }),
    });
  }

  // The application's icons, added to its controls by id (Req 22.8 of Vigia; none for Nonius).
  if (props.controlIcons !== undefined) {
    for (let i = 0; i < controls.length; i += 1) {
      const c = controls[i] as ControlSpec;
      const icon = props.controlIcons[c.id];
      if (icon !== undefined) controls[i] = { ...c, icon };
    }
  }

  const portrait =
    (state === 'live' || frozen) &&
    portraitProblem(session, parameters) &&
    session.notice?.reason !== 'portrait_required';

  const text = {
    fontFamily: BODY_FONT_STACK,
    fontSize: SIZES.labelPx,
    lineHeight: 1.25,
    color: COLOURS.ink,
    margin: 0,
    padding: SIZES.gapPx,
  } as const;

  const yawBar = (lineOnly = false, inBar = false) => (
    <YawStatusBar
      status={status}
      yawReference={session.yawReference}
      frame={frame}
      headingSigmaRad={parameters.headingSigmaRad}
      lineOnly={lineOnly}
      inBar={inBar}
      expiring={expiring}
    />
  );

  const imageSurface = (
    <ImageSurface
      frozen={frozen}
      zoomFactor={zoomFactor}
      sourceSize={props.sourceSize}
      fit={props.fit}
      mark={mark}
      observe={props.observe}
      onLayout={props.onLayout}
      onAim={props.onAim}
      label={props.imageLabel}
      onMark={(point, layout) => {
        // No calibration, no tap: the image takes no taps (Req 18.10 as amended, 13.17).
        if (!marking) return;
        onAction({
          kind: 'mark',
          point,
          layout,
          calibration: props.calibration,
          tapSigmaPx: props.tapSigmaPx,
        });
      }}
    >
      {(layout) => props.renderImage(layout, frozen)}
    </ImageSurface>
  );
  // Beside the surface, not in it: a tap on the control is not a Mark. At the bottom of the lens,
  // where a round lens leaves the room.
  const zoomButton = zoomOn && (
    <button
      type="button"
      data-testid="zoom-control"
      aria-label={`Zoom ${zoomFactor}×`}
      onClick={() => setZoomStep((step) => (step + 1) % ZOOM_FACTORS.length)}
      style={{
        position: 'absolute',
        left: '50%',
        bottom: 10,
        width: SIZES.touchPx,
        height: SIZES.touchPx,
        marginLeft: -SIZES.touchPx / 2,
        boxSizing: 'border-box',
        padding: 0,
        borderRadius: '50%',
        border: `1.5px solid ${ROLE_VARS.ink}`,
        background: ROLE_VARS.raised,
        color: ROLE_VARS.ink,
        fontFamily: DISPLAY_FONT_STACK,
        fontSize: 15,
        fontWeight: 800,
        cursor: 'pointer',
      }}
    >
      {zoomFactor}×
    </button>
  );
  const surface = (
    <>
      {imageSurface}
      {zoomButton}
    </>
  );
  const imageBox = (
    <div
      data-part="image-box"
      style={
        docked
          ? { position: 'relative', flex: '1 1 auto', minHeight: DOCKED_IMAGE_MIN_HEIGHT_PX }
          : { position: 'relative', height: IMAGE_HEIGHT }
      }
    >
      {surface}
    </div>
  );

  const frozenHint = (
    <p data-part="hint" style={text}>
      {marking
        ? `${SCREEN_TEXT.frozenHint} ${mark === null ? SCREEN_TEXT.notMarked : SCREEN_TEXT.marked}`
        : SCREEN_TEXT.frozenHintNoMark}
    </p>
  );

  if (docked) {
    const root = {
      display: 'flex',
      flexDirection: 'column',
      height: '100dvh',
      overflow: 'hidden',
      background: COLOURS.bg,
    } as const;
    const middleStyle = {
      flex: '1 1 auto',
      minHeight: 0,
      overflowY: 'auto',
      display: 'flex',
      flexDirection: 'column',
    } as const;
    const askNorth = bearing && (state === 'live' || frozen);

    if (otherWays && askNorth) {
      const close = () => setOtherWays(false);
      return (
        <div
          data-testid="sighting-screen"
          data-state={state}
          data-layout="docked"
          data-view="other-ways"
          style={root}
        >
          <div data-part="middle" style={middleStyle}>
            <div
              style={{
                padding: SIZES.gapPx,
                display: 'flex',
                flexDirection: 'column',
                gap: SIZES.gapPx,
              }}
            >
              <button type="button" aria-label="Back" style={roundBackStyle} onClick={close}>
                <Icon name="chevron-left" />
              </button>
              {state === 'live' && (
                <section data-part="way" style={wayCard}>
                  <h2 style={wayHeading}>
                    <Icon name="compass" style={{ color: ROLE_VARS.accent }} />
                    Compass
                  </h2>
                  <button
                    type="button"
                    data-control="north-compass"
                    style={controlStyle(false)}
                    onClick={() => {
                      close();
                      onAction({ kind: 'establishYaw', from: { kind: 'compass' } });
                    }}
                  >
                    Set north from the compass
                  </button>
                </section>
              )}
              <section data-part="way" style={wayCard}>
                <h2 style={wayHeading}>
                  <Icon name="pin" style={{ color: ROLE_VARS.accent }} />
                  Known azimuth
                </h2>
                <KnownAzimuthForm
                  onSubmit={(from) => {
                    close();
                    onAction({ kind: 'establishYaw', from });
                  }}
                />
              </section>
            </div>
          </div>
        </div>
      );
    }

    const needsPrompt =
      bearing &&
      (state === 'live' || frozen) &&
      (northFirst || expiring || promptReason(status.status, frame) !== null);
    const shownPromptReason = needsPrompt ? promptReason(status.status, frame) : null;
    const notice =
      state !== 'failed' &&
      session.notice !== null &&
      !(shownPromptReason !== null && session.notice.reason === shownPromptReason)
        ? session.notice
        : null;
    const barText =
      state === 'starting' ? (
        <p data-part="hint" style={{ ...text, padding: 0 }}>
          {SCREEN_TEXT.starting}
        </p>
      ) : (
        <>
          {needsPrompt && yawBar(false, true)}
          {portrait && <FailureNotice failure={{ reason: 'portrait_required' }} inBar />}
          {state === 'failed' && session.failure !== null && (
            <FailureNotice failure={session.failure} inBar />
          )}
          {notice !== null && <FailureNotice failure={notice} inBar />}
        </>
      );
    const hasBarText =
      state === 'starting' ||
      needsPrompt ||
      portrait ||
      (state === 'failed' && session.failure !== null) ||
      notice !== null;
    const limits = <LimitsNote />;
    const liveHint = (
      <p data-part="hint" style={text}>
        {SCREEN_TEXT.liveHint}
      </p>
    );
    if (dial) {
      // The lens takes what the column leaves (Req 22.17): the parts around it keep their reserve.
      const lensSize = dialLensSize(
        frozen
          ? DIAL_RESERVE_PX.frozen
          : needsPrompt
            ? DIAL_RESERVE_PX.prompt
            : DIAL_RESERVE_PX.live,
      );
      const dialBarText =
        state === 'starting' ? (
          <p data-part="hint" style={{ ...text, padding: 0, fontSize: 15 }}>
            {SCREEN_TEXT.starting}
          </p>
        ) : (
          <>
            {portrait && <FailureNotice failure={{ reason: 'portrait_required' }} inBar />}
            {state === 'failed' && session.failure !== null && (
              <FailureNotice failure={session.failure} inBar />
            )}
            {notice !== null && <FailureNotice failure={notice} inBar />}
          </>
        );
      const hasDialBarText =
        state === 'starting' ||
        portrait ||
        (state === 'failed' && session.failure !== null) ||
        notice !== null;
      return (
        <div
          data-testid="sighting-screen"
          data-state={state}
          data-layout="docked"
          data-variant="dial"
          style={root}
        >
          <div data-part="middle" style={middleStyle}>
            {props.aim ?? (state === 'live' ? liveHint : null)}
            {state === 'permission' && compassCard}
            {state === 'permission' && compassCard === null && props.idleImage !== undefined && (
              <div
                data-part="idle-image"
                aria-hidden="true"
                style={{
                  position: 'relative',
                  flex: '0 0 auto',
                  boxSizing: 'border-box',
                  width: 236,
                  height: 236,
                  margin: '18px auto 0',
                  overflow: 'hidden',
                  borderRadius: '50%',
                  border: `2px solid ${ROLE_VARS.ink}`,
                  background: ROLE_VARS.raised,
                }}
              >
                {props.idleImage}
              </div>
            )}
            {state === 'permission' && props.intro === undefined && (
              <p data-part="intro" style={text}>
                {SCREEN_TEXT.permission}
              </p>
            )}
            {state === 'permission' && props.intro === undefined && limits}
            {state === 'permission' && props.intro}
            {showImage && (
              <DialLens sizeCss={lensSize} frozen={frozen} northRad={bezelRad}>
                {surface}
              </DialLens>
            )}
            {state === 'live' && (
              <DialReadout
                readout={session.readout}
                kind={session.kind}
                compass={compassState}
                declinationApplied={declinationApplied}
              />
            )}
            {frozen && (
              <p
                data-part="hint"
                style={{
                  margin: 0,
                  padding: '12px 20px 0',
                  textAlign: 'center',
                  fontFamily: DISPLAY_FONT_STACK,
                  fontSize: 22,
                  fontWeight: 800,
                  lineHeight: 1.2,
                  letterSpacing: '-0.6px',
                  color: ROLE_VARS.ink,
                }}
              >
                {marking
                  ? `${SCREEN_TEXT.frozenHint} ${mark === null ? SCREEN_TEXT.notMarked : SCREEN_TEXT.marked}`
                  : SCREEN_TEXT.frozenHintNoMark}
              </p>
            )}
            {needsPrompt && <div style={{ padding: '12px 20px 0' }}>{yawBar(false, false)}</div>}
            {(state === 'live' || frozen) && (
              <DialTiles
                onOtherWays={askNorth ? () => setOtherWays(true) : null}
                details={
                  <>
                    {state === 'live' && (
                      <DialDetails readout={session.readout} kind={session.kind} />
                    )}
                    {bearing && !needsPrompt && yawBar(true)}
                    {limits}
                  </>
                }
              />
            )}
            {state === 'captured' && session.captured !== null && (
              <CaptureSummary result={session.captured} compact />
            )}
            {props.extra}
          </div>
          <DialBar
            text={hasDialBarText ? dialBarText : null}
            controls={controls}
            {...(props.back === undefined || frozen
              ? {}
              : {
                  back: {
                    id: 'back',
                    label: props.back.label,
                    onPress: props.back.onPress,
                    icon: 'chevron-left',
                  },
                })}
          />
        </div>
      );
    }
    return (
      <div data-testid="sighting-screen" data-state={state} data-layout="docked" style={root}>
        <div data-part="middle" style={middleStyle}>
          {props.aim ?? (state === 'live' ? liveHint : null)}
          {state === 'permission' && props.intro === undefined && (
            <p data-part="intro" style={text}>
              {SCREEN_TEXT.permission}
            </p>
          )}
          {state === 'permission' && props.intro === undefined && limits}
          {state === 'permission' && props.intro}
          {state === 'permission' && compassCard}
          {state === 'permission' && compassCard === null && props.idleImage !== undefined && (
            <div
              data-part="idle-image"
              aria-hidden="true"
              style={{
                position: 'relative',
                flex: '0 0 auto',
                height: IDLE_IMAGE_HEIGHT,
                margin: `${SIZES.gapPx}px ${SIZES.gapPx * 2}px 0`,
                overflow: 'hidden',
                borderRadius: 'var(--alidade-image-radius)',
                background: ROLE_VARS.raised,
              }}
            >
              {props.idleImage}
              <Brackets />
            </div>
          )}
          {showImage && imageBox}
          {state === 'live' && (
            <Readout readout={session.readout} compact kind={session.kind}>
              {bearing && !needsPrompt && yawBar(true)}
              {limits}
            </Readout>
          )}
          {frozen && frozenHint}
          {frozen && (
            <Disclosure
              summary="Details"
              part="details"
              style={{ padding: `0 ${SIZES.gapPx}px` }}
              summaryStyle={{ ...text, padding: 0 }}
            >
              {bearing && !needsPrompt && yawBar(true)}
              {limits}
            </Disclosure>
          )}
          {state === 'captured' && session.captured !== null && (
            <CaptureSummary result={session.captured} compact />
          )}
          {askNorth && (
            <button
              type="button"
              style={{ ...controlStyle(false), ...navRowStyle, margin: SIZES.gapPx }}
              onClick={() => setOtherWays(true)}
            >
              <span>Other ways to set north</span>
              <Icon name="chevron-right" />
            </button>
          )}
          {props.extra}
        </div>
        <DockedBar
          text={hasBarText ? barText : null}
          controls={controls}
          {...(props.back === undefined || frozen
            ? {}
            : {
                back: {
                  id: 'back',
                  label: props.back.label,
                  onPress: props.back.onPress,
                  icon: 'chevron-left',
                },
              })}
        />
      </div>
    );
  }

  // The flow layout in Mira (Req 22.18): the Simulator's and any caller's that does not dock. The
  // same parts and controls as the flow layout, drawn as the dial draws them: the lens, the numeral,
  // the north prompt among the content, two tiles (Details; "Other ways to set north", which opens
  // the known-azimuth form in place), then the controls as pills.
  const hostedControl =
    !docked && props.actionHost !== undefined && state !== 'captured'
      ? (controls[0] ?? null)
      : null;
  const barControls = hostedControl === null ? controls : controls.slice(1);
  const hostedAction =
    hostedControl === null || props.actionHost === undefined || props.actionHost === null
      ? null
      : createPortal(
          dial ? (
            <DialHostedAction control={hostedControl} />
          ) : (
            <HostedAction control={hostedControl} />
          ),
          props.actionHost,
        );
  if (dial) {
    const flowLens = `min(calc(100vw - 40px), ${DIAL_LENS_MAX_PX}px)`;
    const askNorthFlow = bearing && (state === 'live' || frozen);
    return (
      <div
        data-testid="sighting-screen"
        data-state={state}
        data-variant="dial"
        style={{ display: 'flex', flexDirection: 'column', background: COLOURS.bg }}
      >
        {state === 'permission' && (
          <p data-part="intro" style={{ ...text, padding: '12px 0 0', fontSize: 15 }}>
            {SCREEN_TEXT.permission}
          </p>
        )}
        {state === 'permission' && <LimitsNote />}
        {state === 'starting' && (
          <p data-part="hint" style={{ ...text, padding: '12px 0 0', fontSize: 15 }}>
            {SCREEN_TEXT.starting}
          </p>
        )}
        {showImage && (
          <DialLens sizeCss={flowLens} frozen={frozen} northRad={bezelRad} margin="4px auto 0">
            {surface}
          </DialLens>
        )}
        {state === 'live' && (
          <DialReadout readout={session.readout} kind={session.kind} sidePx={0} />
        )}
        {frozen && (
          <p
            data-part="hint"
            style={{
              margin: 0,
              padding: '12px 0 0',
              textAlign: 'center',
              fontFamily: DISPLAY_FONT_STACK,
              // The hint that asks for a tap is three sentences: smaller than the one of the dial.
              fontSize: marking ? 17 : 22,
              fontWeight: 800,
              lineHeight: 1.2,
              letterSpacing: '-0.6px',
              color: ROLE_VARS.ink,
            }}
          >
            {marking
              ? `${SCREEN_TEXT.frozenHint} ${mark === null ? SCREEN_TEXT.notMarked : SCREEN_TEXT.marked}`
              : SCREEN_TEXT.frozenHintNoMark}
          </p>
        )}
        {portrait && (
          <div style={{ padding: '12px 0 0' }}>
            <FailureNotice failure={{ reason: 'portrait_required' }} />
          </div>
        )}
        {state === 'captured' && session.captured !== null && (
          <CaptureSummary result={session.captured} />
        )}
        {askNorthFlow && (northFirst || expiring) && (
          <div style={{ padding: '12px 0 0' }}>{yawBar()}</div>
        )}
        {state === 'failed' && session.failure !== null && (
          <div style={{ padding: '12px 0 0' }}>
            <FailureNotice failure={session.failure} />
          </div>
        )}
        {state !== 'failed' && session.notice !== null && (
          <div style={{ padding: '12px 0 0' }}>
            <FailureNotice failure={session.notice} />
          </div>
        )}
        {(state === 'live' || frozen) && (
          <DialTiles
            sidePx={0}
            onOtherWays={askNorthFlow ? () => setOtherWays((o) => !o) : null}
            details={
              <>
                {state === 'live' && <DialDetails readout={session.readout} kind={session.kind} />}
                {bearing && !northFirst && !expiring && yawBar(true)}
                <LimitsNote />
              </>
            }
          />
        )}
        {askNorthFlow && otherWays && (
          <section
            data-part="way"
            style={{
              margin: '10px 0 0',
              padding: '14px 16px',
              borderRadius: 'var(--alidade-tile-radius, 16px)',
              border: `1px solid ${ROLE_VARS.rule}`,
              background: ROLE_VARS.card,
            }}
          >
            <KnownAzimuthForm
              onSubmit={(from) => {
                setOtherWays(false);
                onAction({ kind: 'establishYaw', from });
              }}
            />
          </section>
        )}
        {barControls.length > 0 && <DialBar text={null} controls={barControls} sidePx={0} />}
        {hostedAction}
      </div>
    );
  }

  return (
    <div
      data-testid="sighting-screen"
      data-state={state}
      style={{
        display: 'flex',
        flexDirection: 'column',
        background: COLOURS.bg,
      }}
    >
      {state === 'permission' && (
        <p data-part="intro" style={text}>
          {SCREEN_TEXT.permission}
        </p>
      )}
      {state === 'permission' && <LimitsNote />}
      {state === 'starting' && (
        <p data-part="hint" style={text}>
          {SCREEN_TEXT.starting}
        </p>
      )}
      {showImage && imageBox}
      {state === 'live' && <Readout readout={session.readout} />}
      {portrait && <FailureNotice failure={{ reason: 'portrait_required' }} />}
      {state === 'captured' && session.captured !== null && (
        <CaptureSummary result={session.captured} />
      )}
      {(state === 'live' || frozen) && bearing && northFirst && yawBar()}
      {state === 'failed' && session.failure !== null && (
        <FailureNotice failure={session.failure} />
      )}
      {state !== 'failed' && session.notice !== null && <FailureNotice failure={session.notice} />}
      <ControlBar controls={barControls} />
      {hostedAction}
      {state === 'live' && (
        <p data-part="hint" style={text}>
          {SCREEN_TEXT.liveHint}
        </p>
      )}
      {frozen && frozenHint}
      {(state === 'live' || frozen) && bearing && !northFirst && yawBar()}
      {state === 'live' && <LimitsNote />}
      {(state === 'live' || frozen) && bearing && (
        <KnownAzimuthForm onSubmit={(from) => onAction({ kind: 'establishYaw', from })} />
      )}
    </div>
  );
}
