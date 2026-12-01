// The look of the screen (Req 13.1, 13.2, design §7.18, D17): an instrument's, not a dashboard's.
// Near-black slate surfaces, one brass accent, off-white tabular numerals in the numeric monospace
// stack (prose in the system sans, D36), thin ruled lines. Styles are inline objects built from these constants, so that a test
// can read them (a simulated DOM does no layout, Req 13.12). No web font, no image, no network.

import {
  MIN_READOUT_FONT_PX,
  MIN_TOUCH_TARGET_PX,
  PRIMARY_CONTROL_HEIGHT_PX,
  SPACING_PX,
} from '../defaults';
import { MAP_FIX } from '../math/map/map-style';
import type { Rgb } from '../math/contrast';
import { ROLES, roleVar, type Role } from './theme/roles';
import { instrument, SYSTEM_MONO, SYSTEM_SANS } from './theme/themes';

const I = instrument.colours;

/** Instrument's value of each token (hex): what the pairs of the palette are measured on. */
export const INSTRUMENT_TOKENS = {
  bg: I.bg,
  panel: I.card,
  raised: I.raised,
  ink: I.ink,
  inkDim: I.inkDim,
  brass: I.primary,
  brassInk: I.primaryInk,
  alert: I.warnInk,
  outline: I.reticleOutline,
  mapInk: I.mapInk,
  rule: I.rule,
} as const;

/** `var(--alidade-<role>)` for every role (Req 22.4): what a component writes in an inline style. */
export const ROLE_VARS = Object.fromEntries(ROLES.map((r) => [r, roleVar(r)])) as Readonly<
  Record<Role, string>
>;

/**
 * Today's tokens, as aliases of roles (Req 22.2): each is the `var()` of its role, so that a theme
 * chosen by the application reaches every component that uses it.
 */
export const COLOURS = {
  bg: ROLE_VARS.bg,
  panel: ROLE_VARS.card,
  raised: ROLE_VARS.raised,
  ink: ROLE_VARS.ink,
  inkDim: ROLE_VARS.inkDim,
  brass: ROLE_VARS.primary,
  brassInk: ROLE_VARS.primaryInk,
  alert: ROLE_VARS.warnInk,
  outline: ROLE_VARS.reticleOutline,
  mapInk: ROLE_VARS.mapInk,
  rule: ROLE_VARS.rule,
} as const;

/** The brass of the map's Fix is the theme's brass; `theme.test.tsx` checks the two copies. */
export const MAP_FIX_COLOUR = MAP_FIX;

export type ColourToken = keyof typeof COLOURS;

/**
 * Prose and the labels of controls (Req 13.4, design D36): the theme's body font (Req 22.16), and
 * the system's sans until a theme is applied, and in every theme but Mira.
 */
export const BODY_FONT_STACK = `var(--alidade-font-body, ${SYSTEM_SANS})`;

/** Readings, coordinates, bearings, distances in figures and codes, with tabular digits. */
export const NUMERIC_FONT_STACK = `var(--alidade-font-numeric, ${SYSTEM_MONO})`;

/** Mira's large numerals and titles (Req 22.16); the body font in every other theme. */
export const DISPLAY_FONT_STACK = `var(--alidade-font-display, ${SYSTEM_SANS})`;

/** The size of a sentence on Mira's screens (Req 22.20): the dial's intro, the tiles' words. */
export const MIRA_NOTE_PX = 15;

export const SIZES = {
  /** Numerals. */
  numeralPx: 32,
  /** Labels and units: at least `MIN_READOUT_FONT_PX` (Req 13.4). */
  labelPx: MIN_READOUT_FONT_PX,
  touchPx: MIN_TOUCH_TARGET_PX,
  primaryPx: PRIMARY_CONTROL_HEIGHT_PX,
  gapPx: SPACING_PX,
  /** The Reticle (Req 13.1): the core line, the dark outline on each side, the clear centre. */
  reticleCorePx: 2,
  reticleOutlinePx: 1,
  reticleGapPx: 8,
  reticleArmPx: 28,
  /** The Mark ring (Req 13.3). */
  markRingPx: 28,
  markRingCorePx: 2,
  markRingOutlinePx: 1,
} as const;

/** Parses `#RRGGBB`. */
export function hexToRgb(hex: string): Rgb {
  return {
    r: Number.parseInt(hex.slice(1, 3), 16),
    g: Number.parseInt(hex.slice(3, 5), 16),
    b: Number.parseInt(hex.slice(5, 7), 16),
  };
}

export interface PalettePair {
  readonly label: string;
  readonly foreground: string;
  readonly background: string;
}

const BLACK = '#000000';
const WHITE = '#FFFFFF';
const TEXT: readonly ColourToken[] = ['ink', 'inkDim', 'brass', 'alert'];
const SURFACES: readonly ColourToken[] = ['bg', 'panel', 'raised'];

/** Every pair of text or line colour and backing colour the screen uses (Req 13.2, 13.11). */
export const PALETTE_PAIRS: readonly PalettePair[] = [
  ...TEXT.flatMap((fg) =>
    SURFACES.map((bg) => ({
      label: `${fg} on ${bg}`,
      foreground: INSTRUMENT_TOKENS[fg],
      background: INSTRUMENT_TOKENS[bg],
    })),
  ),
  {
    label: 'brassInk on brass',
    foreground: INSTRUMENT_TOKENS.brassInk,
    background: INSTRUMENT_TOKENS.brass,
  },
  { label: 'brass on black', foreground: INSTRUMENT_TOKENS.brass, background: BLACK },
  { label: 'outline on white', foreground: INSTRUMENT_TOKENS.outline, background: WHITE },
  {
    label: 'outline on brass',
    foreground: INSTRUMENT_TOKENS.outline,
    background: INSTRUMENT_TOKENS.brass,
  },
  { label: 'mapInk on black', foreground: INSTRUMENT_TOKENS.mapInk, background: BLACK },
  // The map's attribution (Req 15.2, task 31): `math/map/attribution-style.ts` uses this pair.
  {
    label: 'outline on mapInk (map attribution)',
    foreground: INSTRUMENT_TOKENS.outline,
    background: INSTRUMENT_TOKENS.mapInk,
  },
];

/** Hairlines carry no value; they are held to the 3:1 of non-text contrast (design §7.18). */
export const HAIRLINE_MIN_RATIO = 3;

export const NUMERAL_STYLE = {
  fontFamily: NUMERIC_FONT_STACK,
  fontVariantNumeric: 'tabular-nums',
  letterSpacing: '0.02em',
  fontStyle: 'normal',
} as const;
