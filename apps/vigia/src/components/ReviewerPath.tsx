// The reviewer's path in numbered lines, the steps of the step line (task 21.5; Req 22.19 (f1)), on the first screen in Simulation mode
// while the phone in hand has sighted nothing: a judge who opens the page with no explanation
// learns what to do from it.

import { reviewerPathLines, reviewerPathTitle } from '../math/texts';
import { LOOK } from './look';

export function ReviewerPath({
  postName,
  postCount,
}: {
  readonly postName: string;
  /** The posts of the scene: the path counts one step for each, then send, then add. */
  readonly postCount: number;
}) {
  return (
    <section data-testid="reviewer-path" style={LOOK.panel}>
      <h2 style={LOOK.title}>{reviewerPathTitle(postCount)}</h2>
      <ol style={{ ...LOOK.stack, margin: 0, paddingLeft: 28 }}>
        {reviewerPathLines(postName, postCount).map((line) => (
          <li key={line} style={LOOK.text}>
            {line}
          </li>
        ))}
      </ol>
    </section>
  );
}
