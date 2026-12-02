// The compact card before Start: check the compass first (Req 13.22; 2026-12-02, after the field
// test in which a compass 46° off read "± 2.1°" and "steady hand" exactly as a good one did).

import { controlStyle } from './ControlBar';
import { BODY_FONT_STACK, ROLE_VARS, SIZES } from './theme';

export const COMPASS_CHECK_TEXT =
  'Check the compass first: wave the phone in a figure of eight, away from cars and metal. If you can, compare it with a landmark whose direction you know (Other ways to set north).';

export function CompassCheckCard({
  onDone,
  onOtherWays,
}: {
  readonly onDone: () => void;
  readonly onOtherWays: () => void;
}) {
  return (
    <section
      data-testid="compass-check"
      style={{
        display: 'flex',
        flexDirection: 'column',
        gap: SIZES.gapPx,
        margin: `${SIZES.gapPx}px ${SIZES.gapPx * 2}px 0`,
        padding: 12,
        background: ROLE_VARS.card,
        border: `1px solid ${ROLE_VARS.rule}`,
        borderRadius: 'var(--alidade-card-radius)',
        boxShadow: 'var(--alidade-shadow)',
      }}
    >
      <p
        style={{
          margin: 0,
          fontFamily: BODY_FONT_STACK,
          fontSize: 15,
          lineHeight: 1.35,
          color: ROLE_VARS.ink,
        }}
      >
        {COMPASS_CHECK_TEXT}
      </p>
      <button type="button" style={controlStyle(true)} onClick={onDone}>
        Done
      </button>
      <button type="button" style={controlStyle(false)} onClick={onOtherWays}>
        Other ways to set north
      </button>
    </section>
  );
}
