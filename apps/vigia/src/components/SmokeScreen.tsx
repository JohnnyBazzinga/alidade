// The Smoke screen, the first screen. In every state its first line is the not-calling sentence
// (Req 14.5, 22.16 (c)). (design §9, D23, D26.3; Req 4.5, 4.11, 4.12, 5.4, 5.5, 6.12, 7.2
// to 7.5, 14.5, 16.1, 17.1), in Mira's order. With no smoke: the title "Nothing on the horizon", the
// dial whose yellow button is "Sight the smoke", the smoke's state in small capitals, two tiles (add
// a sighting someone sent; this phone's data and mode). With a smoke:
// right after a capture the dial of the saved bearing and its numeral; the smoke's state and, with
// one sighting, "One sighting gives a direction, not a place." as its title; the position with its
// 95 % radius when there is one, every warning that applies, where to sight from next; "Sight the
// smoke"; the Inbox; "Details and limits" and "Data and mode" as two tiles that open in place; and the primary action above the tabs, "Sight the smoke" or, right after a
// capture, "Send this sighting".
import { useState, type ReactNode } from 'react';
import {
  checkStatement,
  disagreementStatement,
  incidentStatement,
} from '../math/assessment/statements';
import type { Assessment } from '../math/assessment/assess';
import { ageText, clockTextUtc } from '../math/civil-time';
import { directionText, savedLineText } from '../math/fix/format';
import type { Incident } from '../math/incident/incident-state';
import {
  COMPASS_ONE_LINE_TEXT,
  HOME_LEAD,
  HOME_TITLE,
  NEXT_HERE_LINE,
  NEXT_HERE_TITLE,
  NEXT_AGAIN_TITLE,
  NEXT_ASK_LINE,
  NEXT_ASK_TITLE,
  NEXT_BACK_LINE,
  NEXT_BACK_TITLE,
  NEXT_MOVE_LINE,
  WAITING_LINE,
  NEXT_SEND_LINE,
  NEXT_SEND_TITLE,
  NOT_CALLING_LINE_TEXT,
  expiredLineText,
  SIM_SEND_ACROSS_TEXT,
  smokeStateCaption,
} from '../math/texts';
import { useBackViews } from './back-history';
import { AdviceView } from './AdviceView';
import { DeleteAllDialog } from './DeleteAllDialog';
import { DeleteSmokeDialog } from './DeleteSmokeDialog';
import { buildVersionText } from './build-version';
import { placesOf } from '../math/assessment/places';
import { PLACE_FLOOR_M } from '../defaults';
import { sightFromHereLine } from '../math/fix/sight-from-here';
import { useEnvironment } from './environment';
import { FailureNotice } from './FailureNotice';
import { FixWordsView } from './FixWordsView';
import { LimitsBlock } from './LimitsBlock';
import { Icon, ROLE_VARS, useMarkView } from '@alidade/ui';
import { BearingDial, HomeDial } from './art/Dials';
import { HeadlineFirst, InlineIcon, NavRow, OptionWords } from './cards/parts';
import { LOOK, SHAPE } from './look';
import { PrimaryAction } from './PrimaryAction';
import { useStore, useVigia, type OpenView, type OwnPosition } from './store';

export interface SmokeScreenProps {
  readonly onSight: () => void;
  readonly onInbox: () => void;
  readonly onPrivacy: () => void;
  /** "Show on map": opens the Map tab (Req 6.12). */
  readonly onShowMap?: () => void;
  /** "Send this sighting": opens the Share sheet for that sighting (Req 4.11). */
  readonly onSend?: (sightingId: string) => void;
  /** Right after a capture: "Sighting saved: …" and "Send this sighting" as the primary action. */
  readonly saved?: { readonly sightingId: string };
  /** Right after a join, an add or a new smoke: the one line of Req 4.12. */
  readonly statusLine?: string;
  /** "This phone" / "Simulator", shown only when the browser has motion sensors (Req 17.1). */
  readonly modeControl?: ReactNode;
  /** In Simulation mode, with nothing sighted on this phone: the reviewer's path (task 21.5). */
  readonly reviewerPath?: ReactNode;
  /**
   * In Simulation mode the second place is the other post, another phone: the first card says so
   * and goes there (2026-11-28, both reviewers; on a laptop the phone cannot walk sideways).
   */
  readonly move?: { readonly title: string; readonly line: string; readonly onGo: () => void };
  /**
   * In Simulation mode, when every other phone has sighted: sending is the next step, so "Send this
   * sighting" is the yellow card and there is no card to go elsewhere (2026-11-28).
   */
  readonly sendIsNext?: boolean;
  /**
   * `false`: this post's sighting has already reached the phone with the position, so the line
   * "Each post is its own phone" is not shown (Req 22.19 (i), amended 2026-12-01). Default: shown.
   */
  readonly sendStillToSend?: boolean;
}

/** The failures of the solve after which the advice is to move sideways (Req 7.5). */
const MOVE_SIDEWAYS_AFTER = ['singular_geometry', 'colocated_observers'];

const plural = (n: number, one: string, many: string) => `${n} ${n === 1 ? one : many}`;

function startedText(incident: Incident, nowUtcMs: number): string {
  return `Smoke started ${clockTextUtc(incident.createdUtcMs)}, ${ageText(nowUtcMs - incident.createdUtcMs)}`;
}

/** The first view of the result (Req 6.12) and, apart, what goes under "Details and limits". */
function resultParts({
  view,
  assessment,
  nowUtcMs,
  ownPosition,
  parameters,
  onShowMap,
}: {
  readonly view: OpenView;
  readonly assessment: Assessment;
  readonly nowUtcMs: number;
  readonly ownPosition: OwnPosition | null;
  readonly parameters: ReturnType<typeof useEnvironment>['parameters'];
  readonly onShowMap: (() => void) | undefined;
}): { readonly first: ReactNode; readonly details: ReactNode } {
  const usedCount = assessment.used.length;
  const fix = assessment.fix;
  const fixOk = fix !== null && fix.ok;
  // Every sighting was received: the person on this phone is the one who sights next (Req 22.24),
  // so with one used sighting the schematic is not offered.
  const receivedOnly =
    view.incident.entries.length > 0 &&
    view.incident.entries.every((e) => e.sighting.origin === 'received');
  // Lines that cross behind both observers: a compass is off, so no word about the place (Req 6.14).
  const opensAway = assessment.disagreement === 'opens_away';
  const showAdvice =
    view.advice !== null &&
    !opensAway &&
    !(usedCount === 1 && receivedOnly) &&
    (usedCount === 1 || (fix !== null && (fix.ok || MOVE_SIDEWAYS_AFTER.includes(fix.reason))));
  const diverging = assessment.disagreement === 'diverging' || opensAway;
  const level = assessment.checkLevel;
  // With a Fix, the sentence for two or three is the warning that applies; the longer one for
  // four or more is under the disclosure. Without a Fix every sentence is the first view's.
  const checkInFirst = usedCount > 0 && (!fixOk || level === 'two' || level === 'three');
  // With one sighting the sentence is the screen's title (Mira), not a card.
  const checkCard = checkInFirst && usedCount !== 1 && !opensAway;
  const advice = showAdvice && view.advice !== null ? <AdviceView advice={view.advice} /> : null;

  const first = (
    <>
      {diverging && (
        <div style={LOOK.alertPanel}>
          <p data-testid="disagreement" style={LOOK.alertText}>
            <InlineIcon name="warning" colour={ROLE_VARS.warnIcon} />
            {disagreementStatement(assessment.disagreement, assessment.checkLevel)}
          </p>
        </div>
      )}
      {fixOk && (
        <FixWordsView
          part="first"
          fix={fix.value}
          assessment={assessment}
          nowUtcMs={nowUtcMs}
          ownPosition={ownPosition}
          parameters={parameters}
        />
      )}
      {fix !== null && !fix.ok && !opensAway && <FailureNotice failure={fix} />}
      {usedCount === 0 && view.incident.entries.length > 0 && (
        <div style={LOOK.statusCard('warning')}>
          <p style={LOOK.alertText}>
            <InlineIcon name="warning" colour={ROLE_VARS.warnIcon} />
            None of these sightings is used; the Sightings tab says why each was set aside.
          </p>
        </div>
      )}
      {/* The sentence for one, two or three sightings is the warning of the state (Req 22.6). */}
      {checkCard && (
        <div style={LOOK.statusCard('warning')}>
          <p data-testid="check-statement" style={{ ...LOOK.text, color: ROLE_VARS.warnInk }}>
            <InlineIcon name="warning" colour={ROLE_VARS.warnIcon} />
            {checkStatement(level)}
          </p>
        </div>
      )}
      {fixOk && onShowMap !== undefined && (
        <button type="button" onClick={onShowMap} style={LOOK.button}>
          <Icon name="map" />
          Show on map
        </button>
      )}
      {/* No Fix: where to sight from next is what the user needs (Req 7.4, 7.5). */}
      {!fixOk && advice}
      {usedCount > 0 && (
        <p
          style={{
            ...LOOK.dim,
            fontSize: 13,
            display: 'flex',
            alignItems: 'center',
            gap: 10,
            padding: '0 4px',
          }}
        >
          <Icon name="compass" style={{ width: 20, height: 20, color: ROLE_VARS.inkDim }} />
          {COMPASS_ONE_LINE_TEXT}
        </p>
      )}
    </>
  );

  const details = (
    <>
      {fixOk && (
        <FixWordsView
          part="details"
          fix={fix.value}
          assessment={assessment}
          nowUtcMs={nowUtcMs}
          ownPosition={ownPosition}
          parameters={parameters}
        />
      )}
      {usedCount > 0 && !checkInFirst && (
        <p data-testid="check-statement" style={LOOK.text}>
          {checkStatement(level)}
        </p>
      )}
      {usedCount > 0 && <LimitsBlock withFix={fixOk} />}
      <p style={LOOK.dim}>{incidentStatement()}</p>
      {fixOk && advice}
    </>
  );
  return { first, details };
}

/** A tile of two lines (Mira): a small line that says what it is for, a bold line that says it. */
function TwoLineTile({
  small,
  big,
  onClick,
  expanded,
  testId,
  label,
}: {
  readonly small: string;
  readonly big: string;
  readonly onClick: () => void;
  readonly expanded?: boolean;
  readonly testId?: string;
  /** The control's name, where the two lines say it in another order. */
  readonly label?: string;
}) {
  return (
    <button
      type="button"
      onClick={onClick}
      {...(label === undefined ? {} : { 'aria-label': label })}
      {...(expanded === undefined ? {} : { 'aria-expanded': expanded })}
      {...(testId === undefined ? {} : { 'data-testid': testId })}
      style={{
        ...LOOK.tile,
        flexDirection: 'column',
        alignItems: 'flex-start',
        justifyContent: 'center',
        gap: 2,
        minHeight: 60,
        padding: '6px 14px',
      }}
    >
      <span style={{ fontSize: 12, fontWeight: 400, color: ROLE_VARS.inkDim }}>{small}</span>
      <span>{big}</span>
    </button>
  );
}

/** A tile that opens in place (Mira's "Details and limits"), its chevron saying whether it is open. */
function OpenTile({
  label,
  open,
  onClick,
}: {
  readonly label: string;
  readonly open: boolean;
  readonly onClick: () => void;
}) {
  return (
    <button
      type="button"
      aria-expanded={open}
      onClick={onClick}
      style={{ ...LOOK.tile, justifyContent: 'space-between', minHeight: 60, padding: '6px 14px' }}
    >
      <span>{label}</span>
      <Icon
        name="chevron-down"
        style={{
          width: 14,
          height: 14,
          color: ROLE_VARS.inkDim,
          transform: open ? 'rotate(180deg)' : 'none',
        }}
      />
    </button>
  );
}

/** The bearing just saved (Mira): its dial, "Sighting saved", the numeral and its 1-sigma. */
function SavedHead({
  azimuthRad,
  sigmaRad,
  returning,
}: {
  readonly azimuthRad: number;
  readonly sigmaRad: number;
  /** Not right after the capture: the caption names the sighting and its age instead. */
  readonly returning?: string;
}) {
  const line = savedLineText(azimuthRad, sigmaRad);
  const direction = directionText(azimuthRad, sigmaRad);
  if (!line.ok || !direction.ok) return null;
  // "33.4° ± 2.1°": the numeral, and its 1-sigma under it.
  const [numeral = '', sigma = ''] = direction.value.split(' ± ');
  return (
    <section
      data-testid="saved-head"
      style={{ display: 'flex', alignItems: 'center', gap: 16, flexWrap: 'wrap' }}
    >
      <BearingDial
        azimuthRad={azimuthRad}
        sizePx={150}
        face
        label={`Compass dial with the saved direction, ${numeral.replace('°', '')} degrees`}
      />
      <div style={{ display: 'flex', flexDirection: 'column', gap: 6, flex: '1 1 0', minWidth: 0 }}>
        {/* The words of Req 4.11, in small capitals; the numeral says the direction again. When
            the user comes back to the screen later (Req 22.18), the sighting and its age. */}
        {returning === undefined ? (
          <p
            data-testid="status-line"
            aria-label={line.value}
            style={{
              ...LOOK.caption,
              display: 'flex',
              alignItems: 'center',
              gap: 6,
              color: ROLE_VARS.okInk,
            }}
          >
            <Icon name="check" style={{ width: 14, height: 14 }} />
            Sighting saved
          </p>
        ) : (
          <p data-testid="sighting-age" style={LOOK.caption}>
            {returning}
          </p>
        )}
        <p style={{ ...LOOK.numeral, fontSize: 54, letterSpacing: '-2px' }}>{numeral}</p>
        <p style={{ ...LOOK.caption, fontSize: 13, letterSpacing: 0 }}>{`± ${sigma} · true`}</p>
      </div>
    </section>
  );
}

export function SmokeScreen({
  onSight,
  onInbox,
  onPrivacy,
  onShowMap,
  onSend,
  saved,
  statusLine,
  modeControl,
  reviewerPath,
  move,
  sendIsNext: sendIsNextProp = false,
  sendStillToSend = true,
}: SmokeScreenProps) {
  const store = useStore();
  const environment = useEnvironment();
  const snapshot = useVigia();
  const [confirmingDelete, setConfirmingDelete] = useState(false);
  // The smoke whose "Delete this smoke" is being confirmed, if any (Req 4.16): one at a time.
  const [deletingSmokeId, setDeletingSmokeId] = useState<string | null>(null);
  const [dataOpen, setDataOpen] = useState(false);
  const [detailsOpen, setDetailsOpen] = useState(false);
  // What is open is a view of the phone's Back, in the order it was opened (Req 22.20 (g2)): Back
  // closes the confirmation, then the panel it is in. Closing a panel closes its question.
  const toggleData = (): void => {
    if (dataOpen) setConfirmingDelete(false);
    setDataOpen(!dataOpen);
  };
  const toggleDetails = (): void => {
    if (detailsOpen) setDeletingSmokeId(null);
    setDetailsOpen(!detailsOpen);
  };
  useBackViews([
    ...(dataOpen ? [{ key: 'data', onBack: () => setDataOpen(false) }] : []),
    ...(dataOpen && confirmingDelete
      ? [{ key: 'delete-all', onBack: () => setConfirmingDelete(false) }]
      : []),
    ...(detailsOpen ? [{ key: 'details', onBack: () => setDetailsOpen(false) }] : []),
    ...(deletingSmokeId !== null
      ? [{ key: `delete-smoke:${deletingSmokeId}`, onBack: () => setDeletingSmokeId(null) }]
      : []),
  ]);
  // A confirmation takes the place of the control that asked for it: a double tap must not confirm
  // (Req 22.27).
  useMarkView(`smoke:${confirmingDelete}:${deletingSmokeId ?? ''}`);
  const { open, nowUtcMs, inbox, notices, state, ownPosition } = snapshot;
  const others = state.incidents.filter((i) => i.incidentId !== state.openIncidentId);
  // The sighting just saved is shown only for the smoke that holds it, the open one (Req 4.18):
  // another smoke's bearing is not this smoke's, whatever the route still remembers.
  const savedEntry =
    saved === undefined || open === null
      ? undefined
      : open.incident.entries.find((e) => e.sighting.sightingId === saved.sightingId);
  const usedCount = open !== null && open.assessment.ok ? open.assessment.value.used.length : 0;
  const located =
    open !== null &&
    open.assessment.ok &&
    open.assessment.value.fix !== null &&
    open.assessment.value.fix.ok;
  // Req 6.15, 6.16: the counts of the caption, and whether the position is rough.
  const captionFix =
    open !== null && open.assessment.ok && open.assessment.value.fix?.ok === true
      ? open.assessment.value.fix.value
      : null;
  const captionDetail =
    open !== null && open.assessment.ok
      ? {
          storedCount: open.incident.entries.length,
          placeCount: placesOf(
            open.assessment.value.used.map((e) => e.sighting.bearing),
            PLACE_FLOOR_M,
          ).length,
          rough: captionFix !== null && captionFix.warnings.includes('poor_geometry'),
        }
      : {};
  const parts =
    open !== null && open.assessment.ok
      ? resultParts({
          view: open,
          assessment: open.assessment.value,
          nowUtcMs,
          ownPosition,
          parameters: environment.parameters,
          // In the action row when it is the primary action, not twice.
          // (With a position there is no single sighting, so this is `mapIsPrimary` below.)
          onShowMap:
            located && !(saved !== undefined && savedEntry !== undefined) ? undefined : onShowMap,
        })
      : null;
  // One used sighting and no position (Req 22.18): the screen shows the two next steps, as cards,
  // however the user got here (a capture, a Close, a tab, a reload), and no fixed action row.
  const single =
    open !== null && open.assessment.ok && usedCount === 1 && !located
      ? open.assessment.value.used[0]
      : undefined;
  // Every sighting the smoke holds came from another phone and none was taken here: the person on
  // this phone is at another place, which is what the smoke needs (Req 22.18 as amended 2026-12-01).
  const receivedOnly =
    open !== null &&
    open.incident.entries.length > 0 &&
    open.incident.entries.every((e) => e.sighting.origin === 'received');
  // The sighter's cards (Req 22.18 as amended 2026-12-01): another person first, then another
  // viewpoint. The Simulator's cards (a post to go to, or only "Send") and the second person's
  // keep their own words and order.
  // A smoke whose sightings were all received always offers "Sight it from here": the Simulator's
  // "send is next" does not apply to it (Req 22.24 wins over Req 22.19 (a); Req 22.25).
  const sendIsNext = sendIsNextProp && !receivedOnly;
  const asking = !sendIsNext && move === undefined && !receivedOnly;
  const moveTitle = move?.title ?? NEXT_HERE_TITLE;
  // Req 4.22: with this phone's position known, the measured distances to the newest sighting that
  // was received, instead of the fixed line.
  const newestReceived =
    receivedOnly && ownPosition !== null && open !== null
      ? open.incident.entries
          .filter((e) => !e.hidden)
          .reduce<(typeof open.incident.entries)[number] | undefined>(
            (newest, e) =>
              newest === undefined ||
              e.sighting.bearing.timeUtcMs >= newest.sighting.bearing.timeUtcMs
                ? e
                : newest,
            undefined,
          )
      : undefined;
  const measuredLine =
    newestReceived !== undefined && ownPosition !== null
      ? sightFromHereLine(ownPosition.position, newestReceived.sighting.bearing)
      : null;
  const moveLine = move?.line ?? measuredLine ?? NEXT_HERE_LINE;
  // Req 22.23: a result that holds a sighting received from someone, and a sighting of this phone
  // that was never shared (the newest one, none set aside): the way to send it back.
  const sendBack =
    located && open !== null && open.incident.entries.some((e) => e.sighting.origin === 'received')
      ? open.incident.entries
          .filter((e) => e.sighting.origin === 'local' && !e.hidden && e.shared.length === 0)
          .reduce<(typeof open.incident.entries)[number] | undefined>(
            (newest, e) =>
              newest === undefined ||
              e.sighting.bearing.timeUtcMs >= newest.sighting.bearing.timeUtcMs
                ? e
                : newest,
            undefined,
          )
      : undefined;
  // Right after a capture with more than one sighting, "Send this sighting" is the primary action
  // and this one is secondary.
  const sendIsPrimary = saved !== undefined && savedEntry !== undefined && single === undefined;
  // With a position, the next thing to do is to see it: "Show on map" is the primary action and
  // "Sight the smoke" a secondary one (2026-11-28, both reviewers).
  const mapIsPrimary = located && !sendIsPrimary && onShowMap !== undefined;
  const sightIsPrimary = !sendIsPrimary && !mapIsPrimary;
  // A sighting waiting in the Inbox is the next step while only one is used (2026-11-28).
  const waitingIsPrimary = inbox.length > 0 && single !== undefined;
  const sightButton = (
    <button
      type="button"
      {...(sightIsPrimary ? { 'data-primary': 'true' } : {})}
      onClick={onSight}
      style={
        sightIsPrimary
          ? LOOK.primaryButton
          : { ...LOOK.button, minHeight: 56, fontSize: 17, fontWeight: 800, flex: '0 0 auto' }
      }
    >
      <Icon name="crosshair" />
      Sight the smoke
    </button>
  );
  const modeWord = environment.mode === 'simulation' ? 'Simulator' : 'This phone';
  // A panel that is closed is kept in the page, hidden, as a closed `details` keeps its contents.
  const dataPanel = (
    <section
      data-testid="data-and-mode"
      data-disclosure={`This phone's data and mode: ${modeWord}`}
      aria-label={`This phone's data and mode: ${modeWord}`}
      hidden={!dataOpen}
      style={dataOpen ? LOOK.card : { display: 'none' }}
    >
      {confirmingDelete ? (
        <DeleteAllDialog
          backupExists={snapshot.hasBackup}
          onConfirm={() => {
            store.dispatch({ kind: 'deleteAll' });
            setConfirmingDelete(false);
          }}
          onCancel={() => setConfirmingDelete(false)}
        />
      ) : (
        <button type="button" onClick={() => setConfirmingDelete(true)} style={LOOK.dangerButton}>
          <Icon name="trash" />
          Delete everything on this phone
        </button>
      )}
      <button type="button" onClick={onPrivacy} style={LOOK.button}>
        What leaves this phone
      </button>
      {modeControl}
      <p data-testid="version" style={{ ...LOOK.dim, fontSize: 13 }}>
        {buildVersionText()}
      </p>
    </section>
  );
  const dataTile = (
    <TwoLineTile
      small="Data and mode"
      big={modeWord}
      expanded={dataOpen}
      testId="data-tile"
      onClick={toggleData}
    />
  );

  /** Mira's yellow card: the next step among cards. */
  const yellowCard = {
    border: 'none',
    background: ROLE_VARS.primary,
    color: ROLE_VARS.primaryInk,
    boxShadow: SHAPE.primaryShadow,
  } as const;
  const waitingCard =
    inbox.length > 0 ? (
      <button
        type="button"
        data-testid="waiting-card"
        data-choice="true"
        {...(waitingIsPrimary ? { 'data-primary': 'true' } : {})}
        aria-label={`${inbox.length} ${inbox.length === 1 ? 'sighting' : 'sightings'} waiting: add`}
        onClick={onInbox}
        style={{
          ...LOOK.optionButton,
          minHeight: 76,
          ...(waitingIsPrimary ? yellowCard : {}),
        }}
      >
        <OptionWords
          icon="inbox"
          title={`${inbox.length} ${inbox.length === 1 ? 'sighting' : 'sightings'} waiting`}
          sub={WAITING_LINE}
          dim={!waitingIsPrimary}
        />
      </button>
    ) : null;

  return (
    <section data-testid="smoke-screen" style={LOOK.stack}>
      {/* The not-calling line (Req 14.5, 22.16 (c)): the first thing of the screen, once. */}
      <p
        role="note"
        data-testid="not-calling"
        style={{
          ...LOOK.text,
          fontSize: 13,
          lineHeight: 1.4,
          padding: '10px 14px',
          borderRadius: SHAPE.tileRadius,
          background: ROLE_VARS.dangerTint,
          color: ROLE_VARS.dangerInk,
        }}
      >
        <InlineIcon name="shield" colour={ROLE_VARS.dangerIcon} />
        <HeadlineFirst text={NOT_CALLING_LINE_TEXT} />
      </p>
      {waitingCard}
      {snapshot.expiredSmokes > 0 && (
        <div style={LOOK.statusCard('info')}>
          <p data-testid="expired-line" style={{ ...LOOK.text, color: ROLE_VARS.infoInk }}>
            <InlineIcon name="info" colour={ROLE_VARS.infoIcon} />
            {expiredLineText(snapshot.expiredSmokes, environment.parameters.incidentRetentionMs)}
          </p>
        </div>
      )}
      {statusLine !== undefined && single === undefined && (
        <div style={LOOK.statusCard('info')}>
          <p data-testid="status-line" style={{ ...LOOK.text, color: ROLE_VARS.infoInk }}>
            <InlineIcon name="info" colour={ROLE_VARS.infoIcon} />
            {statusLine}
          </p>
        </div>
      )}
      {savedEntry !== undefined ? (
        <SavedHead
          azimuthRad={savedEntry.sighting.bearing.azimuthRad}
          sigmaRad={savedEntry.sighting.bearing.azimuthSigmaRad}
        />
      ) : (
        single !== undefined && (
          <SavedHead
            azimuthRad={single.sighting.bearing.azimuthRad}
            sigmaRad={single.sighting.bearing.azimuthSigmaRad}
            returning={`Sighting 1 · ${ageText(nowUtcMs - single.sighting.bearing.timeUtcMs)}`}
          />
        )
      )}
      {open === null ? (
        <>
          <div style={{ display: 'flex', flexDirection: 'column', gap: 8 }}>
            <h1
              data-testid="home-title"
              style={{ ...LOOK.title, fontSize: 34, lineHeight: 1.05, letterSpacing: '-1.2px' }}
            >
              {HOME_TITLE}
            </h1>
            <p style={{ ...LOOK.dim, fontSize: 15 }}>{HOME_LEAD}</p>
          </div>
          <HomeDial onSight={onSight} />
          <p data-testid="smoke-state" style={{ ...LOOK.caption, textAlign: 'center' }}>
            {smokeStateCaption(0, false)}
          </p>
          <div style={LOOK.pair}>
            <TwoLineTile
              small="Someone sent me one"
              big={inbox.length > 0 ? `Add a sighting (${inbox.length} waiting)` : 'Add a sighting'}
              label={`Add a sighting someone sent me${inbox.length > 0 ? ` (${inbox.length} waiting)` : ''}`}
              onClick={onInbox}
            />
            {dataTile}
          </div>
          {dataPanel}
          {reviewerPath}
        </>
      ) : (
        <>
          {open.assessment.ok && (
            <div style={{ display: 'flex', flexDirection: 'column', gap: 8, paddingTop: 6 }}>
              <p data-testid="smoke-state" style={LOOK.caption}>
                {smokeStateCaption(usedCount, located, captionDetail)}
              </p>
              {/* In the Simulator, once every post has sighted: a post is a phone (Req 22.19 (i)). */}
              {sendIsNext && sendStillToSend && usedCount === 1 && !located && (
                <p data-testid="send-across" style={LOOK.dim}>
                  {SIM_SEND_ACROSS_TEXT}
                </p>
              )}
              {usedCount === 1 && !located && (
                <h1
                  data-testid="check-statement"
                  style={{ ...LOOK.title, fontSize: 24, lineHeight: 1.15, letterSpacing: '-0.7px' }}
                >
                  {checkStatement('one')}
                </h1>
              )}
            </div>
          )}
          {single !== undefined && (
            <div data-testid="next-step" style={{ ...LOOK.stack, gap: 10 }}>
              {asking ? (
                <>
                  <button
                    type="button"
                    {...(!waitingIsPrimary ? { 'data-primary': 'true' } : {})}
                    data-choice="true"
                    aria-label={NEXT_ASK_TITLE}
                    onClick={() => onSend?.(single.sighting.sightingId)}
                    style={{
                      ...LOOK.optionButton,
                      minHeight: 84,
                      ...(!waitingIsPrimary ? yellowCard : {}),
                    }}
                  >
                    <OptionWords
                      icon="send"
                      title={NEXT_ASK_TITLE}
                      sub={NEXT_ASK_LINE}
                      dim={waitingIsPrimary}
                    />
                  </button>
                  <button
                    type="button"
                    data-choice="true"
                    aria-label={NEXT_AGAIN_TITLE}
                    onClick={onSight}
                    style={{ ...LOOK.optionButton, minHeight: 84 }}
                  >
                    <OptionWords
                      icon="crosshair"
                      title={NEXT_AGAIN_TITLE}
                      sub={NEXT_MOVE_LINE}
                      dim
                    />
                  </button>
                </>
              ) : (
                <>
                  {!sendIsNext && (
                    <button
                      type="button"
                      {...(!waitingIsPrimary ? { 'data-primary': 'true' } : {})}
                      data-choice="true"
                      aria-label={moveTitle}
                      onClick={move?.onGo ?? onSight}
                      style={{
                        ...LOOK.optionButton,
                        minHeight: 84,
                        ...(!waitingIsPrimary ? yellowCard : {}),
                      }}
                    >
                      <OptionWords
                        icon="crosshair"
                        title={moveTitle}
                        sub={moveLine}
                        dim={waitingIsPrimary}
                      />
                    </button>
                  )}
                  {!receivedOnly && (
                    <button
                      type="button"
                      {...(sendIsNext && !waitingIsPrimary ? { 'data-primary': 'true' } : {})}
                      data-choice="true"
                      aria-label={NEXT_SEND_TITLE}
                      onClick={() => onSend?.(single.sighting.sightingId)}
                      style={{
                        ...LOOK.optionButton,
                        minHeight: 84,
                        ...(sendIsNext && !waitingIsPrimary ? yellowCard : {}),
                      }}
                    >
                      <OptionWords
                        icon="send"
                        title={NEXT_SEND_TITLE}
                        sub={NEXT_SEND_LINE}
                        dim={!(sendIsNext && !waitingIsPrimary)}
                      />
                    </button>
                  )}
                </>
              )}
              {/* The line of Req 4.12, under the step it is about, so that both steps stay in view. */}
              {statusLine !== undefined && (
                <div style={LOOK.statusCard('info')}>
                  <p
                    data-testid="status-line"
                    style={{ ...LOOK.text, fontSize: 14, color: ROLE_VARS.infoInk }}
                  >
                    <InlineIcon name="info" colour={ROLE_VARS.infoIcon} />
                    {statusLine}
                  </p>
                </div>
              )}
            </div>
          )}
          {open.assessment.ok ? parts?.first : <FailureNotice failure={open.assessment} />}
          {sendBack !== undefined && (
            <div data-testid="send-back" style={{ ...LOOK.stack, gap: 10 }}>
              <button
                type="button"
                data-choice="true"
                aria-label={NEXT_BACK_TITLE}
                onClick={() => onSend?.(sendBack.sighting.sightingId)}
                style={{ ...LOOK.optionButton, minHeight: 84 }}
              >
                <OptionWords icon="send" title={NEXT_BACK_TITLE} sub={NEXT_BACK_LINE} dim />
              </button>
            </div>
          )}
          {single === undefined && !sightIsPrimary && sightButton}
          <NavRow icon="inbox" onClick={onInbox}>
            Add a sighting someone sent me{inbox.length > 0 ? ` (${inbox.length} waiting)` : ''}
          </NavRow>
        </>
      )}
      {notices.map((notice) => (
        <FailureNotice
          key={notice.reason}
          failure={{ ok: false, reason: notice.reason }}
          {...(notice.count === undefined ? {} : { count: notice.count })}
        />
      ))}
      {open !== null && (
        <>
          <div style={LOOK.pair}>
            <OpenTile label="Details and limits" open={detailsOpen} onClick={toggleDetails} />
            {dataTile}
          </div>
          {
            <section
              data-testid="details-and-limits"
              data-disclosure="Details and limits"
              hidden={!detailsOpen}
              style={detailsOpen ? LOOK.card : { display: 'none' }}
            >
              <p style={LOOK.dim}>{startedText(open.incident, nowUtcMs)}</p>
              {open.assessment.ok && (
                <p style={LOOK.text}>
                  {plural(open.incident.entries.length, 'sighting', 'sightings')},{' '}
                  {open.assessment.value.used.length} used
                </p>
              )}
              {parts?.details}
              {deletingSmokeId === open.incident.incidentId ? (
                <DeleteSmokeDialog
                  sightingCount={open.incident.entries.length}
                  onConfirm={() => {
                    store.dispatch({
                      kind: 'deleteIncident',
                      incidentId: open.incident.incidentId,
                    });
                    setDeletingSmokeId(null);
                  }}
                  onCancel={() => setDeletingSmokeId(null)}
                />
              ) : (
                <button
                  type="button"
                  onClick={() => setDeletingSmokeId(open.incident.incidentId)}
                  style={LOOK.dangerButton}
                >
                  <Icon name="trash" />
                  Delete this smoke
                </button>
              )}
            </section>
          }
          {dataPanel}
        </>
      )}
      {others.length > 0 && (
        <section data-testid="other-smokes" style={LOOK.card}>
          <h2 style={LOOK.cardTitle}>Other smokes on this phone</h2>
          {others.map((incident) =>
            deletingSmokeId === incident.incidentId ? (
              <DeleteSmokeDialog
                key={incident.incidentId}
                sightingCount={incident.entries.length}
                onConfirm={() => {
                  store.dispatch({ kind: 'deleteIncident', incidentId: incident.incidentId });
                  setDeletingSmokeId(null);
                }}
                onCancel={() => setDeletingSmokeId(null)}
              />
            ) : (
              <div key={incident.incidentId} style={{ display: 'flex', gap: 10 }}>
                <button
                  type="button"
                  onClick={() =>
                    store.dispatch({ kind: 'openIncident', incidentId: incident.incidentId })
                  }
                  style={{ ...LOOK.button, flex: '1 1 auto' }}
                >
                  Open the smoke started {clockTextUtc(incident.createdUtcMs)} (
                  {plural(incident.entries.length, 'sighting', 'sightings')})
                </button>
                <button
                  type="button"
                  aria-label={`Delete the smoke started ${clockTextUtc(incident.createdUtcMs)}`}
                  onClick={() => setDeletingSmokeId(incident.incidentId)}
                  style={{ ...LOOK.dangerButton, flex: '0 0 auto' }}
                >
                  <Icon name="trash" />
                  Delete
                </button>
              </div>
            ),
          )}
        </section>
      )}
      {open !== null && single === undefined && (
        <PrimaryAction>
          {sendIsPrimary && savedEntry !== undefined ? (
            <button
              type="button"
              data-primary="true"
              onClick={() => onSend?.(savedEntry.sighting.sightingId)}
              style={LOOK.primaryButton}
            >
              <Icon name="send" />
              Send this sighting
            </button>
          ) : mapIsPrimary ? (
            <button
              type="button"
              data-primary="true"
              onClick={onShowMap}
              style={LOOK.primaryButton}
            >
              <Icon name="map" />
              Show on map
            </button>
          ) : (
            sightButton
          )}
        </PrimaryAction>
      )}
    </section>
  );
}
