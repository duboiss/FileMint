import { fileSize } from '../results/fileSize';
import { BatchThumbnail } from '../results/BatchThumbnail';
import { Trash2, X } from '../icons';
import { useFileMintStore } from '../../store/useFileMintStore';
import { AddFiles } from './AddFiles';

export const ExpressQueue = () => {
  const files = useFileMintStore((state) => state.quickDropFiles);
  const quickDropType = useFileMintStore((state) => state.quickDropType);
  const removeQuickDropFile = useFileMintStore((state) => state.removeQuickDropFile);
  const clearQuickDropFiles = useFileMintStore((state) => state.clearQuickDropFiles);
  const language = useFileMintStore((state) => state.language);
  const t = useFileMintStore((state) => state.t);
  const total = files.reduce((size, file) => size + file.sizeBytes, 0);
  const labels = {
    image: t.quickDropDetectedImages,
    pdf: t.quickDropDetectedPdfs,
    video: t.quickDropDetectedVideos,
  };

  return (
    <section className="flex min-h-0 flex-1 flex-col">
      <div className="mx-6 flex min-h-[66px] shrink-0 items-center gap-3 border-b border-(--fm-line)">
        <h1 className="font-display text-[21px] font-semibold tracking-[-.04em]">
          {labels[quickDropType ?? 'image']}
        </h1>
        <span className="text-xs text-(--fm-muted) tabular-nums">
          {files.length} {files.length === 1 ? t.fileCountSingle : t.fileCountPlural} · {fileSize(total, language)}
        </span>
        <button
          type="button"
          onClick={clearQuickDropFiles}
          className="ml-auto flex items-center gap-2 py-2 text-[13px] font-semibold text-(--fm-sub) hover:text-(--batch-danger)"
        >
          <Trash2 aria-hidden="true" className="size-4" />
          {t.quickDropClearList}
        </button>
      </div>
      <div className="min-h-0 flex-1 overflow-y-auto px-6">
        <ul className="divide-y divide-(--fm-line)" aria-label={t.fileQueue}>
          {files.map((file) => (
            <li key={file.path} className="flex items-center gap-3 py-3">
              <BatchThumbnail name={file.name} file={file} />
              <span className="min-w-0 flex-1 truncate text-sm font-semibold" title={file.path}>{file.name}</span>
              {file.width && file.height ? (
                <span className="shrink-0 text-xs text-(--fm-muted) tabular-nums">{file.width.toLocaleString(language)} × {file.height.toLocaleString(language)} px</span>
              ) : null}
              <span className="w-20 shrink-0 text-right text-[13px] text-(--fm-sub) tabular-nums">
                {fileSize(file.sizeBytes, language)}
              </span>
              <button
                type="button"
                title={t.removeFileTooltip}
                aria-label={`${t.removeFileTooltip} · ${file.name}`}
                onClick={() => removeQuickDropFile(file.path)}
                className="fm-icon-button hover:text-(--batch-danger)"
              >
                <X className="size-4" aria-hidden="true" />
              </button>
            </li>
          ))}
        </ul>
        <div className="my-5 flex justify-center"><AddFiles compact /></div>
      </div>
    </section>
  );
};
