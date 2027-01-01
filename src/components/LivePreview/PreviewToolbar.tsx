import { Columns, Eye, Maximize2, Minus, Plus, Search, Shield, SplitSquareVertical, X } from '../icons';
import { useFileMintStore } from '../../store/useFileMintStore';
import type { PreviewDetails } from './previewDetails';
import type { PreviewControls } from './usePreviewControls';

interface ToolbarProps {
  details: PreviewDetails;
  controls: PreviewControls;
  onToggleFullscreen: () => void;
}

function FileHeading({ details, expanded }: { details: PreviewDetails; expanded: boolean }) {
  const t = useFileMintStore((state) => state.t);
  const { file, sourceDimensions, resultDimensions, profile, targetSize, removeGps } = details;
  const changedSize = resultDimensions && sourceDimensions !== resultDimensions;

  return (
    <div className="fm-preview-heading" data-pdf={details.isPdf}>
      <h3 id={expanded ? 'large-preview-modal-title' : undefined} title={file.path}>{file.name}</h3>
      {sourceDimensions && (
        <span className="fm-preview-dimensions" title={changedSize ? `${sourceDimensions} → ${resultDimensions}` : sourceDimensions}>
          {sourceDimensions}
          {expanded && changedSize && <span className="fm-preview-output-dimensions"> → {resultDimensions}</span>}
        </span>
      )}
      {targetSize ? (
        <span className="fm-preview-tag" title={t.targetSizeTitle}>≤ {targetSize}</span>
      ) : profile && (
        <span className="fm-preview-tag" title={t.pdfProfileSelected}>{profile}</span>
      )}
      {file.hasGps && (
        <span className="fm-preview-tag" title={removeGps ? `${t.gpsDetectedNotice} · ${t.metadataRemoveGpsDesc}` : t.gpsDetectedNotice}>
          {removeGps && <Shield className="size-3" aria-hidden="true" />}
          <span>{removeGps ? t.gpsCleanBadge : 'GPS'}</span>
        </span>
      )}
    </div>
  );
}

export function PreviewToolbar({ details, controls, onToggleFullscreen }: ToolbarProps) {
  const t = useFileMintStore((state) => state.t);
  const { mode, setMode, expanded, zoom, zoomBy, resetZoom, loupe } = controls;
  const { canCompare } = details;
  const showComparison = !details.isPdf || canCompare;
  const zoomLabel = zoom === 1 ? t.zoomFit : `${Math.round(zoom * 100)} %`;

  return (
    <div className="fm-preview-toolbar">
      <FileHeading details={details} expanded={expanded} />
      <div className="fm-preview-tools">
        {showComparison && (
          <>
            <button
              type="button" aria-label={t.viewSplit} title={canCompare ? t.viewSplit : t.noChangesToCompare}
              aria-pressed={mode === 'split'} disabled={!canCompare} onClick={() => setMode('split')}
            >
              <SplitSquareVertical aria-hidden="true" />
            </button>
            <button
              type="button" aria-label={t.viewSideBySide} title={canCompare ? t.viewSideBySide : t.noChangesToCompare}
              aria-pressed={mode === 'sideBySide'} disabled={!canCompare} onClick={() => setMode('sideBySide')}
            >
              <Columns aria-hidden="true" />
            </button>
          </>
        )}
        {expanded && (
          <>
            <button type="button" title={t.viewSingle} aria-label={t.viewSingle} aria-pressed={mode === 'single'} onClick={() => setMode('single')}>
              <Eye aria-hidden="true" />
            </button>
            <span className="fm-preview-separator" />
            <button
              type="button" title={t.loupeTooltip} aria-label={t.loupeTitle} aria-pressed={Boolean(loupe)}
              onClick={controls.toggleLoupe}
            >
              <Search aria-hidden="true" />
              <span className="fm-preview-loupe-title">{t.loupeTitle}</span>
            </button>
            {loupe && ([2, 4] as const).map((value) => (
              <button
                type="button" key={value} aria-pressed={loupe === value}
                aria-label={`${t.loupeZoomToggle} ${value * 100}%`} onClick={() => controls.setLoupe(value)}
              >
                {value}×
              </button>
            ))}
          </>
        )}
        {(showComparison || expanded) && <span className="fm-preview-separator" />}
        <button type="button" title={t.zoomOut} aria-label={t.zoomOut} disabled={zoom <= controls.minZoom} onClick={() => zoomBy(-0.25)}>
          <Minus aria-hidden="true" />
        </button>
        <button
          type="button" className="fm-preview-fit" title={t.resetZoom} aria-label={t.resetZoom}
          onClick={() => resetZoom()}
        >
          {zoomLabel}
        </button>
        {expanded && [2, 4].map((value) => (
          <button key={value} type="button" aria-pressed={zoom === value} onClick={() => resetZoom(value)}>
            {value * 100}%
          </button>
        ))}
        <button type="button" title={t.zoomIn} aria-label={t.zoomIn} disabled={zoom >= controls.maxZoom} onClick={() => zoomBy(0.25)}>
          <Plus aria-hidden="true" />
        </button>
        <span className="fm-preview-separator" />
        <button
          type="button" title={expanded ? `${t.close} (Esc)` : t.previewFullscreen}
          aria-label={expanded ? t.close : t.enlarge} onClick={onToggleFullscreen}
        >
          {expanded ? <X aria-hidden="true" /> : <Maximize2 aria-hidden="true" />}
        </button>
      </div>
    </div>
  );
}
