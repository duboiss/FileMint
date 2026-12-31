import { describe, it, expect } from 'vitest';
import { computeFittedSize } from './previewFit';

describe('computeFittedSize', () => {
  it('upscales small downscaled previews (e.g. 10% resize) to fill stage cleanly', () => {
    const fitted = computeFittedSize(144, 144, 520, 480);
    expect(fitted).toEqual({ width: 480, height: 480 });
  });

  it('downscales large images to fit inside stage without cropping', () => {
    const fitted = computeFittedSize(1920, 1080, 480, 500);
    expect(fitted).toEqual({ width: 480, height: 270 });
  });

  it('preserves portrait aspect ratio within side-by-side column bounds', () => {
    const fitted = computeFittedSize(1000, 2000, 400, 500);
    expect(fitted).toEqual({ width: 250, height: 500 });
  });

  it('returns undefined when any dimension is missing or invalid', () => {
    expect(computeFittedSize(0, 100, 400, 400)).toBeUndefined();
    expect(computeFittedSize(100, 100, 0, 400)).toBeUndefined();
    expect(computeFittedSize(-10, 100, 400, 400)).toBeUndefined();
  });
});
