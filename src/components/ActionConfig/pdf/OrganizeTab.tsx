import React from 'react';
import { useFileMintStore } from '../../../store/useFileMintStore';
import { LayoutGrid, RotateCcw, ShieldCheck } from 'lucide-react';

export const OrganizeTab: React.FC = () => {
  const { pdfOrganizePages, resetPdfOrganizePages, t } = useFileMintStore();

  const keptCount = pdfOrganizePages.filter((p) => !p.deleted).length;
  const deletedCount = pdfOrganizePages.length - keptCount;
  const hasChanges =
    deletedCount > 0 ||
    pdfOrganizePages.some(
      (p, idx) => p.page_number !== idx + 1 || p.rotation_delta !== 0
    );

  return (
    <div className="space-y-4 text-xs">
      {/* Header */}
      <div className="flex items-start gap-2.5 p-3 rounded-2xl bg-mint-500/5 dark:bg-mint-500/10 border border-mint-500/20">
        <LayoutGrid className="w-4 h-4 text-cyan-500 shrink-0 mt-0.5" aria-hidden="true" />
        <div>
          <h3 className="font-bold text-slate-800 dark:text-slate-100">{t.pdfOrganizeTitle}</h3>
          <p className="text-[11px] text-slate-500 dark:text-slate-400 mt-0.5 leading-snug">
            {t.pdfOrganizeSubtitle}
          </p>
        </div>
      </div>

      {/* Kept / Deleted counters */}
      <div className="grid grid-cols-2 gap-2">
        <div className="p-3 rounded-2xl bg-white/70 dark:bg-slate-800/40 border border-slate-200 dark:border-slate-800">
          <span className="text-[10px] uppercase font-bold tracking-wider text-slate-500 dark:text-slate-400 block">
            {t.pdfOrganizeKeptLabel}
          </span>
          <span className="text-lg font-black font-mono text-mint-600 dark:text-mint-400 mt-0.5 block">
            {keptCount}
          </span>
        </div>
        <div className="p-3 rounded-2xl bg-white/70 dark:bg-slate-800/40 border border-slate-200 dark:border-slate-800">
          <span className="text-[10px] uppercase font-bold tracking-wider text-slate-500 dark:text-slate-400 block">
            {t.pdfOrganizeDeletedLabel}
          </span>
          <span
            className={`text-lg font-black font-mono mt-0.5 block ${
              deletedCount > 0 ? 'text-rose-500' : 'text-slate-500 dark:text-slate-400'
            }`}
          >
            {deletedCount}
          </span>
        </div>
      </div>

      {/* Help text */}
      <div className="p-3.5 rounded-2xl bg-white/70 dark:bg-slate-800/40 border border-slate-200 dark:border-slate-800 space-y-2.5">
        <p className="text-[11px] text-slate-600 dark:text-slate-300 leading-relaxed">
          {t.pdfOrganizeHelpText}
        </p>

        {hasChanges && (
          <button
            type="button"
            onClick={resetPdfOrganizePages}
            className="w-full py-2 px-3 rounded-xl border border-slate-200 dark:border-slate-700 bg-slate-50 dark:bg-slate-900/60 hover:bg-slate-100 dark:hover:bg-slate-800 text-slate-700 dark:text-slate-200 font-semibold text-[11px] flex items-center justify-center gap-1.5 transition-colors cursor-pointer"
          >
            <RotateCcw className="w-3.5 h-3.5" aria-hidden="true" />
            <span>{t.pdfOrganizeReset}</span>
          </button>
        )}
      </div>

      {/* Safety note */}
      <div className="p-3 rounded-xl bg-slate-100 dark:bg-slate-800/60 text-[11px] text-slate-600 dark:text-slate-300 flex items-start gap-2 leading-snug">
        <ShieldCheck className="w-4 h-4 text-mint-500 shrink-0 mt-0.5" aria-hidden="true" />
        <span>{t.pdfOrganizeSafetyNote}</span>
      </div>
    </div>
  );
};
