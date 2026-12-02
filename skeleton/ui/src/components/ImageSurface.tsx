// The surface that holds the image (the camera or the Scene image), the Reticle and the Mark
// (Req 10.4, 13.8, 17.10, 17.11, design D22). It reports taps and drags in CSS pixels and nothing
// else: the Session decides what they mean. While `frozen`, a pointer lifted is a Mark at the point
// where it lifted (one finger, no long press); otherwise, when `onAim` is given, a drag aims and
// the arrow keys aim in steps. A second finger is ignored.

import {
  useEffect,
  useMemo,
  useRef,
  type KeyboardEvent,
  type PointerEvent,
  type ReactNode,
} from 'react';
import {
  imageLayout,
  type ImageFit,
  type ImageLayout,
  type PixelPoint,
  type SourceSize,
} from '../math/image-layout';
import type { Mark } from '../math/session/session';
import { useElementSize, type ObserveElementSize } from './dom-size';
import { MarkRing } from './MarkRing';
import { Reticle } from './Reticle';
import { DialReticle } from './dial';
import { useActiveTheme } from './theme/apply-theme';
import { COLOURS, ROLE_VARS } from './theme';

/** What the surface reports for aiming (simulator mode only). */
export type AimGesture =
  | { readonly kind: 'drag'; readonly dxPx: number; readonly dyPx: number }
  /** One arrow-key press: `+1` is right or up. The panel decides how big a step is. */
  | { readonly kind: 'key'; readonly azimuthSteps: -1 | 0 | 1; readonly altitudeSteps: -1 | 0 | 1 };

export interface ImageSurfaceProps {
  readonly frozen: boolean;
  readonly sourceSize: SourceSize | null;
  readonly fit: ImageFit;
  readonly mark: Mark | null;
  readonly onMark: (point: PixelPoint, layout: ImageLayout) => void;
  /** Present only in simulator mode. */
  readonly onAim?: (gesture: AimGesture) => void;
  readonly observe?: ObserveElementSize;
  /**
   * The digital zoom (Req 12.12): the image is scaled about the centre by this factor, `1` for
   * none. The Reticle stays. `children` and `onLayout` have the layout at 1×, in which the image
   * is drawn before it is scaled; a tap is read with the layout at the zoom, so that it is the scene
   * point it covers (`imageLayout`, which applies the zoom once).
   */
  readonly zoomFactor?: number;
  /** Receives the layout whenever it is known, so that the parent can use the same one. */
  readonly onLayout?: (layout: ImageLayout | null) => void;
  readonly label?: string;
  /** The image, drawn under the Reticle; receives the layout when it is known. */
  readonly children: (layout: ImageLayout | null) => ReactNode;
}

interface Active {
  readonly pointerId: number;
  lastXPx: number;
  lastYPx: number;
}

const KEY_STEPS: Readonly<Record<string, readonly [-1 | 0 | 1, -1 | 0 | 1]>> = {
  ArrowLeft: [-1, 0],
  ArrowRight: [1, 0],
  ArrowUp: [0, 1],
  ArrowDown: [0, -1],
};

export function ImageSurface(props: ImageSurfaceProps) {
  const ref = useRef<HTMLDivElement | null>(null);
  const active = useRef<Active | null>(null);
  const size = useElementSize(ref, props.observe);
  const dial = useActiveTheme().flags.dial;
  const { sourceSize, fit, onLayout } = props;
  const zoomFactor = props.zoomFactor ?? 1;
  // Keyed on the numbers, not the objects: a parent that builds `sourceSize` inline would
  // otherwise make a new layout, and so a new `onLayout`, on every render.
  const sourceWidthSourcePx = sourceSize?.widthSourcePx;
  const sourceHeightSourcePx = sourceSize?.heightSourcePx;
  const layout = useMemo<ImageLayout | null>(() => {
    if (size === null || sourceWidthSourcePx === undefined || sourceHeightSourcePx === undefined)
      return null;
    const made = imageLayout(
      { widthSourcePx: sourceWidthSourcePx, heightSourcePx: sourceHeightSourcePx },
      size,
      fit,
    );
    return made.ok ? made.value : null;
  }, [size, sourceWidthSourcePx, sourceHeightSourcePx, fit]);
  // The layout a tap is read with: the same image, at the zoom (Req 12.12).
  const zoomedLayout = useMemo<ImageLayout | null>(() => {
    if (zoomFactor === 1 || size === null) return layout;
    if (sourceWidthSourcePx === undefined || sourceHeightSourcePx === undefined) return null;
    const made = imageLayout(
      { widthSourcePx: sourceWidthSourcePx, heightSourcePx: sourceHeightSourcePx },
      size,
      fit,
      zoomFactor,
    );
    return made.ok ? made.value : null;
  }, [layout, size, sourceWidthSourcePx, sourceHeightSourcePx, fit, zoomFactor]);
  useEffect(() => {
    onLayout?.(layout);
  }, [layout, onLayout]);

  const pointOf = (e: PointerEvent<HTMLDivElement>): PixelPoint => {
    const rect = e.currentTarget.getBoundingClientRect();
    return { xPx: e.clientX - rect.left, yPx: e.clientY - rect.top };
  };

  const down = (e: PointerEvent<HTMLDivElement>): void => {
    if (active.current !== null) return;
    active.current = { pointerId: e.pointerId ?? 0, lastXPx: e.clientX, lastYPx: e.clientY };
  };
  const move = (e: PointerEvent<HTMLDivElement>): void => {
    const a = active.current;
    if (a === null || a.pointerId !== (e.pointerId ?? 0)) return;
    if (!props.frozen && props.onAim !== undefined) {
      props.onAim({ kind: 'drag', dxPx: e.clientX - a.lastXPx, dyPx: e.clientY - a.lastYPx });
    }
    a.lastXPx = e.clientX;
    a.lastYPx = e.clientY;
  };
  const up = (e: PointerEvent<HTMLDivElement>): void => {
    const a = active.current;
    if (a === null || a.pointerId !== (e.pointerId ?? 0)) return;
    active.current = null;
    if (props.frozen && zoomedLayout !== null) props.onMark(pointOf(e), zoomedLayout);
  };
  const cancel = (e: PointerEvent<HTMLDivElement>): void => {
    if (active.current?.pointerId === (e.pointerId ?? 0)) active.current = null;
  };
  const key = (e: KeyboardEvent<HTMLDivElement>): void => {
    const steps = KEY_STEPS[e.key];
    if (steps === undefined || props.frozen || props.onAim === undefined) return;
    e.preventDefault();
    props.onAim({ kind: 'key', azimuthSteps: steps[0], altitudeSteps: steps[1] });
  };

  return (
    <div
      ref={ref}
      data-testid="image-surface"
      data-zoom={zoomFactor}
      tabIndex={0}
      role="img"
      aria-label={props.label ?? 'Camera image'}
      onPointerDown={down}
      onPointerMove={move}
      onPointerUp={up}
      onPointerCancel={cancel}
      onKeyDown={key}
      style={{
        position: 'relative',
        width: '100%',
        height: '100%',
        overflow: 'hidden',
        borderRadius: 'var(--alidade-image-radius)',
        background: COLOURS.bg,
        touchAction: 'none',
        userSelect: 'none',
      }}
    >
      {zoomFactor === 1 ? (
        props.children(layout)
      ) : (
        <div
          data-part="zoom"
          style={{
            width: '100%',
            height: '100%',
            transform: `scale(${zoomFactor})`,
            transformOrigin: '50% 50%',
          }}
        >
          {props.children(layout)}
        </div>
      )}
      {/* Mira (Req 22.17): the lens is round, with no brackets, and its crosshair is the dial's. */}
      {!dial && <Brackets />}
      {dial ? <DialReticle /> : <Reticle />}
      {props.mark !== null && zoomedLayout !== null && (
        <MarkRing mark={props.mark} layout={zoomedLayout} />
      )}
    </div>
  );
}

/** The brackets' arm, core and inset (Req 22.10, D37.9): `24 + 8` from each edge at most. */
export const BRACKET_ARM_PX = 24;
export const BRACKET_CORE_PX = 3;
export const BRACKET_INSET_PX = 8;

type Corner = 'tl' | 'tr' | 'bl' | 'br';
const CORNERS: readonly Corner[] = ['tl', 'tr', 'bl', 'br'];

/**
 * The camera's frame (Req 22.10): four corner brackets, each an L of two arms, a core in
 * `mapInk` (light) over a dark outline of 1 on each side in `reticleOutline`, constant
 * roles, so that they read on any image. Decorative: hidden from assistive technology, and never in
 * the way of a tap (`pointer-events: none`). The surface's `overflow: hidden` clips them, as it
 * clips the Reticle (Req 13.13's exception names them).
 */
export function Brackets() {
  return (
    <div
      data-part="brackets"
      aria-hidden="true"
      style={{ position: 'absolute', inset: 0, pointerEvents: 'none' }}
    >
      {CORNERS.map((corner) => {
        const vertical = corner.startsWith('t') ? 'top' : 'bottom';
        const horizontal = corner.endsWith('l') ? 'left' : 'right';
        const arm = (widthPx: number, heightPx: number) => (
          <span
            data-part="arm"
            style={{
              position: 'absolute',
              [vertical]: 0,
              [horizontal]: 0,
              width: widthPx,
              height: heightPx,
              background: COLOURS_RETICLE.core,
              boxShadow: `0 0 0 1px ${COLOURS_RETICLE.outline}`,
            }}
          />
        );
        return (
          <span
            key={corner}
            data-part="bracket"
            data-corner={corner}
            style={{
              position: 'absolute',
              [vertical]: BRACKET_INSET_PX,
              [horizontal]: BRACKET_INSET_PX,
              width: BRACKET_ARM_PX,
              height: BRACKET_ARM_PX,
              pointerEvents: 'none',
            }}
          >
            {arm(BRACKET_ARM_PX, BRACKET_CORE_PX)}
            {arm(BRACKET_CORE_PX, BRACKET_ARM_PX)}
          </span>
        );
      })}
    </div>
  );
}

const COLOURS_RETICLE = {
  // Light, so that the crosshair is the one gold mark on the image (2026-11-23).
  core: ROLE_VARS.mapInk,
  outline: ROLE_VARS.reticleOutline,
} as const;
