import React from 'react';
import { useFileMintStore, formatFileSize } from '../../../store/useFileMintStore';
import { Layers, Files, ArrowUp, ArrowDown, AlertCircle } from 'lucide-react';

export const MergeTab: React.FC = () => {
  const {
    files,
    pdfMergeOrder,
    reorderPdfMerge,
    pdfMergeOutputName,
    setPdfMergeOutputName,
    t,
    language,
  } = useFileMintStore();

  const pdfFiles = files.filter((f) => f.fileType === 'pdf');
  const orderedPdfFiles = pdfMergeOrder
    .map((p) => pdfFiles.find((f) => f.path === p))
    .filter((f): f is (typeof pdfFiles)[0] => Boolean(f));
  const displayMergeFiles = orderedPdfFiles.length > 0 ? orderedPdfFiles : pdfFiles;

  return (
    <div className="space-y-5">
      <div className="p-4 rounded-2xl bg-white/70 dark:bg-slate-800/40 border border-slate-200 dark:border-slate-800 space-y-2">
        <div className="flex items-center gap-2">
          <Layers className="w-4 h-4 text-blue-500" />
          <h3 className="font-bold text-xs text-slate-800 dark:text-slate-100">
            {t.pdfMergeTitle}
          </h3>
        </div>
        <p className="text-[11px] text-slate-500 dark:text-slate-400 leading-relaxed">
          {t.pdfMergeDesc}
        </p>
      </div>

      {pdfFiles.length < 2 && (
        <div className="p-4 rounded-2xl bg-amber-500/10 border border-amber-500/20 text-amber-600 dark:text-amber-400 flex items-start gap-3 text-xs">
          <AlertCircle className="w-5 h-5 shrink-0 mt-0.5" />
          <div className="leading-relaxed font-medium">
            {t.pdfMergeNeedsTwo}
          </div>
        </div>
      )}

      {/* Merge Order List */}
      <div className="space-y-2">
        <div className="flex items-center justify-between text-xs font-bold uppercase tracking-wider text-slate-500 dark:text-slate-400">
          <span className="flex items-center gap-1.5">
            <Files className="w-3.5 h-3.5 text-blue-500" />
            <span>Documents ({displayMergeFiles.length})</span>
          </span>
          <span className="text-[10px] font-normal text-slate-500 dark:text-slate-400 lowercase">
            {t.pdfMergeOrderTitle}
          </span>
        </div>

        <div className="space-y-1.5">
          {displayMergeFiles.map((file, idx) => {
            const isFirst = idx === 0;
            const isLast = idx === displayMergeFiles.length - 1;

            return (
              <div
                key={file.path}
                className="p-3 rounded-2xl bg-white/80 dark:bg-slate-800/60 border border-slate-200 dark:border-slate-700/80 flex items-center justify-between gap-3 shadow-xs"
              >
                <div className="flex items-center gap-2.5 min-w-0 flex-1">
                  <span className="w-5 h-5 rounded-lg bg-blue-500/10 text-blue-600 dark:text-blue-400 font-bold font-mono text-[11px] flex items-center justify-center shrink-0">
                    {idx + 1}
                  </span>
                  <div className="min-w-0 flex-1">
                    <div
                      className="font-semibold text-xs text-slate-800 dark:text-slate-100 truncate"
                      title={file.name}
                    >
                      {file.name}
                    </div>
                    <div className="text-[10px] text-slate-500 dark:text-slate-400 font-mono mt-0.5">
                      {formatFileSize(file.sizeBytes, language)}
                    </div>
                  </div>
                </div>

                {/* Move Up / Down Buttons */}
                <div className="flex items-center gap-1 shrink-0">
                  <button
                    type="button"
                    disabled={isFirst}
                    onClick={() => reorderPdfMerge(idx, idx - 1)}
                    className={`p-1.5 rounded-lg transition-all ${
                      isFirst
                        ? 'opacity-30 cursor-not-allowed text-slate-500 dark:text-slate-400'
                        : 'hover:bg-slate-200 dark:hover:bg-slate-700 text-slate-600 dark:text-slate-300 cursor-pointer'
                    }`}
                    title={t.pdfMoveUp}
                  >
                    <ArrowUp className="w-3.5 h-3.5" />
                  </button>
                  <button
                    type="button"
                    disabled={isLast}
                    onClick={() => reorderPdfMerge(idx, idx + 1)}
                    className={`p-1.5 rounded-lg transition-all ${
                      isLast
                        ? 'opacity-30 cursor-not-allowed text-slate-500 dark:text-slate-400'
                        : 'hover:bg-slate-200 dark:hover:bg-slate-700 text-slate-600 dark:text-slate-300 cursor-pointer'
                    }`}
                    title={t.pdfMoveDown}
                  >
                    <ArrowDown className="w-3.5 h-3.5" />
                  </button>
                </div>
              </div>
            );
          })}
        </div>
      </div>

      {/* Merged output file name */}
      <div className="p-4 rounded-2xl bg-white/70 dark:bg-slate-800/40 border border-slate-200 dark:border-slate-800 space-y-2">
        <label className="text-[10px] uppercase font-bold tracking-wider text-slate-500 dark:text-slate-400 block">
          {t.pdfMergeOutputNameLabel}
        </label>
        <input
          type="text"
          aria-label={t.pdfMergeOutputNameLabel}
          value={pdfMergeOutputName}
          onChange={(e) => setPdfMergeOutputName(e.target.value)}
          placeholder={t.pdfMergeOutputNamePlaceholder}
          className="w-full px-3 py-2 rounded-xl border border-slate-200 dark:border-slate-700 bg-white/80 dark:bg-slate-900/60 text-slate-800 dark:text-slate-100 font-mono text-xs focus:outline-none focus:ring-2 focus:ring-mint-500/30"
        />
        <p className="text-[11px] text-slate-500 dark:text-slate-400 leading-relaxed">
          {t.namingVariablesLabel}{' '}
          <code className="text-mint-500 font-mono font-semibold">{'{nom}'}</code> ={' '}
          <span className="font-semibold text-slate-600 dark:text-slate-300">
            {displayMergeFiles[0]?.name.replace(/\.[^/.]+$/, '') || 'document'}
          </span>
        </p>
      </div>
    </div>
  );
};
