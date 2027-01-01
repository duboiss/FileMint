import { useFileMintStore } from '../../store/useFileMintStore';
import { AlertCircle, AlertTriangle, Info, Sparkles, X, CheckCircle2 } from '../icons';

export function Notifications() {
  const { watchToastVisible, lastWatchEvent, dismissWatchToast, appToast, dismissAppToast, t, screen } = useFileMintStore();
  const ToastIcon =
    appToast?.type === 'error'
      ? AlertCircle
      : appToast?.type === 'warning'
      ? AlertTriangle
      : appToast?.type === 'info'
      ? Info
      : CheckCircle2;
  if (!appToast && !watchToastVisible) return null;

  return (
    <div
      role="status"
      aria-live="polite"
      aria-atomic="false"
      data-screen={screen}
      className="fm-notifications"
    >
      {/* Watch Folder Toast */}
      {watchToastVisible && lastWatchEvent && (
        <div className="fm-toast animate-fadeIn">
          <div className="fm-toast-icon">
            <Sparkles className="size-5" aria-hidden="true" />
          </div>
          <div className="min-w-0 pr-2">
            <div className="text-[11px] font-bold uppercase tracking-wider text-(--fm-accent)">
              {t.watchFolderProcessedToast}
            </div>
            <div className="max-w-xs truncate text-xs font-semibold">
              {lastWatchEvent.file_name}
            </div>
            <div className="mt-0.5 font-mono text-[10px] text-(--fm-accent)">
              -{Math.max(0, Math.round(((lastWatchEvent.original_bytes - lastWatchEvent.final_bytes) / (lastWatchEvent.original_bytes || 1)) * 100))}%
            </div>
          </div>
          <button
            onClick={() => dismissWatchToast()}
            aria-label={t.close}
            className="fm-toast-close"
          >
            <X className="size-4" aria-hidden="true" />
          </button>
        </div>
      )}

      {/* General App Toast */}
      {appToast && (
        <div className="fm-toast animate-fadeIn" data-tone={appToast.type}>
          <div className="fm-toast-icon">
            <ToastIcon className="size-5" aria-hidden="true" />
          </div>
          <div className="min-w-0 pr-2">
            <div className="text-xs font-bold">
              {appToast.title}
            </div>
            {appToast.description && (
              <div className="mt-0.5 max-w-xs text-[11px] text-(--fm-sub)">
                {appToast.description}
              </div>
            )}
          </div>
          <button
            onClick={() => dismissAppToast()}
            aria-label={t.close}
            className="fm-toast-close"
          >
            <X className="size-4" aria-hidden="true" />
          </button>
        </div>
      )}
    </div>
  );
}
