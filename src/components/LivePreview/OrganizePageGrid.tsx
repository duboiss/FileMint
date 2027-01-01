import { useState } from 'react';
import { ArrowLeft, ArrowRight, GripVertical, RotateCcw, RotateCw, Trash2, Undo2 } from '../icons';
import { useFileMintStore } from '../../store/useFileMintStore';
import type { FileItem, PdfOrganizePageItem } from '../../types';
import { PageThumbnail, PdfGridLayout } from './PdfGridLayout';
import { usePdfThumbnails } from './usePdfThumbnails';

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
        <button type="button" onClick={resetPdfOrganizePages}>
          <RotateCcw aria-hidden="true" />{t.pdfOrganizeReset}
        </button>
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
          <div className="flex items-center gap-1.5">
            <GripVertical className="size-3.5 text-(--fm-muted)" aria-hidden="true" />
            <b>#{index + 1}</b>
            {item.page_number !== index + 1 && <span className="text-(--fm-muted)">({item.page_number})</span>}
            {item.rotation_delta !== 0 && !item.deleted && (
              <span className="ml-auto text-(--fm-accent)">{item.rotation_delta}°</span>
            )}
          </div>
          <PageThumbnail src={pages[item.page_number]} page={item.page_number} rotation={item.rotation_delta} />
          <PageActions item={item} index={index} />
        </div>
      ))}
    </PdfGridLayout>
  );
}
