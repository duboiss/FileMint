import { useCallback, useEffect, useState } from 'react';
import type { PreviewDetails, PreviewMode } from './previewDetails';

export interface Point {
  x: number;
  y: number;
}

const center = { x: 0.5, y: 0.5 };
const fit = { zoom: 1, center };

// Pan is expressed as a fraction of the image so both views stay in sync, even
// after resizing the window or rotating one of the images.
function boundCenter(point: Point, zoom: number) {
  const edge = 0.5 / Math.max(1, zoom);
  return {
    x: Math.min(1 - edge, Math.max(edge, point.x)),
    y: Math.min(1 - edge, Math.max(edge, point.y)),
  };
}

export function usePreviewControls({ canCompare, file }: PreviewDetails, expanded = false, initialMode: PreviewMode = 'split') {
  const [mode, setMode] = useState(initialMode);
  const [viewport, setViewport] = useState(fit);
  const [loupe, setLoupe] = useState<2 | 4 | null>(null);
  const minZoom = expanded ? 0.25 : 0.5;
  const maxZoom = expanded ? 4 : 3;

  useEffect(() => {
    setViewport(fit);
    setLoupe(null);
  }, [file.path]);

  const resetZoom = useCallback((zoom = 1) => setViewport({ zoom, center }), []);
  const toggleLoupe = useCallback(() => setLoupe((value) => value ? null : 2), []);
  const zoomBy = useCallback((step: number, focus = center) => {
    setViewport((previous) => {
      const zoom = Math.max(minZoom, Math.min(maxZoom, previous.zoom + step));
      if (previous.zoom === zoom) return previous;
      const shift = 1 / Math.max(1, previous.zoom) - 1 / Math.max(1, zoom);
      return {
        zoom,
        center: boundCenter({
          x: previous.center.x + (focus.x - 0.5) * shift,
          y: previous.center.y + (focus.y - 0.5) * shift,
        }, zoom),
      };
    });
  }, [minZoom, maxZoom]);

  return {
    expanded,
    mode: canCompare ? mode : 'single' as const,
    setMode,
    ...viewport,
    minZoom,
    maxZoom,
    zoomBy,
    resetZoom,
    panTo: (point: Point) => setViewport(({ zoom }) => ({ zoom, center: boundCenter(point, zoom) })),
    loupe,
    setLoupe,
    toggleLoupe,
  };
}

export type PreviewControls = ReturnType<typeof usePreviewControls>;
