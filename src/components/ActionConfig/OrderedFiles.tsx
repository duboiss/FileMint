import { ArrowDown, ArrowUp } from '../icons';
import { formatFileSize, useFileMintStore } from '../../store/useFileMintStore';
import type { FileItem } from '../../types';

interface OrderedFilesProps {
  files: FileItem[];
  label: string;
  onMove: (from: number, to: number) => void;
  selection?: {
    pageNumbers: ReadonlyMap<string, number>;
    onToggle: (path: string) => void;
    onSetAll: (include: boolean) => void;
  };
}

export function orderedFiles(files: FileItem[], order: string[]) {
  const remaining = new Map(files.map((file) => [file.path, file]));
  const sorted: FileItem[] = [];
  for (const path of order) {
    const file = remaining.get(path);
    if (file) sorted.push(file);
    remaining.delete(path);
  }
  return sorted.concat([...remaining.values()]);
}

export function OrderedFiles({ files, label, onMove, selection }: OrderedFilesProps) {
  const { t, language } = useFileMintStore();
  const allSelected = selection?.pageNumbers.size === files.length;
  const FileLabel = selection ? 'label' : 'span';

  return (
    <div>
      <div className="mb-2 flex flex-wrap items-center justify-between gap-x-2">
        <h3 className="fm-label">
          <span>{label}</span> · {selection && `${selection.pageNumbers.size}/`}{files.length}
        </h3>
        {selection && (
          <button
            type="button"
            className="min-h-6 text-xs font-semibold text-(--fm-accent) hover:underline"
            onClick={() => selection.onSetAll(!allSelected)}
          >
            {allSelected ? t.pdfDeselectAll : t.pdfSelectAll}
          </button>
        )}
      </div>
      <ol className="max-h-48 overflow-y-auto rounded-lg bg-(--fm-bg) p-1 text-xs">
        {files.map((file, index) => (
          <li
            key={file.path}
            className="flex items-center gap-2 border-b border-(--fm-line) px-1 py-1.5 last:border-0"
          >
            <FileLabel className="flex min-w-0 flex-1 items-center gap-2 has-[input]:cursor-pointer has-[input:not(:checked)]:opacity-60">
              {selection && (
                <input
                  type="checkbox"
                  aria-label={file.name}
                  checked={selection.pageNumbers.has(file.path)}
                  onChange={() => selection.onToggle(file.path)}
                />
              )}
              <span className="text-(--fm-muted) tabular-nums">
                {selection ? selection.pageNumbers.get(file.path) ?? '—' : index + 1}
              </span>
              <span className="min-w-0 flex-1">
                <span className="block truncate font-semibold" title={file.path}>{file.name}</span>
                <span className="fm-note">{formatFileSize(file.sizeBytes, language)}</span>
              </span>
            </FileLabel>
            <span className="flex">
              <button
                type="button"
                className="fm-icon-button"
                disabled={index === 0}
                aria-label={`${file.name} ↑`}
                title={t.pdfMoveUp}
                onClick={() => onMove(index, index - 1)}
              >
                <ArrowUp size={15} aria-hidden="true" />
              </button>
              <button
                type="button"
                className="fm-icon-button"
                disabled={index === files.length - 1}
                aria-label={`${file.name} ↓`}
                title={t.pdfMoveDown}
                onClick={() => onMove(index, index + 1)}
              >
                <ArrowDown size={15} aria-hidden="true" />
              </button>
            </span>
          </li>
        ))}
      </ol>
    </div>
  );
}
