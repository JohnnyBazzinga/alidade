// A block of the Playground, named by the export it shows, with its import line (Req 18.12), so
// that a developer who sees a component here knows what to import to get it.

import type { ReactNode } from 'react';
import { COLOURS, NUMERIC_FONT_STACK } from '../src/index';

/** The name and import line of one export of `@alidade/ui`. */
export function BlockLabel({ name }: { readonly name: string }) {
  return (
    <div style={{ padding: '8px 8px 0' }}>
      <h2 style={{ fontSize: 20, margin: 0 }}>{name}</h2>
      <code style={{ fontFamily: NUMERIC_FONT_STACK, fontSize: 12, color: COLOURS.inkDim }}>
        {`import { ${name} } from '@alidade/ui'`}
      </code>
    </div>
  );
}

/** A named block of the page. */
export function Block({ name, children }: { readonly name: string; readonly children: ReactNode }) {
  return (
    <section data-block={name}>
      <BlockLabel name={name} />
      {children}
    </section>
  );
}
