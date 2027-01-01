import { useRef, useState, type PointerEvent, type SyntheticEvent } from 'react';
import { ChevronLeft, ChevronRight } from '../icons';
import { useFileMintStore } from '../../store/useFileMintStore';
import type { PreviewDetails } from './previewDetails';
import type { Point, PreviewControls } from './usePreviewControls';
import type { LensPosition } from './LoupeLens';
import { computeFittedSize, type BoxSize } from './previewFit';

type FrameSide = 'original' | 'result' | 'split';
type Drag = { pointer: number; start: Point; center: Point; action: 'pan' | 'split' };

interface PreviewFrameProps {
  side: FrameSide;
  details: PreviewDetails;
  bounds: BoxSize;
  controls: PreviewControls;
  split: number;
  onSplit: (position: number) => void;
  onInspect: (point: LensPosition | null) => void;
  onEnlarge?: () => void;
}

function position(event: PointerEvent<HTMLDivElement>) {
  const rect = event.currentTarget.getBoundingClientRect();
  return {
    x: (event.clientX - rect.left) / (rect.width || 1),
    y: (event.clientY - rect.top) / (rect.height || 1),
  };
}

export function PreviewFrame({
  side, details, bounds, controls, split, onSplit, onInspect, onEnlarge,
}: PreviewFrameProps) {
  const t = useFileMintStore((state) => state.t);
  const slider = useRef<HTMLInputElement>(null);
  const drag = useRef<Drag | null>(null);
  const [natural, setNatural] = useState<(BoxSize & { src: string }) | null>(null);
  const { preview, file, canCompare, sourceSize, resultFormat, resultSize, sourceDimensions, resultDimensions } = details;
  const { zoom, center, loupe } = controls;
  if (!preview) return null;

  const comparing = side === 'split';
  const originalSrc = preview.original_data_url || preview.data_url;
  // The split divider and both layers share the original's coordinate system.
  const src = side === 'result' ? preview.data_url : originalSrc;
  const originalWidth = file.width || preview.original_width;
  const originalHeight = file.height || preview.original_height;
  const width = side === 'result' ? preview.new_width || originalWidth : originalWidth || preview.new_width;
  const height = side === 'result' ? preview.new_height || originalHeight : originalHeight || preview.new_height;
  const image = natural?.src === src ? natural : { width, height };
  const ratio = image.width && image.height ? image.width / image.height : 1;
  const fitted = computeFittedSize(image.width, image.height, bounds.width, bounds.height);
  const rememberSize = ({ currentTarget }: SyntheticEvent<HTMLImageElement>) => {
    const { naturalWidth, naturalHeight } = currentTarget;
    if (naturalWidth && naturalHeight) setNatural({ src, width: naturalWidth, height: naturalHeight });
  };
  const zoomOut = Math.min(zoom, 1);
  const scale = Math.max(zoom, 1);
  const transform = `translate(${(0.5 - center.x) * scale * 100}%, ${(0.5 - center.y) * scale * 100}%) scale(${scale})`;
  const showBadges = canCompare || controls.expanded;
  const showDimensions = !comparing && (controls.expanded || sourceDimensions !== resultDimensions);

  const moveSlider = (x: number) => onSplit(Math.round(Math.max(0, Math.min(1, x)) * 100));
  const startDrag = (event: PointerEvent<HTMLDivElement>) => {
    if (event.button !== 0 || drag.current) return;
    const nearDivider = (event.target as HTMLElement).closest('.fm-preview-divider');
    const slide = comparing && (zoom <= 1 || nearDivider || loupe);
    if (!slide && (zoom <= 1 || loupe)) return;
    event.preventDefault();
    const start = position(event);
    drag.current = { pointer: event.pointerId, start, center, action: slide ? 'split' : 'pan' };
    event.currentTarget.setPointerCapture?.(event.pointerId);
    if (slide) {
      slider.current?.focus({ preventScroll: true });
      moveSlider(start.x);
    }
  };

  const movePointer = (event: PointerEvent<HTMLDivElement>) => {
    const active = drag.current;
    if (!active && !loupe) return;
    const point = position(event);
    if (active?.pointer === event.pointerId) {
      if (active.action === 'split') {
        moveSlider(point.x);
      } else {
        controls.panTo({
          x: active.center.x + (active.start.x - point.x) / scale,
          y: active.center.y + (active.start.y - point.y) / scale,
        });
      }
    }
    if (loupe) {
      const rect = event.currentTarget.getBoundingClientRect();
      onInspect({
        clientX: event.clientX,
        clientY: event.clientY,
        normX: center.x + (point.x - 0.5) / scale,
        normY: center.y + (point.y - 0.5) / scale,
        width: rect.width * scale,
        height: rect.height * scale,
      });
    }
  };

  const stopDrag = (event: PointerEvent<HTMLDivElement>) => {
    if (event.pointerId === drag.current?.pointer) drag.current = null;
    if (event.pointerType === 'touch') onInspect(null);
  };

  return (
    <div
      className="fm-preview-frame"
      data-side={side}
      data-action={loupe ? 'inspect' : zoom > 1 ? 'pan' : comparing ? 'slide' : undefined}
      style={{
        aspectRatio: ratio,
        width: fitted ? fitted.width * zoomOut : `min(100cqw, ${ratio * 100}cqh)`,
        height: fitted ? fitted.height * zoomOut : undefined,
      }}
      onPointerDown={startDrag}
      onPointerMove={movePointer}
      onPointerUp={stopDrag}
      onPointerCancel={stopDrag}
      onLostPointerCapture={stopDrag}
      onPointerLeave={() => onInspect(null)}
      onWheel={(event) => {
        if (!event.deltaY) return;
        if (loupe) {
          controls.setLoupe(event.deltaY < 0 ? 4 : 2);
          return;
        }
        const rect = event.currentTarget.getBoundingClientRect();
        controls.zoomBy(event.deltaY < 0 ? 0.25 : -0.25, {
          x: (event.clientX - rect.left) / (rect.width || 1),
          y: (event.clientY - rect.top) / (rect.height || 1),
        });
      }}
    >
      {side !== 'original' && (
        <img src={preview.data_url} alt={t.previewResultLabel} draggable={false} style={{ transform }}
          onLoad={comparing ? undefined : rememberSize} />
      )}
      {side !== 'result' && (
        <div
          className="fm-preview-original"
          style={comparing ? { clipPath: `inset(0 ${100 - split}% 0 0)` } : undefined}
        >
          <img src={originalSrc} alt={t.previewOriginal} draggable={false} style={{ transform }} onLoad={rememberSize} />
        </div>
      )}

      {showBadges && (
        <div className="fm-preview-badges" aria-hidden="true">
          {side !== 'result' && (
            <b>
              {t.previewOriginal}<span>{sourceSize}</span>
              {showDimensions && sourceDimensions && <span>{sourceDimensions}</span>}
            </b>
          )}
          {side !== 'original' && (
            <b>
              {resultFormat || t.previewResultLabel}{resultSize && <span>≈ {resultSize}</span>}
              {showDimensions && resultDimensions && <span>{resultDimensions}</span>}
            </b>
          )}
        </div>
      )}

      {comparing ? (
        <>
          <div className="fm-preview-divider" aria-hidden="true" style={{ left: `${split}%` }}>
            <span>
              <ChevronLeft className="size-[13px] -mx-0.5" strokeWidth={3} />
              <ChevronRight className="size-[13px] -mx-0.5" strokeWidth={3} />
            </span>
          </div>
          <input
            ref={slider} aria-label={t.previewCompareLabel} type="range" min={0} max={100} value={split}
            className="fm-preview-slider" onChange={(event) => onSplit(event.target.valueAsNumber)}
          />
        </>
      ) : onEnlarge && zoom <= 1 && (
        <button type="button" className="absolute inset-0" aria-label={t.clickToEnlarge}
          title={t.clickToEnlarge} onClick={onEnlarge} />
      )}
    </div>
  );
}
