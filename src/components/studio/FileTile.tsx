import { memo, useEffect, useRef } from 'react';
import type { FileItem } from '../../types';
import { formatFileSize, getActiveFileProgress, useFileMintStore } from '../../store/useFileMintStore';
import { Check, Loader2, MapPin, X } from '../icons';
import { FileThumbnail } from './FileThumbnail';

interface Props {
  file: FileItem;
  index: number;
  selected: boolean;
  list: boolean;
}

export const FileTile = memo(function FileTile({ file, index, selected, list }: Props) {
  const t = useFileMintStore((state) => state.t);
  const language = useFileMintStore((state) => state.language);
  const locked = useFileMintStore((state) => file.fileType !== 'unknown' && state.runningBatchTypes[file.fileType]);
  const progress = useFileMintStore((state) => getActiveFileProgress(
    file, state.batchRunning, state.runningBatchTypes, state.batchProgress, state.fileProgressMap
  ));
  const fraction = progress?.file_progress;
  const percentage = fraction == null || fraction <= 0 ? '' : `${Math.max(1, Math.min(99, Math.round(fraction * 100)))}%`;
  const button = useRef<HTMLButtonElement>(null);
  const size = formatFileSize(file.sizeBytes, language);
  const label = `${file.name} · ${size}${file.hasGps ? ' · GPS' : ''}`;

  useEffect(() => {
    if (selected) button.current?.scrollIntoView?.({ block: 'nearest', inline: 'nearest' });
  }, [selected, list]);

  return (
    <li className="fm-tile">
      <button
        ref={button}
        className="fm-tile-select"
        title={`${file.path}\n${label}`}
        aria-label={label}
        aria-current={selected ? 'true' : undefined}
        onClick={() => useFileMintStore.getState().setActivePreviewIndex(index)}
      >
        <FileThumbnail file={file} />
        {file.hasGps && <MapPin size={16} className="fm-gps" />}
        {list && <span className="flex-1 truncate text-left">{file.name}</span>}
        {progress ? (
          <span className="fm-tile-progress" role="status" aria-label={t.processingTitle}>
            {fraction === 1 ? <Check size={15} /> : <><Loader2 className="animate-spin" size={14} />{percentage}</>}
          </span>
        ) : list && <small>{size}</small>}
      </button>
      {!locked && <button
        className="fm-tile-remove"
        aria-label={`${t.removeFileTooltip} · ${file.name}`}
        title={t.removeFileTooltip}
        onClick={() => useFileMintStore.getState().removeFile(index)}
      >
        <X size={14} />
      </button>}
    </li>
  );
});
