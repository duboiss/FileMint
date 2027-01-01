import { useEffect, useRef, useState } from 'react';
import { Loader2 } from '../icons';
import { useFileMintStore } from '../../store/useFileMintStore';
import { LoupeLens, type LensPosition } from './LoupeLens';
import { PreviewFrame } from './PreviewFrame';
import { useElementSize } from './previewFit';
import type { PreviewControls } from './usePreviewControls';
import type { PreviewDetails } from './previewDetails';
import './stage.css';

const COLUMN_GAP = 10;

interface PreviewStageProps {
  controls: PreviewControls;
  details: PreviewDetails;
  onEnlarge?: () => void;
}

export function PreviewStage({ controls, details, onEnlarge }: PreviewStageProps) {
  const t = useFileMintStore((state) => state.t);
  const loading = useFileMintStore((state) => state.previewLoading);
  const [split, setSplit] = useState(52);
  const [point, setPoint] = useState<LensPosition | null>(null);
  const { preview } = details;
  const { loupe, zoom, mode } = controls;
  const inspecting = Boolean(loupe);
  const stage = useRef<HTMLDivElement>(null);
  const size = useElementSize(stage);
  const bounds = mode === 'sideBySide'
    ? { width: Math.floor((size.width - COLUMN_GAP) / 2), height: size.height }
    : size;

  useEffect(() => {
    setPoint(null);
  }, [mode, zoom, inspecting]);

  const frameProps = { controls, details, bounds, split, onSplit: setSplit, onInspect: setPoint, onEnlarge };

  return (
    <div ref={stage} className="fm-preview-stage" style={{ gap: COLUMN_GAP }} aria-busy={loading}>
      {preview?.data_url ? (
        <>
          {mode === 'sideBySide' && <PreviewFrame key="original" side="original" {...frameProps} />}
          <PreviewFrame key={mode} side={mode === 'split' ? 'split' : 'result'} {...frameProps} />
          {loupe && point && (
            <LoupeLens
              position={point} zoom={loupe} hasChanges={details.canCompare}
              originalSrc={preview.original_data_url || preview.data_url}
              resultSrc={preview.data_url}
            />
          )}
        </>
      ) : (
        <div className="flex items-center gap-2 text-xs text-(--fm-sub)">
          {loading && <Loader2 className="size-4 animate-spin text-(--fm-accent)" aria-hidden="true" />}
          {loading ? t.previewLoading : t.previewUnavailable}
        </div>
      )}
    </div>
  );
}
