import { describe, expect, it } from 'vitest';
import {
  AIM_LINE_TEXT,
  COMPASS_ONE_LINE_TEXT,
  countLineText,
  EMERGENCY_NOT_CALLING_TEXT,
  INBOX_WARNING_LINE_TEXT,
  JOIN_CONFIRM_TEXT,
  LEAVES_STATEMENT_TEXT,
  QR_ONE_LINE_TEXT,
  FIX_LIMITS_TEXT,
  NOT_CALLING_LINE_TEXT,
  SCENE_NOTE_TEXT,
  NOT_CALLING_TEXT,
  sightingGuidance,
  smokeStateCaption,
  sightingStillToSend,
  tooOldText,
  notOpenSmokeText,
  NOTHING_ADDED_TEXT,
  type PostState,
  TWO_SMOKES_TEXT,
  BEARING_LABEL,
  HOW_TO_STEPS,
  HOW_TO_TITLE,
  QR_VIEW_TITLE,
  QUESTION_TITLE,
  SCHEMATIC_TEXT,
  TAGLINE_TEXT,
  TIP_TITLE,
  UNCERTAINTY_LABEL,
} from './texts';

describe('the fixed sentences (Req 6.3, 14.5, 16.1, 16.2, 4.3)', () => {
  it('states what the 95 % ellipse does and does not say, and that compasses are off (Req 6.3, 16.1)', () => {
    expect(FIX_LIMITS_TEXT).toBe(
      'This is a 95 % region if every sighting was aimed at the same point and its errors are independent and as stated. Phone compasses are off by several degrees; setting north on the Sun or a landmark reduces that.',
    );
  });

  it('says that the app calls no one, on the first screen and beside the Emergency text (Req 14.5)', () => {
    expect(NOT_CALLING_TEXT).toBe(
      'This app does not call or notify anyone. If there is fire, call the emergency number first.',
    );
    expect(EMERGENCY_NOT_CALLING_TEXT).toBe(
      'This app does not call or notify anyone. Call the emergency number; this text only helps you say where the smoke is.',
    );
    for (const text of [NOT_CALLING_TEXT, EMERGENCY_NOT_CALLING_TEXT]) {
      expect(text).not.toMatch(/\d{3}|tel:|dial/i);
    }
  });

  it('has the first sentence of the statement as the one line of the Smoke screen (Req 22.16 (c))', () => {
    expect(NOT_CALLING_LINE_TEXT).toBe('This app does not call or notify anyone.');
    expect(NOT_CALLING_TEXT.startsWith(`${NOT_CALLING_LINE_TEXT} `)).toBe(true);
    expect(EMERGENCY_NOT_CALLING_TEXT.startsWith(`${NOT_CALLING_LINE_TEXT} `)).toBe(true);
    expect(NOT_CALLING_LINE_TEXT).not.toMatch(/\d{3}|tel:|dial/i);
  });

  it('says that changing the scene loses the sightings of every simulated phone (Req 17.10)', () => {
    expect(SCENE_NOTE_TEXT).toBe(
      'Changing the scene starts again on every phone: their sightings are gone.',
    );
  });

  it('says how to aim at smoke, and adds the wind only when a wind reading is shown (Req 16.2, 13.5)', () => {
    const without = sightingGuidance(false);
    expect(without).toEqual([
      'Aim at the base of the smoke, where it meets the ground or the ridge, not at the top, which the wind has moved.',
      'Stand where the smoke is clearly in view.',
      'Hold the phone still until the readout says steady.',
    ]);
    const withWind = sightingGuidance(true);
    expect(withWind.slice(0, 3)).toEqual(without);
    expect(withWind[3]).toBe(
      'The smoke leans downwind, so aim lower down the column, at its base.',
    );
    expect(withWind).toHaveLength(4);
  });

  it('says that a second smoke column needs its own smoke (Req 4.3)', () => {
    expect(TWO_SMOKES_TEXT).toBe(
      'A second column of smoke seen from the same place needs a smoke of its own.',
    );
  });

  it('holds none of the words that would claim certainty (Req 6.3)', () => {
    for (const text of [
      FIX_LIMITS_TEXT,
      NOT_CALLING_TEXT,
      EMERGENCY_NOT_CALLING_TEXT,
      TWO_SMOKES_TEXT,
      ...sightingGuidance(true),
    ]) {
      expect(text).not.toMatch(/exact|located at|confirmed|precisely/i);
    }
  });
});

// Task 23 (2026-11-21): the sentences of the first-use flow on a phone.
describe('the sentences of the flow on a phone (Req 3.7, 4.8, 4.12, 6.12, 10.7, 10.11, 15.2, 15.7)', () => {
  it('has the aiming line, the one sentence on compasses and the warning line, word for word', () => {
    expect(AIM_LINE_TEXT).toBe('Aim at the base of the smoke');
    expect(COMPASS_ONE_LINE_TEXT).toBe('Phone compasses are off by several degrees.');
    expect(INBOX_WARNING_LINE_TEXT).toBe('Anyone can make a code; a wrong one moves the position.');
  });

  it('writes the line after a join, an add and a new smoke, in the singular for one', () => {
    expect(countLineText('joined', 3)).toBe('Joined: 3 sightings');
    expect(countLineText('joined', 1)).toBe('Joined: 1 sighting');
    expect(countLineText('added', 1)).toBe('Added: 1 sighting');
    expect(countLineText('opened', 2)).toBe('New smoke opened: 2 sightings');
  });

  it('is total: a number that is not a count gives a count of 0, never NaN', () => {
    for (const n of [Number.NaN, Number.POSITIVE_INFINITY, -3, 1.5]) {
      expect(countLineText('joined', n)).not.toMatch(/NaN|Infinity|undefined|null|-/);
    }
  });

  // The shrunk counterexample of P-2.6 (seed -226173570): 1e21 is an integer and printed as
  // "1e+21 sightings".
  it('writes a count too large for a count as 0, never in exponent form', () => {
    expect(countLineText('joined', 1e21)).toBe('Joined: 0 sightings');
    expect(countLineText('added', Number.MAX_SAFE_INTEGER)).toBe('Added: 0 sightings');
    expect(countLineText('opened', 32)).toBe('New smoke opened: 32 sightings');
  });

  it('says in the statement all that a code shows and that it cannot be taken back (Req 15.2)', () => {
    for (const part of [
      'about 1 m',
      'how well the phone knew',
      'when',
      'direction',
      'uncertainty',
      'which smoke',
      'cannot be taken back',
    ]) {
      expect(LEAVES_STATEMENT_TEXT).toContain(part);
    }
  });

  it('says the three things of Req 4.8 in at most two sentences', () => {
    expect(JOIN_CONFIRM_TEXT.split(/(?<=\.)\s+/)).toHaveLength(2);
    expect(JOIN_CONFIRM_TEXT).toMatch(/one position/);
    expect(JOIN_CONFIRM_TEXT).toMatch(/different/);
    expect(JOIN_CONFIRM_TEXT).toMatch(/cannot be undone|not taken back/);
  });

  it('says beside the QR that the other phone needs a connection, and names no emergency number', () => {
    expect(QR_ONE_LINE_TEXT).toMatch(/connection/);
    for (const t of [
      AIM_LINE_TEXT,
      COMPASS_ONE_LINE_TEXT,
      QR_ONE_LINE_TEXT,
      LEAVES_STATEMENT_TEXT,
    ]) {
      expect(t).not.toMatch(/\d{3}|tel:|dial|NaN|undefined|null/i);
    }
  });
});

// Req 22.15 (2026-11-22, the lead's new look): the only new strings of the Field look, word for word.
describe('the strings of the Field look (Req 22.15)', () => {
  it('has each one word for word', () => {
    expect(TAGLINE_TEXT).toBe('Help locate smoke with sightings from different places.');
    expect(QUESTION_TITLE).toBe('New sighting');
    expect(QR_VIEW_TITLE).toBe('QR code');
    expect(HOW_TO_TITLE).toBe('How to sight');
    expect(HOW_TO_STEPS).toEqual([
      'Hold the phone upright.',
      'Tap Start.',
      'Put the crosshair on the base of the smoke.',
    ]);
    expect(TIP_TITLE).toBe('Accuracy tip');
    expect(BEARING_LABEL).toBe('Bearing');
    expect(UNCERTAINTY_LABEL).toBe('Uncertainty (1-sigma)');
    expect(SCHEMATIC_TEXT).toEqual({
      stood: 'Where you stood',
      next: 'Where to go next',
      baseline: 'At least 1/3 of the distance',
      sight: 'Line of sight',
      smoke: 'Smoke',
      label: 'Schematic, not to scale: the distance is your estimate, not a measured position.',
    });
  });

  it('claims no certainty either (Req 6.3)', () => {
    for (const text of [
      TAGLINE_TEXT,
      ...HOW_TO_STEPS,
      TIP_TITLE,
      ...Object.values(SCHEMATIC_TEXT),
    ]) {
      expect(text).not.toMatch(/exact|located at|confirmed|precisely/i);
    }
  });
});

// Req 22.19 (i), amended 2026-12-01: the send-across line is for a post whose sighting has still to go.
describe('sightingStillToSend (Req 22.19 (i))', () => {
  const p = (id: string, more: Partial<PostState> = {}): PostState => ({
    id,
    name: id,
    sightings: 1,
    waiting: 0,
    located: false,
    ...more,
  });
  it('is true for every post that has sighted while no phone has a position', () => {
    const posts = [p('west'), p('east'), p('side')];
    for (const id of ['west', 'east', 'side']) expect(sightingStillToSend(posts, id)).toBe(true);
  });
  it('is false for a post with no sighting of its own and for an unknown post', () => {
    const posts = [p('west'), p('east', { sightings: 0 })];
    expect(sightingStillToSend(posts, 'east')).toBe(false);
    expect(sightingStillToSend(posts, 'nowhere')).toBe(false);
  });
  it('three posts after the first join: only the post that the located phone does not hold', () => {
    const posts = [
      p('west', { located: true, held: 2, inLocated: true }),
      p('east', { inLocated: false }),
      p('side', { inLocated: true }),
    ];
    expect(sightingStillToSend(posts, 'west')).toBe(false);
    expect(sightingStillToSend(posts, 'east')).toBe(true);
    expect(sightingStillToSend(posts, 'side')).toBe(false);
  });
  it('three posts after Done, and two posts after one send: no phone has anything to send', () => {
    const done = [
      p('west', { located: true, held: 3, inLocated: true }),
      p('east', { inLocated: true }),
      p('side', { inLocated: true }),
    ];
    for (const id of ['west', 'east', 'side']) expect(sightingStillToSend(done, id)).toBe(false);
    const two = [
      p('west', { located: true, held: 2, inLocated: true }),
      p('east', { inLocated: true }),
    ];
    for (const id of ['west', 'east']) expect(sightingStillToSend(two, id)).toBe(false);
  });
});

describe('the Inbox\u2019s words of 2026-12-01 (Req 4.19, 4.20)', () => {
  it('says what a card that is too old and a card that adds nothing say', () => {
    expect(tooOldText('70 days ago', 24 * 3_600_000)).toBe(
      'Too old to use: taken 70 days ago, and a sighting is kept for 24 hours.',
    );
    expect(tooOldText('2 h ago', 3_600_000)).toBe(
      'Too old to use: taken 2 h ago, and a sighting is kept for 1 hour.',
    );
    expect(NOTHING_ADDED_TEXT).toBe('Nothing added: it is already on this phone.');
    expect(notOpenSmokeText('14:13 UTC')).toBe('In the smoke started 14:13 UTC, not the one open.');
  });

  // The shrunk counterexample of P-2.6 for `tooOldText` (seed of 2026-12-01): a retention of
  // 1.79e308 ms printed its hours in exponent form.
  it('never writes a number in exponent form, whatever the retention (P-2.6 counterexample)', () => {
    expect(tooOldText('', Number.MAX_VALUE)).not.toMatch(/e[+-]?\d/);
    expect(tooOldText('', Number.NaN)).toMatch(/kept for 0 hours\.$/);
  });
});

// Req 6.15, 6.16, 22.28 (2026-12-02): the state caption counts places and says "rough position".
describe('smokeStateCaption with places and a rough position (Req 6.15, 6.16, 22.28)', () => {
  it('keeps the words of before when no detail is given', () => {
    expect(smokeStateCaption(2, true)).toBe('2 sightings · smoke located');
    expect(smokeStateCaption(1, false)).toBe('1 of 2 places · smoke not located');
    expect(smokeStateCaption(3, false)).toBe('3 sightings · smoke not located');
  });

  it('says how many were used of how many were stored, and from how many places', () => {
    expect(smokeStateCaption(4, true, { storedCount: 5, placeCount: 2 })).toBe(
      '4 of 5 sightings used, from 2 places · smoke located',
    );
  });

  it('says "from N places" with none set aside, and "1 place" for one', () => {
    expect(smokeStateCaption(2, true, { storedCount: 2, placeCount: 2 })).toBe(
      '2 sightings from 2 places · smoke located',
    );
    expect(smokeStateCaption(3, true, { storedCount: 3, placeCount: 1 })).toBe(
      '3 sightings from 1 place · smoke located',
    );
  });

  it('says "rough position" in place of "smoke located" when the geometry is poor', () => {
    expect(smokeStateCaption(2, true, { storedCount: 2, placeCount: 2, rough: true })).toBe(
      '2 sightings from 2 places · rough position',
    );
    expect(smokeStateCaption(2, true, { rough: true })).toBe('2 sightings · rough position');
  });

  it('says "rough position" only with a Fix', () => {
    expect(smokeStateCaption(2, false, { storedCount: 2, placeCount: 2, rough: true })).toBe(
      '2 sightings from 2 places · smoke not located',
    );
  });
});
