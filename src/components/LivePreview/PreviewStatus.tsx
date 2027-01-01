import { useState } from 'react';
import { ArrowRight, Columns, Eye, Info, Loader2, Move, Search, SplitSquareVertical } from '../icons';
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
  const [hintOpen, setHintOpen] = useState(false);
  const { mode, zoom, loupe } = controls;
  const { sourceSize, resultSize, change, smaller, larger, showReencodeHint, canCompare } = details;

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
            {showReencodeHint && (
              <span className="fm-reencode-hint">
                <button
                  type="button"
                  aria-label={t.previewReencodeHint}
                  aria-expanded={hintOpen}
                  title={t.previewReencodeHint}
                  onClick={() => setHintOpen((open) => !open)}
                  onBlur={() => setHintOpen(false)}
                >
                  <Info aria-hidden="true" />
                </button>
                {hintOpen && (
                  <span role="tooltip" className="fm-reencode-popover">
                    {t.previewReencodeHint}
                  </span>
                )}
              </span>
            )}
          </>
        )}
      </div>
    </div>
  );
}
