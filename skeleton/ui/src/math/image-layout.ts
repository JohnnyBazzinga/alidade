// The Image layout (Req 5.1, design §7.4): how a Source image sits in an Element under an Image
// fit, always preserving its aspect ratio and centred.

import { err, ok, type UiResult } from '../result';

export type ImageFit = 'cover' | 'contain';

/** A size in source pixels (the image the camera delivers, upright in portrait). */
export interface SourceSize {
  readonly widthSourcePx: number;
  readonly heightSourcePx: number;
}

/** A size in CSS pixels. */
export interface PixelSize {
  readonly widthPx: number;
  readonly heightPx: number;
}

/** A point in CSS pixels from the top left corner of the Element, `yPx` growing downward. */
export interface PixelPoint {
  readonly xPx: number;
  readonly yPx: number;
}

export interface ImageLayout {
  readonly fit: ImageFit;
  readonly sourceWidthSourcePx: number;
  readonly sourceHeightSourcePx: number;
  readonly elementWidthPx: number;
  readonly elementHeightPx: number;
  readonly scalePxPerSourcePx: number;
  /**
   * The digital zoom, about the centre of the Element (Req 12.12): `1` for none. The displayed
   * size, the scale and so the focal length in CSS pixels already include it; nothing multiplies
   * by it again.
   */
  readonly zoomFactor: number;
  readonly displayedWidthPx: number;
  readonly displayedHeightPx: number;
  readonly leftPx: number;
  readonly topPx: number;
}

function positive(x: unknown): x is number {
  return typeof x === 'number' && Number.isFinite(x) && x > 0;
}

/**
 * `cover`: scale `max(ew / sw, eh / sh)`; `contain`: `min(...)`; displayed size `(sw·s, sh·s)`,
 * centred. A size that is `NaN`, infinite or not positive (or a scale or displayed size that
 * overflows) is `invalid_number` naming it.
 *
 * `zoomFactor` (default `1`, Req 12.12) scales the image about the centre of the Element: the
 * scale, and with it the displayed size, are multiplied by it, once, here. A tap at distance `d` of
 * the centre then lies on the ray of the point at `d / zoomFactor` of the image at `1×`. A factor
 * that is not finite and positive is `invalid_number` naming `zoomFactor`.
 */
export function imageLayout(
  source: SourceSize,
  element: PixelSize,
  fit: ImageFit,
  zoomFactor: number = 1,
): UiResult<ImageLayout> {
  const sw = source.widthSourcePx;
  const sh = source.heightSourcePx;
  const ew = element.widthPx;
  const eh = element.heightPx;
  if (!positive(sw)) return err('invalid_number', { field: 'sourceWidthSourcePx' });
  if (!positive(sh)) return err('invalid_number', { field: 'sourceHeightSourcePx' });
  if (!positive(ew)) return err('invalid_number', { field: 'elementWidthPx' });
  if (!positive(eh)) return err('invalid_number', { field: 'elementHeightPx' });
  if (fit !== 'cover' && fit !== 'contain') return err('invalid_number', { field: 'fit' });
  if (!positive(zoomFactor)) return err('invalid_number', { field: 'zoomFactor' });
  const scale =
    zoomFactor * (fit === 'cover' ? Math.max(ew / sw, eh / sh) : Math.min(ew / sw, eh / sh));
  if (!positive(scale)) return err('invalid_number', { field: 'scalePxPerSourcePx' });
  const dw = sw * scale;
  const dh = sh * scale;
  if (!positive(dw)) return err('invalid_number', { field: 'displayedWidthPx' });
  if (!positive(dh)) return err('invalid_number', { field: 'displayedHeightPx' });
  return ok({
    fit,
    sourceWidthSourcePx: sw,
    sourceHeightSourcePx: sh,
    elementWidthPx: ew,
    elementHeightPx: eh,
    scalePxPerSourcePx: scale,
    zoomFactor,
    displayedWidthPx: dw,
    displayedHeightPx: dh,
    leftPx: (ew - dw) / 2,
    topPx: (eh - dh) / 2,
  });
}
