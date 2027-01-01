import { fileSize } from './fileSize';
import { HardDrive, Loader2, StopCircle } from '../icons';
import { useFileMintStore } from '../../store/useFileMintStore';
import './batch.css';

interface ProgressDisplayProps {
  title: string;
  fileCount: number;
  onCancel?: () => void;
}

export const ProgressDisplay = ({ title, fileCount, onCancel }: ProgressDisplayProps) => {
  const progress = useFileMintStore((state) => state.batchProgress);
  const t = useFileMintStore((state) => state.t);
  const language = useFileMintStore((state) => state.language);
  const total = progress?.total_items || fileCount || 1;
  const current = Math.max(0, Math.min(total, progress?.current_index ?? 0));
  // The backend advances current_index when the file finishes, including the final 1.0 event.
  const fraction = progress?.file_progress ?? 0;
  const completed = current + (fraction > 0 && fraction < 1 ? fraction : 0);
  const percentage = current === total ? 100 : Math.min(99, Math.round((completed / total) * 100));
  const currentFile = progress?.current_file || t.initializing;

  return (
    <section className="fm-batch-stage flex min-h-0 min-w-0 flex-1 items-center justify-center overflow-auto p-8 text-center">
      <div className="my-auto w-full max-w-[450px] min-w-0">
        <h1 className="flex items-center justify-center gap-3 font-display text-[26px] font-semibold tracking-[-.045em]">
          <Loader2 aria-hidden="true" className="size-6 shrink-0 animate-spin text-(--fm-accent)" />
          {title}
        </h1>
        <p aria-live="polite" title={currentFile} className="mt-2 truncate text-sm text-(--fm-sub)">
          {currentFile}
        </p>
        <div aria-hidden="true" className="mt-7 mb-4 font-display text-[clamp(68px,8vw,96px)] leading-[1.25] font-semibold tracking-[-.07em] tabular-nums">
          {percentage}<span className="ml-1 text-[.65em] text-(--fm-accent)">%</span>
        </div>
        <div
          role="progressbar"
          aria-label={t.progressLabel}
          aria-valuemin={0}
          aria-valuemax={100}
          aria-valuenow={percentage}
          className="h-2 overflow-hidden rounded-full bg-(--fm-line)"
        >
          <div
            className="h-full rounded-full bg-(--fm-accent) transition-[width] duration-200"
            style={{ width: `${percentage}%` }}
          />
        </div>
        <div className="mt-3 flex min-h-6 items-center justify-between gap-3 text-[13px] font-medium text-(--fm-sub) tabular-nums">
          <span>{t.progressLabel}</span>
          <span className="font-semibold text-(--fm-text)">{current} / {total}</span>
        </div>
        <div className="mt-5 flex min-h-6 items-center justify-center gap-2 text-[13px] font-semibold text-(--fm-accent)">
          {progress && progress.saved_bytes > 0 && (
            <>
              <HardDrive className="size-4" aria-hidden="true" />
              {t.alreadySavedCount.replace('{amount}', fileSize(progress.saved_bytes, language))}
            </>
          )}
        </div>
        {onCancel && (
          <button type="button" onClick={onCancel} className="fm-batch-secondary mt-7">
            <StopCircle className="size-[18px]" aria-hidden="true" />
            {t.cancelBatch}
          </button>
        )}
      </div>
    </section>
  );
};
