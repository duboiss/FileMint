import { useId } from 'react';
import { useFileMintStore } from '../../../store/useFileMintStore';

export function PageRange() {
  const { pdfPageRangeInput, setPdfPageRangeInput, selectedPdfPages, activePdfTotalPages, t } = useFileMintStore();
  const id = useId();

  return (
    <div className="fm-section space-y-2">
      <div className="flex flex-wrap items-center justify-between gap-1">
        <label className="fm-label" htmlFor={id}>{t.pdfSplitRangeLabel}</label>
        <span className="text-[12px] text-(--fm-accent) tabular-nums">
          {selectedPdfPages.length} / {activePdfTotalPages} {t.pagesWord}
        </span>
      </div>
      <input
        type="text"
        id={id}
        aria-describedby={id + '-help'}
        value={pdfPageRangeInput}
        onChange={(event) => setPdfPageRangeInput(event.target.value)}
        placeholder={t.pdfSplitRangePlaceholder}
        className="fm-input"
      />
      <p id={id + '-help'} className="fm-note">{t.pdfSplitRangeHelp}</p>
    </div>
  );
}
