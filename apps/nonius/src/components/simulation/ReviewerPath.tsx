// The reviewer's path in three short numbered lines, on the first screen of Simulation mode
// (Req 13.4): what to press, in order.

import { LOOK } from '../look';

export const REVIEWER_PATH: readonly string[] = [
  'Tap Sight the Sun, then Start, Freeze and Capture in the panel.',
  'Tap Done, then Next in the bar above, and sight again.',
  'After the last sight, read the position, then compare it with the true one.',
];

/**
 * The last step of a scene whose Fix offers no comparison (Req 13.11, 2026-12-01): "10 minutes" ends
 * at its distance of more than 2 000 km and the rule of thumb for the next sight, not at a position.
 */
const NO_COMPARISON_LAST: Readonly<Record<string, string>> = {
  'too-close-10min':
    'After the last sight, read the result: the sights are too close in time for a position.',
};

/** The three steps of a scene: the first two are the same, the last is its own (Req 13.11). */
export function reviewerPathLines(sceneId: string): readonly string[] {
  const last = NO_COMPARISON_LAST[sceneId];
  return last === undefined ? REVIEWER_PATH : [...REVIEWER_PATH.slice(0, 2), last];
}

export function ReviewerPath({ sceneId }: { readonly sceneId?: string }) {
  const lines = sceneId === undefined ? REVIEWER_PATH : reviewerPathLines(sceneId);
  return (
    <section data-testid="reviewer-path" style={LOOK.panel}>
      <h2 style={LOOK.heading}>Try it in three steps</h2>
      <ol style={{ ...LOOK.stack, margin: 0, paddingLeft: 24 }}>
        {lines.map((line) => (
          <li key={line} style={LOOK.text}>
            {line}
          </li>
        ))}
      </ol>
    </section>
  );
}
