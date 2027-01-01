import { fileSize } from '../results/fileSize';
import { AlertCircle, CheckCircle2, FolderOpen } from '../icons';
import { isTauriEnv, useFileMintStore } from '../../store/useFileMintStore';
import type { BatchSummary } from '../../types';
import { firstOutput, resultTitle, revealOutput } from '../results/summary';
import { ResultList } from '../results/ResultList';

export const ExpressSummary = ({ summary }: { summary: BatchSummary }) => {
  const t = useFileMintStore((state) => state.t);
  const language = useFileMintStore((state) => state.language);
  const output = firstOutput(summary);
  const completed = !summary.cancelled && summary.failure_count === 0 && summary.success_count > 0;
  const failures = summary.items.filter((item) => !item.success);

  return (
    <div className="shrink-0 border-t border-(--fm-line) bg-(--fm-panel) px-6">
      <div className="flex items-center justify-between gap-4 py-5">
        <div role="status" className="flex items-center gap-3">
          {completed
            ? <CheckCircle2 className="size-6 shrink-0 text-(--fm-accent)" aria-hidden="true" />
            : <AlertCircle className="size-6 shrink-0 text-(--batch-danger)" aria-hidden="true" />}
          <div>
            <p className="text-sm font-semibold">
              {completed ? t.quickDropCompletedTitle : resultTitle(summary, t)}
            </p>
            <p className="mt-1 text-xs text-(--fm-sub) tabular-nums">
              {summary.success_count} / {summary.total_items} {summary.total_items === 1 ? t.fileCountSingle : t.fileCountPlural}
              {summary.success_count > 0 && summary.total_saved_bytes > 0 && !summary.failure_count && (
                <span className="ml-2 font-semibold text-(--fm-accent)">
                  −{fileSize(summary.total_saved_bytes, language)}
                </span>
              )}
            </p>
          </div>
        </div>
        {output && (
          <button
            type="button"
            className="fm-batch-secondary shrink-0"
            onClick={() => isTauriEnv() && revealOutput(output)}
          >
            <FolderOpen className="size-[18px]" aria-hidden="true" />
            {t.quickDropOpenFolder}
          </button>
        )}
      </div>
      {failures.length > 0 && (
        <div className="max-h-28 overflow-y-auto border-t border-(--fm-line)">
          <ResultList items={failures} />
        </div>
      )}
    </div>
  );
};
