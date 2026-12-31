import { useEffect, useState, type RefObject } from 'react';

export interface BoxSize {
  width: number;
  height: number;
}

/**
 * Scales an image of logical size (imgW x imgH) to fit tightly inside
 * (maxW x maxH) while preserving aspect ratio. Unlike CSS max-width/max-height,
 * this also scales UP downscaled previews (e.g. 10% resize) so comparison
 * frames never collapse and badges never overlap.
 */
export function computeFittedSize(
  imgW: number,
  imgH: number,
  maxW: number,
  maxH: number
): BoxSize | undefined {
  if (
    !Number.isFinite(imgW) ||
    !Number.isFinite(imgH) ||
    !Number.isFinite(maxW) ||
    !Number.isFinite(maxH) ||
    imgW <= 0 ||
    imgH <= 0 ||
    maxW <= 0 ||
    maxH <= 0
  ) {
    return undefined;
  }

  const scale = Math.min(maxW / imgW, maxH / imgH);
  return {
    width: Math.max(1, Math.round(imgW * scale)),
    height: Math.max(1, Math.round(imgH * scale)),
  };
}

/**
 * Tracks an element's content box size via ResizeObserver (with safe fallback
 * when ResizeObserver is unavailable, e.g. in jsdom tests).
 */
export function useElementSize(
  ref: RefObject<HTMLElement | null>,
  active = true
): BoxSize {
  const [size, setSize] = useState<BoxSize>({ width: 0, height: 0 });

  useEffect(() => {
    if (!active) return;
    const el = ref.current;
    if (!el) return;

    const update = () => {
      const rect = el.getBoundingClientRect();
      const nextW = Math.floor(rect.width);
      const nextH = Math.floor(rect.height);
      setSize((prev) =>
        prev.width === nextW && prev.height === nextH
          ? prev
          : { width: nextW, height: nextH }
      );
    };

    update();

    if (typeof ResizeObserver === 'undefined') {
      window.addEventListener('resize', update);
      return () => window.removeEventListener('resize', update);
    }

    const observer = new ResizeObserver((entries) => {
      const entry = entries[0];
      if (!entry) return;
      const nextW = Math.floor(entry.contentRect.width);
      const nextH = Math.floor(entry.contentRect.height);
      setSize((prev) =>
        prev.width === nextW && prev.height === nextH
          ? prev
          : { width: nextW, height: nextH }
      );
    });
    observer.observe(el);

    return () => observer.disconnect();
  }, [ref, active]);

  return size;
}
