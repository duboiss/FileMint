import { createPortal } from 'react-dom';
import { useFileMintStore } from '../../store/useFileMintStore';

export interface LensPosition {
  clientX: number;
  clientY: number;
  normX: number;
  normY: number;
  width: number;
  height: number;
}

interface LoupeLensProps {
  position: LensPosition;
  originalSrc: string;
  resultSrc: string;
  hasChanges: boolean;
  zoom: 2 | 4;
}

const SIZE = 220;

export function LoupeLens({ position, originalSrc, resultSrc, hasChanges, zoom }: LoupeLensProps) {
  const t = useFileMintStore((state) => state.t);
  const { clientX, clientY, width, height, normX, normY } = position;
  const lensImage = (src: string) => (
    <img
      src={src} alt="" draggable={false}
      style={{
        position: 'absolute',
        width: width * zoom,
        height: height * zoom,
        left: SIZE / 2 - normX * width * zoom,
        top: SIZE / 2 - normY * height * zoom,
        maxWidth: 'none',
        objectFit: 'contain',
        imageRendering: zoom === 4 ? 'pixelated' : 'auto',
      }}
    />
  );

  // The lens must escape the stage's size containment and follow viewport coordinates.
  return createPortal(
    <div className="fm-preview-lens" aria-hidden="true" style={{ top: clientY, left: clientX, width: SIZE, height: SIZE }}>
      <div className="relative size-full overflow-hidden rounded-full bg-(--fm-field)">
        {lensImage(resultSrc)}
        {hasChanges && (
          <>
            <div className="absolute inset-y-0 left-0 w-1/2 overflow-hidden border-r-2 border-white bg-(--fm-field)">
              {lensImage(originalSrc)}
            </div>
            <div className="absolute inset-x-0 top-8 flex justify-center gap-4">
              <span>{t.previewOriginal}</span>
              <span>{t.previewResultLabel}</span>
            </div>
          </>
        )}
        <div className="fm-preview-crosshair" />
      </div>
      <span className="absolute -bottom-3 left-1/2 -translate-x-1/2">{zoom * 100}%</span>
    </div>,
    document.body,
  );
}
