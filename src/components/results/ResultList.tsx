import { fileSize } from './fileSize';
import { AlertCircle, ArrowRight, CheckCircle2, FolderOpen } from '../icons';
import { BatchThumbnail } from './BatchThumbnail';
import type { FileItem, ItemSummary } from '../../types';
import { useFileMintStore } from '../../store/useFileMintStore';
import { hasMultipleOutputFolders, revealOutput } from './summary';

interface ResultListProps {
  items: ItemSummary[];
  sources?: FileItem[];
}

export const ResultList = ({ items, sources }: ResultListProps) => {
  const t = useFileMintStore((state) => state.t);
  const language = useFileMintStore((state) => state.language);
  const showFolders = hasMultipleOutputFolders(items);

  return (
    <ul className="divide-y divide-(--fm-line)" aria-label={t.processedFilesDetails}>
      {items.map((item, index) => {
        const path = item.output_path;
        const output = path?.split(/[/\\]/).pop() || item.file_name;
        const renamed = output.replace(/\.[^.]+$/, '') !== item.file_name.replace(/\.[^.]+$/, '');
        const source = sources?.[index];
        const suffix = output.match(/\(\d+\)(?=\.[^.]+$)/)?.[0];
        const changedSize = item.original_size > 0 && item.original_size !== item.final_size;
        return (
          <li key={index} className="flex items-center gap-3 py-3.5 text-[13px]">
            <BatchThumbnail name={item.file_name} file={source?.name === item.file_name ? source : undefined} />
            <div className="min-w-0 flex-1">
              <div className="flex items-center gap-2">
                <span className="truncate font-semibold" title={path || item.file_name}>{output}</span>
                {renamed && (
                  <span
                    className="shrink-0 rounded bg-(--fm-hover) px-1.5 py-0.5 text-[10px] text-(--fm-sub)"
                    title={t.renamedNotice}
                  >
                    {suffix || t.renamedTag}
                  </span>
                )}
              </div>
              {item.file_name !== output && (
                <p title={item.file_name} className={renamed ? 'mt-0.5 truncate text-xs text-(--fm-muted)' : 'sr-only'}>
                  {t.sourceFile} · {item.file_name}
                </p>
              )}
              {item.success && (
                <div className="mt-1 flex flex-wrap items-center gap-2 text-xs tabular-nums">
                  {changedSize && (
                    <>
                      <span className="text-(--fm-sub)">{fileSize(item.original_size, language)}</span>
                      <ArrowRight aria-hidden="true" className="size-3.5 text-(--fm-muted)" />
                    </>
                  )}
                  <span className="font-semibold">{fileSize(item.final_size, language)}</span>
                </div>
              )}
              {!item.success && (
                <p className="mt-1 text-xs wrap-anywhere text-(--batch-danger) select-text">
                  {item.error || t.batchFailed}
                </p>
              )}
            </div>
            {item.success ? (
              <CheckCircle2 aria-hidden="true" className="size-[18px] shrink-0 text-(--fm-accent)" />
            ) : (
              <AlertCircle aria-hidden="true" className="size-[18px] shrink-0 text-(--batch-danger)" />
            )}
            {item.success && showFolders && path && (
              <button
                type="button"
                aria-label={t.openDestination}
                title={path}
                onClick={() => revealOutput(path)}
                className="fm-icon-button"
              >
                <FolderOpen className="size-[18px]" aria-hidden="true" />
              </button>
            )}
          </li>
        );
      })}
    </ul>
  );
};
