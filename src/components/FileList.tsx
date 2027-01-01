import { useMemo, useState } from 'react';
import { formatFileSize, useFileMintStore } from '../store/useFileMintStore';
import { pickFiles } from '../utils/pickFiles';
import { LayoutGrid, List, Plus, StopCircle, Trash2 } from './icons';
import { FileTile } from './studio/FileTile';
import './studio/filmstrip.css';

export function FileList() {
  const files = useFileMintStore((state) => state.files);
  const active = useFileMintStore((state) => state.activePreviewIndex);
  const language = useFileMintStore((state) => state.language);
  const t = useFileMintStore((state) => state.t);
  const clear = useFileMintStore((state) => state.clearFiles);
  const running = useFileMintStore((state) => state.runningBatchTypes);
  const cancel = useFileMintStore((state) => state.cancelBatch);
  const type = files[active]?.fileType;
  const cancellable = (type === 'image' || type === 'pdf') && running[type];
  const canClear = files.some((file) => file.fileType === 'unknown' || !running[file.fileType]);
  const [list, setList] = useState(false);
  const count = files.length;
  const bytes = useMemo(() => files.reduce((sum, file) => sum + file.sizeBytes, 0), [files]);
  const label = count > 1 && files.every((file) => file.fileType === 'image')
    ? t.batchImages.replace('{count}', String(count))
    : `${count} ${count === 1 ? t.fileCountSingle : t.fileCountPlural}`;
  const modeLabel = list ? t.filmstrip : t.fileListView;
  return (
    <section className="fm-filmstrip" aria-label={label}>
      <div className="flex h-7 items-center gap-2 text-[13px]">
        <h2 className="font-semibold">{label}</h2>
        <span className="mr-auto text-xs text-(--fm-muted)">
          {formatFileSize(bytes, language).replace('.', language === 'en' ? '.' : ',')}
        </span>
        {cancellable && (
          <button
            className="flex items-center gap-1.5 rounded-lg px-2 py-1 text-xs font-semibold hover:bg-(--fm-hover)"
            onClick={() => cancel(type)}
          >
            <StopCircle size={16} /> {t.cancelBatch}
          </button>
        )}
        <button className="fm-icon-button" title={modeLabel} aria-label={modeLabel} onClick={() => setList(!list)}>
          {list ? <LayoutGrid /> : <List />}
        </button>
        <button
          className="fm-icon-button hover:text-red-400"
          title={t.clearAll}
          aria-label={t.clearAll}
          disabled={!canClear}
          onClick={clear}
        >
          <Trash2 size={17} />
        </button>
      </div>
      <div className="fm-reel" data-list={list}>
        <ul>
          {files.map((file, index) => (
            <FileTile key={file.path} file={file} index={index} selected={active === index} list={list} />
          ))}
        </ul>
        <button className="fm-add" title={t.addMore} aria-label={t.addMore} onClick={() => pickFiles()}>
          <Plus size={22} />
        </button>
      </div>
    </section>
  );
}
