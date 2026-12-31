import React from 'react';
import { useFileMintStore, formatFileSize } from '../store/useFileMintStore';
import { Loader2, StopCircle, HardDrive, FolderPlus } from 'lucide-react';

export const BatchProgress: React.FC = () => {
  const { batchProgress, cancelBatch, files, t, language } = useFileMintStore();

  const total = batchProgress?.total_items || files.length || 1;
  const completed = batchProgress?.current_index || 0;
  const fileProgress =
    typeof batchProgress?.file_progress === 'number'
      ? Math.max(0, Math.min(1, batchProgress.file_progress))
      : 0;
  const percentage =
    completed >= total
      ? 100
      : Math.min(99, Math.max(0, Math.round(((completed + fileProgress) / total) * 100)));

  const handleContinueInBackground = () => {
    useFileMintStore.setState({ screen: files.length > 0 ? 'config' : 'home' });
  };

  return (
    <div className="flex-1 flex flex-col items-center justify-center p-8 max-w-xl mx-auto w-full select-none">
      <div className="w-full p-8 rounded-3xl bg-white dark:bg-slate-900 border border-slate-200 dark:border-slate-800 shadow-2xl flex flex-col items-center text-center">
        <div className="h-16 w-16 rounded-2xl bg-mint-500/10 text-mint-500 flex items-center justify-center mb-6">
          <Loader2 className="w-8 h-8 animate-spin text-mint-500" />
        </div>

        <h3 className="font-extrabold text-lg text-slate-800 dark:text-slate-100 mb-1">
          {t.processingTitle}
        </h3>

        <p aria-live="polite" className="text-xs text-slate-500 dark:text-slate-400 font-mono mb-6 max-w-sm truncate">
          {batchProgress?.current_file || t.initializing}
        </p>

        <div className="w-full space-y-2 mb-6">
          <div className="flex justify-between text-xs font-semibold">
            <span className="text-slate-500">{t.progressLabel}</span>
            <span className="font-mono text-mint-500">
              {completed} / {total} ({percentage}%)
            </span>
          </div>
          <div
            role="progressbar"
            aria-valuenow={percentage}
            aria-valuemin={0}
            aria-valuemax={100}
            aria-label={t.progressLabel}
            className="w-full h-3 bg-slate-100 dark:bg-slate-800 rounded-full overflow-hidden p-0.5 border border-slate-200 dark:border-slate-700"
          >
            <div
              className="h-full bg-gradient-to-r from-mint-500 to-emerald-400 rounded-full transition-all duration-300"
              style={{ width: `${percentage}%` }}
            />
          </div>
        </div>

        {batchProgress && batchProgress.saved_bytes > 0 && (
          <div className="flex items-center gap-2 px-4 py-2 rounded-xl bg-mint-500/10 text-mint-600 dark:text-mint-400 text-xs font-bold mb-6">
            <HardDrive className="w-4 h-4" />
            <span>
              {t.alreadySavedCount.replace('{amount}', formatFileSize(batchProgress.saved_bytes, language))}
            </span>
          </div>
        )}

        <div className="flex flex-wrap items-center justify-center gap-2.5">
          <button
            type="button"
            onClick={handleContinueInBackground}
            className="px-4 py-2.5 rounded-xl border border-slate-200 dark:border-slate-700 hover:border-mint-500/60 text-slate-700 dark:text-slate-200 hover:text-mint-600 dark:hover:text-mint-400 text-xs font-semibold transition-colors flex items-center gap-2 cursor-pointer"
          >
            <FolderPlus className="w-4 h-4" />
            <span>{t.batchRunInBackground}</span>
          </button>

          <button
            type="button"
            onClick={cancelBatch}
            className="px-5 py-2.5 rounded-xl border border-slate-200 dark:border-slate-700 hover:border-red-500 text-slate-600 dark:text-slate-300 hover:text-red-500 text-xs font-semibold transition-colors flex items-center gap-2 cursor-pointer"
          >
            <StopCircle className="w-4 h-4" />
            <span>{t.cancelBatch}</span>
          </button>
        </div>
      </div>
    </div>
  );
};
