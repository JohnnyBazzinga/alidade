// The fixed sentences of the app (Req 4.3, 6.3, 14.5, 16.1, 16.2, design §7.8, §9). The
// statements by count are in `assessment/statements.ts`; the sentences built from numbers are in
// `fix/`. None names an emergency number, holds a link that dials, or claims certainty.

/** The assumption under which the ellipse is a 95 % region (Req 6.3): shown beside UI's limits note. */
export const FIX_ASSUMPTION_TEXT =
  'This is a 95 % region if every sighting was aimed at the same point and its errors are independent and as stated.';

/** What the 95 % ellipse does and does not say (Req 6.3, 16.1). */
export const FIX_LIMITS_TEXT = `${FIX_ASSUMPTION_TEXT} Phone compasses are off by several degrees; setting north on the Sun or a landmark reduces that.`;

/** On the Sight screen in Simulation mode (Req 3.3). */
export const SIMULATION_VALUES_TEXT =
  "In the simulator the camera's field of view and the tap's uncertainty are simulation values, not a phone's.";

/**
 * The one wording of the simulation (Req 14.7, 17.4): the first line of every Emergency text made
 * in Simulation mode, and the banner at the top of every screen. Req 14.7 fixes this wording, and
 * the banner's earlier one would have made the longest Emergency text 925 characters, over 900.
 */
export const SIMULATION_TEXT = 'SIMULATION: synthetic scene, not a real place.';

/** The first sentence of the statement: the one line at the top of the Smoke screen (Req 22.16 (c)). */
export const NOT_CALLING_LINE_TEXT = 'This app does not call or notify anyone.';

/** The whole statement; the Emergency tab's text begins with the same sentence (Req 14.5). */
export const NOT_CALLING_TEXT =
  'This app does not call or notify anyone. If there is fire, call the emergency number first.';

/** Beside the Emergency text (Req 14.5). */
export const EMERGENCY_NOT_CALLING_TEXT =
  'This app does not call or notify anyone. Call the emergency number; this text only helps you say where the smoke is.';

/** With the question "same smoke as before?" (Req 4.3). */
export const TWO_SMOKES_TEXT =
  'A second column of smoke seen from the same place needs a smoke of its own.';

/**
 * With the answer "it is the same smoke as the one I have open" (Req 4.8): what a join does, that
 * two different columns must not be joined, and that a join is not taken back.
 */
export const JOIN_CROSSES_TEXT =
  'Joining crosses all the sightings into one position, so two different columns of smoke must not be joined.';
export const JOIN_NOT_TAKEN_BACK_TEXT =
  'A join is not taken back: its sightings can still be hidden or deleted one by one.';

/**
 * The reviewer's path, on the first screen in Simulation mode while the phone in hand has sighted
 * nothing (task 21.5): the steps of the step line below, in the same count (Req 22.19 (f1), 2026-12-01):
 * one to sight from each post, then send, then add. A smoke is located by sightings from two posts,
 * joined on one phone by sending one of them and answering that it is the same smoke.
 */
const STEP_WORDS = ['zero', 'one', 'two', 'three', 'four', 'five', 'six', 'seven', 'eight'];

/** The number of steps of the path and of the step line for a scene of `postCount` posts. */
export function reviewerStepCount(postCount: number): number {
  const posts = Number.isInteger(postCount) && postCount >= 2 ? Math.min(postCount, 6) : 2;
  return posts + 2;
}

export function reviewerPathTitle(postCount: number): string {
  const n = reviewerStepCount(postCount);
  return `Try it in ${STEP_WORDS[n] ?? String(n)} steps`;
}

export function reviewerPathLines(postName: string, postCount: number): readonly string[] {
  const posts = reviewerStepCount(postCount) - 2;
  return [
    `Sight the smoke from here, the ${postName}.`,
    ...Array.from(
      { length: posts - 1 },
      () => 'Change to another post above, and sight the smoke again.',
    ),
    'Send one sighting to another phone.',
    'There, add it and answer that it is the same smoke.',
  ];
}

/** How to sight smoke (Req 16.2); the last sentence only when a wind reading is shown (Req 13.5). */
export function sightingGuidance(windShown: boolean): readonly string[] {
  const always = [
    'Aim at the base of the smoke, where it meets the ground or the ridge, not at the top, which the wind has moved.',
    'Stand where the smoke is clearly in view.',
    'Hold the phone still until the readout says steady.',
  ];
  return windShown
    ? [...always, 'The smoke leans downwind, so aim lower down the column, at its base.']
    : always;
}

/** What a sighting code holds, before the first Share of a session and in every Share (Req 15.2). */
export const CODE_HOLDS_TEXT =
  'A sighting code holds where you stood, to about 1 m, how well the phone knew that position, the time, the direction and its uncertainty, and which smoke it is of. Whoever holds the code sees where you stood and when. Once it has left this phone, it cannot be taken back.';

/** Which presentation of a code is for whom (Req 10.7, 10.8). */
export const LINK_PURPOSE_TEXT = 'The link is for someone far away who has a connection.';
export const QR_PURPOSE_TEXT =
  'The QR code is for someone beside you: it works only when the phones are together, and the other phone needs a connection to open the page.';
export const TEXT_PURPOSE_TEXT =
  'The text code is for a phone that has the app open, even with no connection.';

/** Where a code is added (Req 15.7). */
export const NO_PROOF_TEXT =
  "A code carries no proof of who made it: anyone who knows this smoke's identifier can make one that looks real, and a wrong one moves the position. Every sighting is listed with where it came from and when, and you can hide one.";

// ---- The first use on a phone (task 23, 2026-11-21; design D23) -------------------------------

/** The one visible line of the Sight screen (Req 3.7); the guidance is under "How to aim". */
export const AIM_LINE_TEXT = 'Aim at the base of the smoke';

/** The first screen with no smoke (Mira, 2026-11-27): its title and the line under it. */
export const HOME_TITLE = 'Nothing on the horizon';
export const HOME_LEAD = 'See smoke? Aim at its base and tap the sight.';

export interface CaptionDetail {
  /** Every sighting the smoke holds, hidden and set aside included. */
  readonly storedCount?: number;
  /** The places the used sightings were taken at (Req 6.16). */
  readonly placeCount?: number;
  /** The Fix has poor geometry: "rough position" in place of "smoke located" (Req 6.15). */
  readonly rough?: boolean;
}

/**
 * The line of small capitals over the smoke's state (Mira): how many places of the two that a
 * position needs, and whether the smoke is located. Written in sentence case; the screen draws it
 * in capitals.
 * With `detail` (Req 6.15, 6.16): the counts of stored sightings and of places, and "rough position".
 */
export function smokeStateCaption(
  usedCount: number,
  located: boolean,
  detail: CaptionDetail = {},
): string {
  // A count of sightings is small: a larger number is not one (and would print in exponent form).
  const small = (x: number | undefined): number | null =>
    x !== undefined && Number.isInteger(x) && x >= 0 && x <= MAX_COUNT_LINE ? x : null;
  const n = small(usedCount) ?? 0;
  const stored = small(detail.storedCount);
  const places = small(detail.placeCount);
  const state = located
    ? detail.rough === true
      ? 'rough position'
      : 'smoke located'
    : 'smoke not located';
  if (!located && n < 2) return `${n} of 2 places · ${state}`;
  const placesText = places === null ? '' : `${places} ${places === 1 ? 'place' : 'places'}`;
  if (stored !== null && stored > n && places !== null) {
    return `${n} of ${stored} sightings used, from ${placesText} · ${state}`;
  }
  return `${n} sightings${places === null ? '' : ` from ${placesText}`} · ${state}`;
}

/** What one simulated phone holds, for the reviewer's step line (Req 17.7). */
export interface PostState {
  readonly id: string;
  /** The Station's name, "West post". */
  readonly name: string;
  /** The sightings of the smoke it has open that were taken on that phone (not received). */
  readonly sightings: number;
  /** The sightings waiting in its Inbox. */
  readonly waiting: number;
  /** Its open smoke has a position. */
  readonly located: boolean;
  /**
   * How many sightings its open smoke holds, of any origin. When given, "Done" needs one from every
   * post (Req 22.19 (f3)); when left out, every post having sighted is enough.
   */
  readonly held?: number;
  /**
   * The phone with the position holds a sighting taken at this post (Req 22.19 (f4)). Left out
   * means no: such a post is asked to send.
   */
  readonly inLocated?: boolean;
}

const countOf = (n: number): number => (Number.isFinite(n) && n > 0 ? n : 0);

/**
 * The reviewer's step line under "You hold the phone at" (Req 17.7; 2026-11-28, both reviewers: a
 * judge did not know that a post is a phone, nor where a sent sighting went). Worked out from the
 * phones' state, so that it is right whatever the reviewer did: sight from one post, sight from
 * another, send one to the other phone, add it there, done. Total over any input.
 */
export function reviewerStep(posts: readonly PostState[], currentId: string): string {
  const here = posts.find((p) => p.id === currentId);
  const name = (p: PostState | undefined) => `the ${p?.name ?? 'other post'}`;
  // One step for each post to sight from, then send, then add (Req 22.19 (f1)).
  const total = reviewerStepCount(posts.length);
  const step = (n: number) => `Step ${n} of ${total}`;
  const hasSighted = (p: PostState) => countOf(p.sightings) > 0;
  if (posts.length === 0) return `${step(1)} · Sight the smoke from ${name(here)}`;
  const unsighted = posts.filter((p) => !hasSighted(p));
  const sightedCount = posts.length - unsighted.length;
  // "Done" only after the scene's sightings: every post has sighted, and the phone with the
  // position holds one from each (Req 22.19 (f3)).
  const located = posts.find(
    (p) =>
      p.located &&
      unsighted.length === 0 &&
      (p.held === undefined || countOf(p.held) >= posts.length),
  );
  if (located !== undefined) {
    return located.id === currentId
      ? 'Done · the smoke is located: Show on map'
      : `Done · the smoke is located on the phone at ${name(located)}`;
  }
  const waiting = posts.find((p) => countOf(p.waiting) > 0);
  if (waiting !== undefined) {
    return waiting.id === currentId
      ? `${step(total)} · Add the sighting waiting here: the same smoke`
      : `${step(total)} · Go to ${name(waiting)}: a sighting is waiting there`;
  }
  if (unsighted.length > 0) {
    if (sightedCount === 0) return `${step(1)} · Sight the smoke from ${name(here)}`;
    // The post the card names (App): this one while it has no sighting, else another with none.
    if (here !== undefined && !hasSighted(here)) {
      return `${step(sightedCount + 1)} · Sight the smoke from here, ${name(here)}`;
    }
    const next = unsighted.find((p) => p.id !== currentId) ?? unsighted[0];
    return `${step(sightedCount + 1)} · Sight it from ${name(next)}`;
  }
  // Every post has sighted. With a position somewhere, the posts whose sighting that phone does not
  // hold are the ones to send; a post it holds one from is not asked again (Req 22.19 (f4)).
  const holder = posts.find((p) => p.located);
  if (holder !== undefined) {
    const toSend = posts.filter((p) => p.id !== holder.id && p.inLocated !== true);
    const mine = toSend.find((p) => p.id === currentId);
    if (mine === undefined) {
      const first = toSend[0];
      if (first !== undefined) {
        return `${step(posts.length + 1)} · Go to ${name(first)}: its sighting must come here`;
      }
    } else {
      return `${step(posts.length + 1)} · Send this sighting to the phone at ${name(holder)}`;
    }
  }
  const other = posts.find((p) => p.id !== currentId);
  return `${step(posts.length + 1)} · Send this sighting to the phone at ${name(other)}`;
}

/**
 * Whether the sighting of the post `currentId` still has to go to another post (Req 22.19 (i),
 * amended 2026-12-01). With a position on some phone, a post other than that phone whose sighting
 * it does not hold; with no position anywhere, any post that has sighted. The same rule as the
 * step line's (f4), over the same state. Total over any input.
 */
export function sightingStillToSend(posts: readonly PostState[], currentId: string): boolean {
  const here = posts.find((p) => p.id === currentId);
  if (here === undefined || countOf(here.sightings) === 0) return false;
  const holder = posts.find((p) => p.located);
  if (holder === undefined) return true;
  return holder.id !== here.id && here.inLocated !== true;
}

/** In the first view of a Fix, where the limits note is in full under "Details and limits" (Req 6.12, 16.1). */
export const COMPASS_ONE_LINE_TEXT = 'Phone compasses are off by several degrees.';

/** The one visible line of an Inbox card; the whole text is `NO_PROOF_TEXT` under "Why check this?" (Req 15.7). */
export const INBOX_WARNING_LINE_TEXT = 'Anyone can make a code; a wrong one moves the position.';

/** Under "Why check this?", after `NO_PROOF_TEXT` (Req 4.8). */
export const JOIN_HIDE_TEXT =
  'Joining crosses the sightings for good, but a joined smoke’s sightings can still be hidden or deleted one by one.';

/** The confirmation of a join: the three things of Req 4.8 in two short sentences. */
export const JOIN_CONFIRM_TEXT =
  'Joining puts all the sightings into one position. Two different smokes must not be joined, and a join cannot be undone.';

/**
 * The title of the confirmation of a join, worded as the consequence of the answer just given
 * (Req 4.8 as amended 2026-12-01), and its two controls.
 */
export const JOIN_CONFIRM_TITLE = 'Add it to this smoke?';
export const JOIN_CONFIRM_YES = 'Add it to this smoke';
export const JOIN_CONFIRM_NO = 'Cancel';

/**
 * The card of a received sighting on a phone with no smoke open (Req 4.13, 2026-12-01): what the
 * person who opened the link is to do, in the words of the two judges' fix.
 */
export const INBOX_FIRST_TITLE = 'Someone sighted smoke and sent you its direction';
export const INBOX_FIRST_LINE =
  'Add it, then sight the same smoke from where you are. Two directions from two places give its position.';
export const INBOX_FIRST_ADD = 'Add it';

/** The text beside the link in the phone's share sheet (Req 10.1 as amended 2026-12-01). */
export const SHARE_MESSAGE_TEXT = 'I sighted smoke. Open this and sight it from where you are.';

/**
 * The line after a capture that started a smoke of its own because the open one is of the other
 * kind (Req 4.17, 2026-12-01): a simulated sighting never joins real ones, nor a real one simulated ones.
 */
export function kindLineText(mode: 'device' | 'simulation'): string {
  return mode === 'simulation'
    ? 'A simulated sighting cannot join real ones: it starts its own smoke.'
    : 'A real sighting cannot join simulated ones: it starts its own smoke.';
}

/**
 * One line when the expiry has removed smokes while the app was open (Req 4.21, 2026-12-01). `count`
 * is how many; `retentionMs` is the retention, written in whole hours as in `tooOldText`.
 */
export function expiredLineText(count: number, retentionMs: number): string {
  const n = Number.isInteger(count) && count >= 1 && count <= MAX_COUNT_LINE ? count : 1;
  const rounded =
    Number.isFinite(retentionMs) && retentionMs > 0 ? Math.round(retentionMs / 3_600_000) : 0;
  const hours = rounded <= MAX_COUNT_LINE ? rounded : 0;
  const age = `older than ${hours} ${hours === 1 ? 'hour' : 'hours'}`;
  return n === 1
    ? `A smoke ${age} was removed from this phone.`
    : `${n} smokes ${age} were removed from this phone.`;
}

/** The Sightings tab's statement when sightings are listed and every one is set aside (Req 22.26). */
export const NONE_USED_TEXT = 'None of these sightings is used: each says why.';

/** The text beside the link when the sighting was received, not taken here (Req 10.14, 2026-12-01). */
export const SHARE_FORWARD_TEXT =
  'Someone sighted smoke. Open this and sight it from where you are.';

/** The statement of what leaves, and what a code holds, for a sighting that came from someone else (Req 10.14). */
export const LEAVES_FORWARD_TEXT =
  'Whoever receives this code sees where the person who sent it stood (to about 1 m, and how well their phone knew it), when, the direction with its uncertainty, and which smoke. It cannot be taken back.';
export const CODE_HOLDS_FORWARD_TEXT =
  'A sighting code holds where the person who sent it stood, to about 1 m, how well their phone knew that position, the time, the direction and its uncertainty, and which smoke it is of. Whoever holds the code sees where they stood and when. Once it has left this phone, it cannot be taken back.';

/** The answer of Add to a card whose sighting this phone already holds (Req 4.19, 2026-12-01). */
export const NOTHING_ADDED_TEXT = 'Nothing added: it is already on this phone.';

/** Said after a card went into a smoke that is not the open one (Req 4.19); `started` is its clock text. */
export function notOpenSmokeText(started: string): string {
  return `In the smoke started ${started}, not the one open.`;
}

/**
 * The card of a code older than the retention (Req 4.20, 2026-12-01): `age` is the age text, and
 * the retention is written in whole hours.
 */
export function tooOldText(age: string, retentionMs: number): string {
  // Whole hours of a retention that is a parameter (24 h); anything that is not one reads as 0, so
  // that no number is ever written in exponent form (the counterexample of P-2.6, 1.79e308).
  const rounded =
    Number.isFinite(retentionMs) && retentionMs > 0 ? Math.round(retentionMs / 3_600_000) : 0;
  const hours = rounded <= MAX_COUNT_LINE ? rounded : 0;
  return `Too old to use: taken ${age}, and a sighting is kept for ${hours} ${hours === 1 ? 'hour' : 'hours'}.`;
}

/** The confirmation of opening a code as a new smoke here (Req 4.2). */
export const OPEN_NEW_CONFIRM_TEXT =
  'Open this as a new smoke on this phone? Its sightings will be listed with where they came from.';

/** What leaves with a code, always visible on the Share sheet (Req 15.2); the long text is `CODE_HOLDS_TEXT`. */
export const LEAVES_STATEMENT_TEXT =
  'Whoever receives this code sees where you stood (to about 1 m, and how well the phone knew it), when, the direction with its uncertainty, and which smoke. It cannot be taken back.';

/** Beside the QR (Req 10.7): the page has to be loaded by the other phone. */
export const QR_ONE_LINE_TEXT =
  'It works only when the phones are together, and the other phone needs a connection to open the page.';

/** The two choices and the disclosure of the Share sheet (Req 10.8, 10.11). */
export const SHARE_QR_LABEL = 'Show QR code (someone beside you)';
export const SHARE_SEND_LABEL = 'Send link (someone far away)';
export const SHARE_OTHER_LABEL = 'Other ways (no connection)';
/** The next step after one sighting (Req 22.18, 2026-11-28): two cards, each a title and a line. */
/**
 * The question after a second capture (2026-11-28, both reviewers): the capture is not saved until
 * it is answered, and leaving the question throws it away, so the caption and the control say so.
 */
export const QUESTION_CAPTION = 'Not saved yet';
export const DISCARD_CAPTURE_LABEL = 'Discard this sighting';

/** Under the Scene chooser of the Simulator, which is folded away (Req 17.10). */
export const SCENE_NOTE_TEXT =
  'Changing the scene starts again on every phone: their sightings are gone.';

/** In the Simulator the second place is the other post, which is another phone (2026-11-28). */
export const SIM_MOVE_LINE = 'Switches to the phone there';
/** The same card when the phone in hand has not sighted the smoke itself yet. */
export const SIM_HERE_LINE = 'This phone has not sighted it yet';

/** Under "1 of 2 places" once every post has sighted and the sighting is still to be sent (Req 22.19 (i)). */
export const SIM_SEND_ACROSS_TEXT = 'Each post is its own phone. Send this sighting across.';

/** The card at the top of the Smoke screen while a sighting waits in the Inbox (2026-11-28). */
export const WAITING_LINE = 'From another phone. Tap to add it.';

/**
 * The first card of the next step when every sighting of the smoke was received and none was taken
 * on this phone (Req 22.18 as amended 2026-12-01): the person here is at another place.
 */
export const NEXT_HERE_TITLE = 'Sight it from here';
export const NEXT_HERE_LINE = 'You are at another place: that is what it needs';

/**
 * The two cards after one sighting taken on this phone (Req 22.18 as amended 2026-12-01): another
 * person at another viewpoint first, since for a witness that is often better than moving.
 */
export const NEXT_ASK_TITLE = 'Ask someone at another viewpoint';
export const NEXT_ASK_LINE = 'Send this sighting';
export const NEXT_AGAIN_TITLE = 'Sight again from another safe viewpoint';
export const NEXT_MOVE_LINE = 'Walk or drive sideways first';
/** The Simulator's card, when every post has sighted (Req 22.19 (a)): the sighting itself. */
export const NEXT_SEND_TITLE = 'Send this sighting';
export const NEXT_SEND_LINE = 'For someone at another place';
/** The card under a result that holds a received sighting (Req 22.23). */
export const NEXT_BACK_TITLE = 'Send your sighting back';
export const NEXT_BACK_LINE = 'So that they see the position too';
/** The line on the Smoke screen after the Share sheet closes, while the smoke has one sighting. */
export const SENT_BACK_TEXT = 'Sent it? Ask them to send theirs back to see the position here too.';

/** The two choices as Mira's cards draw them: a title and, under it, for whom (2026-11-27). */
export const SHARE_QR_TITLE = 'Show QR code';
export const SHARE_QR_FOR = 'For someone beside you';
export const SHARE_SEND_TITLE = 'Send link';
export const SHARE_SEND_FOR = 'For someone far away';

// The Field look (Req 22.15, 2026-11-22): the only strings that the look adds.

/** The full header's tagline (Req 22.2). */
export const TAGLINE_TEXT = 'Help locate smoke with sightings from different places.';
/** The compact header's title of the question after a capture (Req 22.9). */
export const QUESTION_TITLE = 'New sighting';
/** The compact header's title of the QR view (Req 22.10). */
export const QR_VIEW_TITLE = 'QR code';
/** The how-to card before Start (Req 22.8). */
export const HOW_TO_TITLE = 'How to sight';
export const HOW_TO_STEPS = [
  'Hold the phone upright.',
  'Tap Start.',
  'Put the crosshair on the base of the smoke.',
] as const;
/** The tip card's title; its text is the limits line (Req 22.8). */
export const TIP_TITLE = 'Accuracy tip';
/** The labels of the question's Bearing card (Req 22.9). */
export const BEARING_LABEL = 'Bearing';
export const UNCERTAINTY_LABEL = 'Uncertainty (1-sigma)';
/** The schematic's labels and its name (Req 22.12). */
export const SCHEMATIC_TEXT = {
  stood: 'Where you stood',
  next: 'Where to go next',
  baseline: 'At least 1/3 of the distance',
  sight: 'Line of sight',
  smoke: 'Smoke',
  label: 'Schematic, not to scale: the distance is your estimate, not a measured position.',
} as const;

/** The largest count `countLineText` writes: far above `MAX_SIGHTINGS_PER_INCIDENT`. */
const MAX_COUNT_LINE = 1_000_000;

/**
 * The line after a join, an add or a new smoke (Req 4.12): `Joined: 3 sightings`. `n` is a count;
 * anything else reads as 0, so that no `NaN` is ever written.
 */
export function countLineText(kind: 'joined' | 'added' | 'opened', n: number): string {
  // A count of sightings is small: a larger number is not one (and would print in exponent form).
  const count = Number.isInteger(n) && n >= 0 && n <= MAX_COUNT_LINE ? n : 0;
  const what = `${count} ${count === 1 ? 'sighting' : 'sightings'}`;
  if (kind === 'joined') return `Joined: ${what}`;
  if (kind === 'added') return `Added: ${what}`;
  return `New smoke opened: ${what}`;
}

/**
 * Under a received sighting (2026-12-02): a link opened in the phone's other browser holds none of
 * this phone's sightings, because the page keeps them in the browser where they were taken.
 */
export const BROWSER_NOTE_TEXT =
  'Sightings live in the browser where they were taken. If you sighted this smoke already, open the link in that browser.';
