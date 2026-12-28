import React from 'react';
import { useFileMintStore } from '../../../store/useFileMintStore';
import { ShieldCheck, FileCheck, Files, Scissors } from 'lucide-react';

export const SplitTab: React.FC = () => {
  const {
    pdfSplitAction,
    setPdfSplitAction,
    pdfPageRangeInput,
    setPdfPageRangeInput,
    selectedPdfPages,
    activePdfTotalPages,
    t,
  } = useFileMintStore();

  return (
    <div className="space-y-5">
      <div className="p-4 rounded-2xl bg-white/70 dark:bg-slate-800/40 border border-slate-200 dark:border-slate-800 space-y-2">
        <div className="flex items-center gap-2">
          <Scissors className="w-4 h-4 text-amber-500" />
          <h3 className="font-bold text-xs text-slate-800 dark:text-slate-100">
            {t.pdfSplitTitle}
          </h3>
        </div>
        <p className="text-[11px] text-slate-500 dark:text-slate-400 leading-relaxed">
          {t.pdfSplitDesc}
        </p>
      </div>

      {/* Action Choice: 1 single PDF vs burst into individual page files */}
      <div className="space-y-2.5">
        <label className="text-xs font-bold uppercase tracking-wider text-slate-500 dark:text-slate-400 block">
          {t.pdfSplitModeTitle}
        </label>

        {/* Option 1: Single combined PDF */}
        <button
          type="button"
          onClick={() => setPdfSplitAction('single_pdf')}
          className={`w-full p-3.5 rounded-2xl border text-left transition-all flex items-start gap-3 cursor-pointer ${
            pdfSplitAction === 'single_pdf'
              ? 'border-mint-500 bg-mint-500/10 text-slate-900 dark:text-white shadow-sm ring-1 ring-mint-500/30'
              : 'border-slate-200 dark:border-slate-800 bg-white/70 dark:bg-slate-800/40 hover:bg-slate-100 dark:hover:bg-slate-800'
          }`}
        >
          <FileCheck
            className={`w-4 h-4 mt-0.5 shrink-0 ${
              pdfSplitAction === 'single_pdf' ? 'text-mint-500' : 'text-slate-500 dark:text-slate-400'
            }`}
          />
          <div className="min-w-0 flex-1">
            <span className="text-xs font-bold block text-slate-800 dark:text-slate-200">
              {t.pdfSplitActionSingle}
            </span>
            <span className="text-[11px] text-slate-500 dark:text-slate-400 mt-0.5 block leading-relaxed">
              {t.pdfSplitActionSingleDesc}
            </span>
          </div>
        </button>

        {/* Option 2: 1 file per page */}
        <button
          type="button"
          onClick={() => setPdfSplitAction('separate_pdfs')}
          className={`w-full p-3.5 rounded-2xl border text-left transition-all flex items-start gap-3 cursor-pointer ${
            pdfSplitAction === 'separate_pdfs'
              ? 'border-mint-500 bg-mint-500/10 text-slate-900 dark:text-white shadow-sm ring-1 ring-mint-500/30'
              : 'border-slate-200 dark:border-slate-800 bg-white/70 dark:bg-slate-800/40 hover:bg-slate-100 dark:hover:bg-slate-800'
          }`}
        >
          <Files
            className={`w-4 h-4 mt-0.5 shrink-0 ${
              pdfSplitAction === 'separate_pdfs' ? 'text-mint-500' : 'text-slate-500 dark:text-slate-400'
            }`}
          />
          <div className="min-w-0 flex-1">
            <span className="text-xs font-bold block text-slate-800 dark:text-slate-200">
              {t.pdfSplitActionSeparate}
            </span>
            <span className="text-[11px] text-slate-500 dark:text-slate-400 mt-0.5 block leading-relaxed">
              {t.pdfSplitActionSeparateDesc}
            </span>
          </div>
        </button>
      </div>

      {/* Page Range Input (only needed / active for extraction mode) */}
      {pdfSplitAction === 'single_pdf' && (
        <div className="p-4 rounded-2xl bg-white/70 dark:bg-slate-800/40 border border-slate-200 dark:border-slate-800 space-y-2.5">
          <div className="flex items-center justify-between">
            <label className="text-[10px] uppercase font-bold tracking-wider text-slate-500 dark:text-slate-400 block">
              {t.pdfSplitRangeLabel}
            </label>
            <span className="text-[11px] font-mono font-bold text-mint-500 bg-mint-500/10 px-2 py-0.5 rounded-md">
              {selectedPdfPages.length} / {activePdfTotalPages} {t.pagesWord}
            </span>
          </div>

          <input
            type="text"
            aria-label={t.pdfSplitRangeLabel}
            value={pdfPageRangeInput}
            onChange={(e) => setPdfPageRangeInput(e.target.value)}
            placeholder={t.pdfSplitRangePlaceholder}
            className="w-full px-3 py-2 rounded-xl border border-slate-200 dark:border-slate-700 bg-white/80 dark:bg-slate-900/60 text-slate-800 dark:text-slate-100 font-mono text-xs focus:outline-none focus:ring-2 focus:ring-mint-500/30"
          />

          <p className="text-[11px] text-slate-500 dark:text-slate-400 leading-relaxed">
            {t.pdfSplitRangeHelp}
          </p>
        </div>
      )}

      <div className="p-3.5 rounded-xl bg-slate-100 dark:bg-slate-800/50 text-[11px] text-slate-500 dark:text-slate-400 flex items-center gap-2">
        <ShieldCheck className="w-4 h-4 text-mint-500 shrink-0" />
        <span>{t.pdfSafetyNote}</span>
      </div>
    </div>
  );
};
