import type { ReactNode } from 'react';
import { FileText, Loader2 } from '../icons';
import { useFileMintStore } from '../../store/useFileMintStore';
import type { FileItem } from '../../types';
import './pdf-grid.css';

interface PdfGridLayoutProps {
  file: FileItem;
  count: string;
  tools: ReactNode;
  loading: boolean;
  error: string | null;
  children: ReactNode;
  organize?: boolean;
}

export function PdfGridLayout({ file, count, tools, loading, error, children, organize }: PdfGridLayoutProps) {
  const t = useFileMintStore((state) => state.t);
  return (
    <>
      <div className="fm-preview-toolbar">
        <div className="fm-preview-heading">
          <h3 title={file.path}>{file.name}</h3>
          <span className="fm-preview-tag">{count}</span>
        </div>
        <div className="fm-pdf-actions">{tools}</div>
      </div>
      <div className="fm-pdf-scroll">
        {loading ? (
          <div className="flex h-full items-center justify-center gap-2 text-(--fm-sub)">
            <Loader2 className="size-4 animate-spin" aria-hidden="true" />{t.previewLoading}
          </div>
        ) : error ? (
          <div className="flex h-full flex-col items-center justify-center gap-2 text-center text-(--fm-sub)">
            <FileText className="size-6" aria-hidden="true" />
            <p>{t.previewUnavailable}</p>
            {error !== t.previewUnavailable && <p>{error}</p>}
          </div>
        ) : (
          <div className={organize ? 'fm-pdf-pages is-organizing' : 'fm-pdf-pages'}>{children}</div>
        )}
      </div>
    </>
  );
}

export function PageThumbnail({ src, page, rotation = 0 }: { src?: string; page: number; rotation?: number }) {
  const t = useFileMintStore((state) => state.t);
  return (
    <div className="fm-pdf-thumbnail">
      {src ? (
        <img
          src={src} alt={`${t.pdfPageNumber} ${page}`} loading="lazy" draggable={false}
          className={rotation % 180 ? 'is-rotated' : undefined}
          style={{ transform: `rotate(${rotation}deg)` }}
        />
      ) : (
        <Loader2 className="size-5 animate-spin text-(--fm-muted)" aria-hidden="true" />
      )}
    </div>
  );
}
