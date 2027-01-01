import { ArrowRight, Columns, Eye, Loader2, Move, Search, SplitSquareVertical } from '../icons';
import { useFileMintStore } from '../../store/useFileMintStore';
import type { PreviewDetails } from './previewDetails';
import type { PreviewControls } from './usePreviewControls';

interface PreviewStatusProps {
  details: PreviewDetails;
  controls: PreviewControls;
}

export function PreviewStatus({ details, controls }: PreviewStatusProps) {
  const t = useFileMintStore((state) => state.t);
  const loading = useFileMintStore((state) => state.previewLoading);
  const { mode, zoom, loupe } = controls;
  const { sourceSize, resultSize, change, smaller, larger, canCompare } = details;

  const modeLabel = {
    split: t.previewComparison,
    sideBySide: t.viewSideBySide,
    single: details.isPdf ? t.pdfPage1Preview : canCompare ? t.viewSingle : t.originalFileNoChanges,
  }[mode];
  const ModeIcon = { split: SplitSquareVertical, sideBySide: Columns, single: Eye }[mode];

  return (
    <div className="fm-preview-status">
      <div className="fm-preview-mode">
        {loupe ? (
          <><Search aria-hidden="true" /><span>{t.loupeTitle} {loupe * 100}% · {t.loupeShortcutHint}</span></>
        ) : zoom > 1 ? (
          <><Move aria-hidden="true" /><span>{t.dragToPan}</span></>
        ) : (
          <><ModeIcon aria-hidden="true" /><span>{modeLabel}</span></>
        )}
      </div>
      <div className="fm-preview-estimate" role="status" title={resultSize ? t.estimatedSizeTooltip : t.initialWeight}>
        {loading && <Loader2 className="animate-spin" aria-label={t.previewLoading} />}
        {resultSize && <span className="fm-preview-estimate-label">{t.previewEstimate}</span>}
        <b>{sourceSize}</b>
        {resultSize && (
          <>
            <ArrowRight aria-hidden="true" />
            <b>{resultSize}</b>
            {change && (
              <strong key={change} className={smaller ? 'is-smaller' : larger ? 'is-larger' : undefined}>
                {change}
              </strong>
            )}
          </>
        )}
      </div>
    </div>
  );
}
