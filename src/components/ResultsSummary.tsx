import { AlertCircle, ArrowLeft, CheckCircle2, FolderOpen, RotateCcw, StopCircle } from './icons';
import { useFileMintStore } from '../store/useFileMintStore';
import { useBatchEscape } from './results/useBatchEscape';
import { ResultDetails } from './results/ResultDetails';
import { ResultMetrics } from './results/ResultMetrics';
import { firstOutput, resultSubtitle, resultTitle, revealOutput } from './results/summary';
import './results/batch.css';

export { hasMultipleOutputFolders } from './results/summary';

export const ResultsSummary = () => {
  const summary = useFileMintStore((state) => state.batchSummary);
  const resetToHome = useFileMintStore((state) => state.resetToHome);
  const hasOpenFiles = useFileMintStore((state) => state.files.length > 0);
  const t = useFileMintStore((state) => state.t);

  useBatchEscape(Boolean(summary), resetToHome);

  if (!summary) return null;

  const output = firstOutput(summary);
  const failed = summary.failure_count > 0;
  const Status = summary.cancelled ? StopCircle : failed || !summary.success_count ? AlertCircle : CheckCircle2;
  const description = resultSubtitle(summary, t);
  const returnLabel = hasOpenFiles ? t.back : t.newBatch;
  const ReturnIcon = hasOpenFiles ? ArrowLeft : RotateCcw;

  return (
    <div className="fm-batch flex min-h-0 flex-1">
      <section className="fm-batch-stage flex min-w-0 flex-1 flex-col items-center overflow-y-auto p-7 text-center">
        <div className="my-auto w-full max-w-[560px]">
          <div role="status">
            <div className={Status === CheckCircle2 ? 'fm-complete' : undefined}>
              <Status
                aria-hidden="true"
                className={`mx-auto size-10 ${failed ? 'text-(--batch-danger)' : 'text-(--fm-accent)'}`}
              />
            </div>
            <h1 className="mt-4 font-display text-[clamp(32px,3.6vw,46px)] leading-tight font-semibold tracking-[-.055em]">
              {resultTitle(summary, t)}
            </h1>
            <p className="mt-2 text-sm text-(--fm-sub)">
              {description}
              {failed && (
                <span className="text-(--batch-danger)">
                  {description && ' · '}{summary.failure_count} {t.failedCount}
                </span>
              )}
            </p>
          </div>
          {summary.success_count > 0 && <ResultMetrics summary={summary} />}
          <div className="mt-9 flex flex-wrap justify-center gap-3">
            <button
              type="button"
              className="fm-primary min-h-12"
              onClick={() => output && revealOutput(output)}
              disabled={!output}
            >
              <FolderOpen className="size-[18px]" aria-hidden="true" />
              {t.openDestination}
            </button>
            <button
              type="button"
              onClick={resetToHome}
              title={`${returnLabel} (Esc)`}
              aria-keyshortcuts="Escape"
              className="fm-batch-secondary"
            >
              <ReturnIcon className="size-4" aria-hidden="true" />
              {returnLabel}
            </button>
          </div>
        </div>
      </section>
      <ResultDetails items={summary.items} />
    </div>
  );
};
