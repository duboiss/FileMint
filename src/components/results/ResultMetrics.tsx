import { fileSize } from './fileSize';
import { ArrowRight } from '../icons';
import type { BatchSummary } from '../../types';
import { useFileMintStore } from '../../store/useFileMintStore';

export const ResultMetrics = ({ summary }: { summary: BatchSummary }) => {
  const t = useFileMintStore((state) => state.t);
  const language = useFileMintStore((state) => state.language);
  const { total_saved_bytes: saved, total_original_bytes: original, total_final_bytes: final } = summary;
  const isOptimization = !summary.operation || summary.operation === 'optimize';
  const showSavings = isOptimization && original > 0;
  const change = original > 0
    ? (saved / original).toLocaleString(language, { style: 'percent' })
    : '';
  const headline = showSavings ? t.spaceSaved : t.pdfToImageTotalSize;
  const value = fileSize(showSavings ? Math.max(0, saved) : final, language);

  return (
    <div className="my-10 text-center">
      <div className="flex items-center justify-center gap-3">
        <h2 className="text-sm font-semibold text-(--fm-sub)">{headline}</h2>
        {showSavings && saved > 0 && (
          <span className="rounded-md bg-(--fm-accent)/10 px-2 py-1 text-[13px] font-bold text-(--fm-accent) tabular-nums">
            −{change}
          </span>
        )}
      </div>
      <p className="fm-result-value mt-2 font-display text-[clamp(48px,6.6vw,82px)] leading-[1.25] font-semibold tracking-[-.065em] text-(--fm-accent) tabular-nums">
        {value}
      </p>
      <div className="mt-5 flex items-center justify-center gap-6 text-[13px]">
        <dl>
          <dt className="text-(--fm-sub)">{summary.operation === 'pdf_to_image' ? t.pdfToImageSourceSize : t.initialWeight}</dt>
          <dd className="mt-0.5 text-base font-semibold tabular-nums">{fileSize(original, language)}</dd>
        </dl>
        {isOptimization ? (
          <ArrowRight className="size-[18px] shrink-0 text-(--fm-muted)" aria-hidden="true" />
        ) : <span className="h-8 border-l border-(--fm-line)" aria-hidden="true" />}
        <dl>
          <dt className="text-(--fm-sub)">{isOptimization ? t.batchFinalWeight : t.totalFiles}</dt>
          <dd className="mt-0.5 text-base font-semibold tabular-nums">
            {isOptimization ? fileSize(final, language) : `${summary.success_count} / ${summary.total_items}`}
          </dd>
        </dl>
      </div>
    </div>
  );
};
