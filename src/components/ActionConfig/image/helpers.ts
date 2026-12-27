export const MIN_DIMENSION = 1;
export const MAX_DIMENSION = 16384;

export const clampDimension = (val: number): number => {
  if (isNaN(val)) return MIN_DIMENSION;
  return Math.min(MAX_DIMENSION, Math.max(MIN_DIMENSION, val));
};
