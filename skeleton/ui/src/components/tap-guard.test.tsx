// Req 13.21 (added 2026-12-01, the judges' list part 5, item 8): the tap guard. A tap that falls on
// the control of a view that has only just replaced the one the finger was on is ignored for a
// short moment. Time is a function the guard is given, so that the window is tested to the
// millisecond.

import { cleanup, fireEvent, render } from '@testing-library/react';
import { useState } from 'react';
import { afterEach, describe, expect, it } from 'vitest';
import { createTapGuard, TapGuardProvider, useMarkView } from './tap-guard';

afterEach(cleanup);

function clockAt(start = 1000) {
  let now = start;
  return {
    now: () => now,
    advance(ms: number) {
      now += ms;
    },
  };
}

describe('createTapGuard (Req 13.21)', () => {
  it('blocks nothing until it is marked, and then exactly for the window', () => {
    const t = clockAt();
    const guard = createTapGuard({ windowMs: 350, now: t.now });
    expect(guard.blocked()).toBe(false);
    guard.mark();
    expect(guard.blocked()).toBe(true);
    t.advance(349);
    expect(guard.blocked()).toBe(true);
    t.advance(1);
    expect(guard.blocked()).toBe(false);
  });

  it('a new mark starts the window again', () => {
    const t = clockAt();
    const guard = createTapGuard({ windowMs: 350, now: t.now });
    guard.mark();
    t.advance(300);
    guard.mark();
    t.advance(300);
    expect(guard.blocked()).toBe(true);
    t.advance(50);
    expect(guard.blocked()).toBe(false);
  });

  it('a window that is not a positive finite number never blocks', () => {
    for (const windowMs of [0, -1, Number.NaN, Number.POSITIVE_INFINITY]) {
      const t = clockAt();
      const guard = createTapGuard({ windowMs, now: t.now });
      guard.mark();
      expect(guard.blocked(), String(windowMs)).toBe(false);
    }
  });

  it('a clock that is not a finite number never blocks', () => {
    const guard = createTapGuard({ windowMs: 350, now: () => Number.NaN });
    guard.mark();
    expect(guard.blocked()).toBe(false);
  });
});

function Views({ clicks }: { readonly clicks: string[] }) {
  const [view, setView] = useState('first');
  return (
    <div>
      <ViewMark view={view} />
      <button type="button" onClick={() => void clicks.push(`${view}:button`)}>
        {view}
      </button>
      <button type="button" onClick={() => setView((v) => (v === 'first' ? 'second' : 'first'))}>
        change
      </button>
    </div>
  );
}

function ViewMark({ view }: { readonly view: string }) {
  useMarkView(view);
  return null;
}

describe('TapGuardProvider and useMarkView (Req 13.21)', () => {
  it('ignores a tap on the new view inside the window, and takes it after', () => {
    const t = clockAt();
    const guard = createTapGuard({ windowMs: 350, now: t.now });
    const clicks: string[] = [];
    const s = render(
      <TapGuardProvider guard={guard}>
        <Views clicks={clicks} />
      </TapGuardProvider>,
    );
    // The first render is not a change of view: a tap at once is taken.
    fireEvent.click(s.getByRole('button', { name: 'first' }));
    expect(clicks).toEqual(['first:button']);

    fireEvent.click(s.getByRole('button', { name: 'change' }));
    t.advance(120);
    // The second tap of a double tap lands on the new view's control at the same place.
    fireEvent.click(s.getByRole('button', { name: 'second' }));
    expect(clicks).toEqual(['first:button']);
    t.advance(230);
    fireEvent.click(s.getByRole('button', { name: 'second' }));
    expect(clicks).toEqual(['first:button', 'second:button']);
  });

  it('an ignored tap is not handled by anything inside, and does not reach a handler outside', () => {
    const t = clockAt();
    const guard = createTapGuard({ windowMs: 350, now: t.now });
    const outside: string[] = [];
    const inside: string[] = [];
    const s = render(
      <div onClick={() => void outside.push('outer')}>
        <TapGuardProvider guard={guard}>
          <Views clicks={inside} />
        </TapGuardProvider>
      </div>,
    );
    fireEvent.click(s.getByRole('button', { name: 'change' }));
    fireEvent.click(s.getByRole('button', { name: 'second' }));
    expect(inside).toEqual([]);
    // The change itself reached the outer handler once; the ignored tap did not add a second.
    expect(outside).toEqual(['outer']);
  });

  it('with no guard, nothing is ignored', () => {
    const clicks: string[] = [];
    const s = render(
      <TapGuardProvider guard={undefined}>
        <Views clicks={clicks} />
      </TapGuardProvider>,
    );
    fireEvent.click(s.getByRole('button', { name: 'change' }));
    fireEvent.click(s.getByRole('button', { name: 'second' }));
    expect(clicks).toEqual(['second:button']);
  });

  it('the same key again marks nothing', () => {
    const t = clockAt();
    const guard = createTapGuard({ windowMs: 350, now: t.now });
    const clicks: string[] = [];
    function SameView() {
      const [n, setN] = useState(0);
      return (
        <div>
          <ViewMark view="only" />
          <button type="button" onClick={() => setN(n + 1)}>
            rerender
          </button>
          <button type="button" onClick={() => void clicks.push('go')}>
            go
          </button>
        </div>
      );
    }
    const s = render(
      <TapGuardProvider guard={guard}>
        <SameView />
      </TapGuardProvider>,
    );
    fireEvent.click(s.getByRole('button', { name: 'rerender' }));
    fireEvent.click(s.getByRole('button', { name: 'go' }));
    expect(clicks).toEqual(['go']);
  });
});
