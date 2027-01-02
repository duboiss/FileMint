import { useEffect, useRef, useState } from 'react';
import { ArrowLeft, ArrowRight, FilePlus2, GripVertical, Plus, RotateCcw, RotateCw, Trash2, Undo2 } from '../icons';
import { useFileMintStore } from '../../store/useFileMintStore';
import { readPdfBytes } from '../../utils/pdfPreview';
import { loadPdfDocument, renderPdfPageFromDoc } from '../../utils/pdfPreviewRenderer';
import { insertPdfIntoOrganize } from '../ActionConfig/pdf/insertOrganizePdf';
import type { FileItem, PdfOrganizePageItem } from '../../types';
import { PageThumbnail, PdfGridLayout } from './PdfGridLayout';
import { usePdfThumbnails } from './usePdfThumbnails';

function useExternalPageThumbnails(items: PdfOrganizePageItem[]) {
  const [thumbs, setThumbs] = useState<Record<string, Record<number, string>>>({});
  const loadedRef = useRef<Set<string>>(new Set());
  const unmountedRef = useRef(false);

  const sourceKey = Array.from(
    new Set(items.map((item) => item.source_path).filter((p): p is string => Boolean(p))),
  ).join('\n');

  useEffect(() => {
    unmountedRef.current = false;
    return () => {
      unmountedRef.current = true;
    };
  }, []);

  useEffect(() => {
    if (!sourceKey) {
      loadedRef.current.clear();
      setThumbs({});
      return;
    }

    const paths = sourceKey.split('\n');
    for (const path of paths) {
      if (loadedRef.current.has(path)) continue;
      loadedRef.current.add(path);

      void (async () => {
        let document: Awaited<ReturnType<typeof loadPdfDocument>> | undefined;
        try {
          const bytes = await readPdfBytes(path);
          if (!bytes || unmountedRef.current) return;
          document = await loadPdfDocument(bytes);
          if (unmountedRef.current) return;

          let batch: Record<number, string> = {};
          for (let page = 1; page <= document.numPages && !unmountedRef.current; page++) {
            try {
              const rendered = await renderPdfPageFromDoc(document, page, 320);
              if (unmountedRef.current) return;
              batch[page] = rendered.dataUrl;
            } catch {
              // Keep other pages usable if one thumbnail fails to render.
            }
            if (Object.keys(batch).length >= 4 || page === document.numPages) {
              const ready = batch;
              batch = {};
              setThumbs((prev) => ({ ...prev, [path]: { ...prev[path], ...ready } }));
            }
          }
        } catch {
          // Ignore thumbnail errors for inserted PDFs; export still validates on the backend.
        } finally {
          document?.cleanup().catch(() => {});
          document?.loadingTask.destroy().catch(() => {});
        }
      })();
    }
  }, [sourceKey]);

  return thumbs;
}

function PageActions({ item, index }: { item: PdfOrganizePageItem; index: number }) {
  const { movePdfOrganizePage, pdfOrganizePages, rotatePdfOrganizePage, toggleDeletePdfOrganizePage, t } = useFileMintStore();
  const deleteLabel = item.deleted ? t.pdfOrganizeRestore : t.pdfOrganizeDelete;
  return (
    <div className="fm-pdf-actions">
      <button type="button" disabled={index === 0} onClick={() => movePdfOrganizePage(index, index - 1)}
        aria-label={t.pdfOrganizeMoveLeft} title={t.pdfOrganizeMoveLeft}>
        <ArrowLeft aria-hidden="true" />
      </button>
      <button type="button" disabled={index === pdfOrganizePages.length - 1} onClick={() => movePdfOrganizePage(index, index + 1)}
        aria-label={t.pdfOrganizeMoveRight} title={t.pdfOrganizeMoveRight}>
        <ArrowRight aria-hidden="true" />
      </button>
      {!item.deleted && (
        <>
          <button type="button" onClick={() => rotatePdfOrganizePage(item.id, -90)}
            aria-label={t.pdfOrganizeRotateLeft} title={t.pdfOrganizeRotateLeft}>
            <RotateCcw aria-hidden="true" />
          </button>
          <button type="button" onClick={() => rotatePdfOrganizePage(item.id, 90)}
            aria-label={t.pdfOrganizeRotateRight} title={t.pdfOrganizeRotateRight}>
            <RotateCw aria-hidden="true" />
          </button>
        </>
      )}
      <button type="button" className="ml-auto" onClick={() => toggleDeletePdfOrganizePage(item.id)}
        aria-label={deleteLabel} title={deleteLabel}>
        {item.deleted ? <Undo2 aria-hidden="true" /> : <Trash2 aria-hidden="true" />}
      </button>
    </div>
  );
}

export function OrganizePageGrid({ file }: { file: FileItem }) {
  const { pdfOrganizePages, movePdfOrganizePage, resetPdfOrganizePages, t } = useFileMintStore();
  const { pages, loading, error } = usePdfThumbnails(file, 'organize');
  const externalThumbs = useExternalPageThumbnails(pdfOrganizePages);
  const [dragIndex, setDragIndex] = useState<number | null>(null);
  const [overIndex, setOverIndex] = useState<number | null>(null);
  const kept = pdfOrganizePages.filter((page) => !page.deleted).length;

  function stopDrag() {
    setDragIndex(null);
    setOverIndex(null);
  }

  return (
    <PdfGridLayout
      file={file} count={`${kept} / ${pdfOrganizePages.length} ${t.pagesWord}`}
      loading={loading} error={error} organize
      tools={
        <>
          <button type="button" onClick={() => void insertPdfIntoOrganize()}>
            <FilePlus2 aria-hidden="true" />{t.pdfOrganizeInsertPdf}
          </button>
          <button type="button" onClick={resetPdfOrganizePages}>
            <RotateCcw aria-hidden="true" />{t.pdfOrganizeReset}
          </button>
        </>
      }
    >
      {pdfOrganizePages.map((item, index) => (
        <div
          key={item.id} draggable className="fm-pdf-card" data-deleted={item.deleted}
          data-dragging={dragIndex === index} data-drop={overIndex === index && dragIndex !== index}
          onDragStart={() => setDragIndex(index)}
          onDragOver={(event) => {
            event.preventDefault();
            setOverIndex(index);
          }}
          onDragLeave={() => setOverIndex(null)}
          onDrop={(event) => {
            event.preventDefault();
            if (dragIndex !== null) movePdfOrganizePage(dragIndex, index);
            stopDrag();
          }}
          onDragEnd={stopDrag}
        >
          <div className="flex min-w-0 items-center gap-1.5">
            <GripVertical className="size-3.5 shrink-0 text-(--fm-muted)" aria-hidden="true" />
            <b className="shrink-0">#{index + 1}</b>
            {item.source_name ? (
              <span
                className="min-w-0 truncate text-[11px] text-(--fm-accent)"
                title={`${item.source_name} — ${t.pdfPageNumber} ${item.page_number}`}
              >
                {item.source_name} ({item.page_number})
              </span>
            ) : item.page_number !== index + 1 ? (
              <span className="shrink-0 text-(--fm-muted)">({item.page_number})</span>
            ) : null}
            {item.rotation_delta !== 0 && !item.deleted && (
              <span className="ml-auto shrink-0 text-(--fm-accent)">{item.rotation_delta}°</span>
            )}
          </div>
          <PageThumbnail
            src={item.source_path ? externalThumbs[item.source_path]?.[item.page_number] : pages[item.page_number]}
            page={item.page_number}
            rotation={item.rotation_delta}
          />
          <PageActions item={item} index={index} />
        </div>
      ))}
      <button
        type="button"
        className="fm-pdf-add-card"
        onClick={() => void insertPdfIntoOrganize()}
        aria-label={t.pdfOrganizeInsertPdf}
        title={t.pdfOrganizeInsertPdf}
      >
        <Plus className="size-7" aria-hidden="true" />
        <span className="text-xs font-medium">{t.pdfOrganizeInsertPdf}</span>
      </button>
    </PdfGridLayout>
  );
}
