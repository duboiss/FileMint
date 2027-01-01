import type { ImageTransformOptions } from '../../../types';

export const MIN_DIMENSION = 1;
export const MAX_DIMENSION = 16384;

export const clampDimension = (val: number) => Math.min(MAX_DIMENSION, Math.max(MIN_DIMENSION, val || 1));

export interface Dimensions {
  width: number;
  height: number;
}

export function fitBounds(base: Dimensions, bounds: Dimensions, doNotUpscale: boolean): Dimensions {
  if (!base.width || !base.height) return base;
  const ratio = Math.min(bounds.width / base.width, bounds.height / base.height, doNotUpscale ? 1 : Infinity);
  return {
    width: clampDimension(Math.round(base.width * ratio)),
    height: clampDimension(Math.round(base.height * ratio)),
  };
}

export function estimateDimensions(options: ImageTransformOptions, base: Dimensions): Dimensions {
  const { Exact, MaxBounds, Percentage } = options.resize_mode;
  if (Exact) {
    return {
      width: clampDimension(Exact.width || base.width),
      height: clampDimension(Exact.height || base.height),
    };
  }
  if (MaxBounds) {
    return fitBounds(base, {
      width: MaxBounds.max_width || 1920,
      height: MaxBounds.max_height || 1080,
    }, options.do_not_upscale);
  }
  if (Percentage) {
    return {
      width: clampDimension(Math.round(base.width * Percentage.percent / 100)),
      height: clampDimension(Math.round(base.height * Percentage.percent / 100)),
    };
  }
  return base;
}

export function changeDimension(
  current: Dimensions,
  key: keyof Dimensions,
  value: number,
  base: Dimensions,
  keepRatio: boolean
): Dimensions {
  const next = { ...current, [key]: value };
  const ratio = base.width && base.height ? base : current;
  if (keepRatio && value > 0 && ratio.width && ratio.height) {
    const otherKey = key === 'width' ? 'height' : 'width';
    next[otherKey] = clampDimension(Math.round(value * ratio[otherKey] / ratio[key]));
  }
  return next;
}
