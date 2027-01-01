import { useFileMintStore } from '../../store/useFileMintStore';
import { AlertCircle, Info, Sparkles, X, CheckCircle2 } from '../icons';

export function Notifications() {
  const { watchToastVisible, lastWatchEvent, dismissWatchToast, appToast, dismissAppToast, t, screen } = useFileMintStore();
  const ToastIcon = appToast?.type === 'error' ? AlertCircle : appToast?.type === 'info' ? Info : CheckCircle2;
  if (!appToast && !watchToastVisible) return null;

  return (
    <div
      role="status"
      aria-live="polite"
      aria-atomic="false"
      className={`fixed right-6 z-50 flex flex-col gap-2.5 pointer-events-none ${
        screen === 'config' ? 'top-[10.5rem]' : 'bottom-6'
      }`}
    >
      {/* Watch Folder Toast */}
      {watchToastVisible && lastWatchEvent && (
        <div className="pointer-events-auto p-4 rounded-2xl bg-slate-900/95 dark:bg-slate-800/95 text-white shadow-2xl border border-slate-700/70 backdrop-blur-md flex items-center gap-3 animate-fadeIn">
          <div className="h-9 w-9 rounded-xl bg-mint-500/20 text-mint-400 flex items-center justify-center shrink-0">
            <Sparkles className="w-5 h-5 text-mint-400" />
          </div>
          <div className="min-w-0 pr-2">
            <div className="text-[11px] font-bold text-mint-400 uppercase tracking-wider">
              {t.watchFolderProcessedToast}
            </div>
            <div className="text-xs font-semibold text-slate-100 truncate max-w-xs">
              {lastWatchEvent.file_name}
            </div>
            <div className="text-[10px] text-emerald-400 font-mono mt-0.5">
              -{Math.max(0, Math.round(((lastWatchEvent.original_bytes - lastWatchEvent.final_bytes) / (lastWatchEvent.original_bytes || 1)) * 100))}%
            </div>
          </div>
          <button
            onClick={() => dismissWatchToast()}
            aria-label={t.close}
            className="p-1 rounded-lg text-slate-400 hover:text-white hover:bg-white/10 transition-colors cursor-pointer ml-1"
          >
            <X className="w-4 h-4" />
          </button>
        </div>
      )}

      {/* General App Toast */}
      {appToast && (
        <div className="pointer-events-auto p-4 rounded-2xl bg-slate-900/95 dark:bg-slate-800/95 text-white shadow-2xl border border-slate-700/70 backdrop-blur-md flex items-center gap-3 animate-fadeIn">
          <div className="h-9 w-9 rounded-xl bg-mint-500/20 text-mint-400 flex items-center justify-center shrink-0">
            <ToastIcon className={appToast.type === 'error' ? 'size-5 text-red-400' : 'size-5'} />
          </div>
          <div className="min-w-0 pr-2">
            <div className="text-xs font-bold text-slate-100">
              {appToast.title}
            </div>
            {appToast.description && (
              <div className="text-[11px] text-slate-400 mt-0.5 max-w-xs">
                {appToast.description}
              </div>
            )}
          </div>
          <button
            onClick={() => dismissAppToast()}
            aria-label={t.close}
            className="p-1 rounded-lg text-slate-400 hover:text-white hover:bg-white/10 transition-colors cursor-pointer ml-1"
          >
            <X className="w-4 h-4" />
          </button>
        </div>
      )}
    </div>
  );
}
