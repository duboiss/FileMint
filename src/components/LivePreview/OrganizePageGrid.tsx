import React, { useEffect, useState, useRef } from 'react';
import { useFileMintStore, isTauriEnv } from '../../store/useFileMintStore';
import { loadPdfDocument, renderPdfPageFromDoc } from '../../utils/pdfPreviewRenderer';
import { invoke } from '@tauri-apps/api/core';
import type * as pdfjsLib from 'pdfjs-dist';
import {
  RotateCcw,
  RotateCw,
  Trash2,
  Undo2,
  ArrowLeft,
  ArrowRight,
  Loader2,
  FileText,
  GripVertical,
} from 'lucide-react';

export const OrganizePageGrid: React.FC = () => {
  const {
    files,
    activePreviewIndex,
    pdfOrganizePages,
    initPdfOrganizePages,
    rotatePdfOrganizePage,
    toggleDeletePdfOrganizePage,
    movePdfOrganizePage,
    resetPdfOrganizePages,
    t,
  } = useFileMintStore();

  const activeFile = files[activePreviewIndex];
  const activeFilePath = activeFile?.path;
  const activeFileType = activeFile?.fileType;
  const activeFileName = activeFile?.name ?? '';

  const [loading, setLoading] = useState<boolean>(true);
  const [error, setError] = useState<string | null>(null);
  const [pdfDoc, setPdfDoc] = useState<pdfjsLib.PDFDocumentProxy | null>(null);
  const [pageThumbnails, setPageThumbnails] = useState<Record<number, string>>({});
  const [dragIndex, setDragIndex] = useState<number | null>(null);
  const [dragOverIndex, setDragOverIndex] = useState<number | null>(null);
  const renderedPagesRef = useRef<Set<number>>(new Set());

  useEffect(() => {
    let isCancelled = false;
    let localDoc: pdfjsLib.PDFDocumentProxy | null = null;

    async function loadDoc() {
      if (!activeFilePath || activeFileType !== 'pdf') return;
      const store = useFileMintStore.getState();

      setLoading(true);
      setError(null);
      setPageThumbnails({});
      renderedPagesRef.current = new Set();

      try {
        let pdfBytes: Uint8Array;
        try {
          const rawBytes = await invoke<number[] | Uint8Array>('load_pdf_bytes', {
            path: activeFilePath,
          });
          pdfBytes = rawBytes instanceof Uint8Array ? rawBytes : new Uint8Array(rawBytes);
        } catch {
          if (!isTauriEnv()) {
            const total = Math.max(1, store.activePdfTotalPages || 3);
            const demoThumbs: Record<number, string> = {};
            const safeTitle = activeFileName.replace(/[<>&"]/g, '');
            for (let p = 1; p <= total; p++) {
              const svg = `<svg xmlns="http://www.w3.org/2000/svg" width="420" height="594" viewBox="0 0 420 594">
                <rect width="420" height="594" fill="#ffffff"/>
                <rect x="36" y="42" width="348" height="28" rx="6" fill="#e2e8f0"/>
                <rect x="36" y="198" width="348" height="180" rx="10" fill="${p === 1 ? '#e0f2fe' : p === 2 ? '#dcfce7' : '#f3e8ff'}"/>
                <text x="210" y="286" font-family="system-ui,sans-serif" font-size="16" font-weight="700" fill="#475569" text-anchor="middle">${safeTitle}</text>
                <text x="210" y="312" font-family="system-ui,sans-serif" font-size="13" fill="#64748b" text-anchor="middle">Page ${p} / ${total}</text>
              </svg>`;
              demoThumbs[p] = `data:image/svg+xml;utf8,${encodeURIComponent(svg)}`;
            }
            if (!isCancelled) {
              setPageThumbnails(demoThumbs);
              store.setActivePdfTotalPages(total);
              if (useFileMintStore.getState().pdfOrganizePages.length !== total) {
                initPdfOrganizePages(total);
              }
              setLoading(false);
            }
            return;
          }
          throw new Error('Impossible de lire le document PDF');
        }

        if (isCancelled) return;
        localDoc = await loadPdfDocument(pdfBytes);
        if (isCancelled) {
          localDoc.loadingTask.destroy().catch(() => {});
          return;
        }
        setPdfDoc(localDoc);
        const total = localDoc.numPages;
        store.setActivePdfTotalPages(total);
        if (useFileMintStore.getState().pdfOrganizePages.length !== total) {
          initPdfOrganizePages(total);
        }
        setLoading(false);
      } catch (err) {
        if (!isCancelled) {
          setError(err instanceof Error ? err.message : 'Erreur de chargement du PDF');
          setLoading(false);
        }
      }
    }

    loadDoc();

    return () => {
      isCancelled = true;
      if (localDoc) {
        localDoc.cleanup().catch(() => {});
        localDoc.loadingTask.destroy().catch(() => {});
      }
    };
  }, [activeFilePath, activeFileType, activeFileName, initPdfOrganizePages]);

  useEffect(() => {
    if (!pdfDoc) return;
    let isCancelled = false;

    async function renderThumbnails() {
      if (!pdfDoc) return;
      const total = pdfDoc.numPages;
      let batch: Record<number, string> = {};
      let lastFlush = Date.now();

      for (let p = 1; p <= total; p++) {
        if (isCancelled) break;
        if (renderedPagesRef.current.has(p)) continue;
        try {
          renderedPagesRef.current.add(p);
          const rendered = await renderPdfPageFromDoc(pdfDoc, p, 320);
          if (isCancelled) break;
          batch[p] = rendered.dataUrl;
          const now = Date.now();
          if (now - lastFlush > 80 || p === total) {
            const snapshot = { ...batch };
            batch = {};
            lastFlush = now;
            if (!isCancelled) {
              setPageThumbnails((prev) => ({ ...prev, ...snapshot }));
            }
          }
        } catch {
          // ignore individual thumbnail render failures
        }
      }
    }

    renderThumbnails();
    return () => {
      isCancelled = true;
    };
  }, [pdfDoc]);

  const keptCount = pdfOrganizePages.filter((p) => !p.deleted).length;

  return (
    <div className="flex-1 flex flex-col bg-slate-100/50 dark:bg-slate-950/40 overflow-hidden select-none">
      {/* Toolbar */}
      <div className="h-12 px-4 sm:px-5 border-b border-slate-200 dark:border-slate-800 bg-white/70 dark:bg-slate-900/70 flex items-center justify-between gap-3 text-xs backdrop-blur-sm shrink-0">
        <div className="flex items-center gap-2 min-w-0">
          <FileText className="w-4 h-4 text-cyan-500 shrink-0" aria-hidden="true" />
          <span className="font-bold text-slate-800 dark:text-slate-100 truncate">
            {activeFileName}
          </span>
          <span className="font-mono text-[11px] font-bold text-mint-600 dark:text-mint-400 bg-mint-500/10 px-2 py-0.5 rounded-md shrink-0">
            {keptCount} / {pdfOrganizePages.length} {t.pagesWord}
          </span>
        </div>

        <button
          type="button"
          onClick={resetPdfOrganizePages}
          className="inline-flex items-center gap-1.5 px-2.5 py-1 rounded-lg bg-slate-100 dark:bg-slate-800 hover:bg-slate-200 dark:hover:bg-slate-700 text-slate-700 dark:text-slate-200 text-[11px] font-semibold transition-colors cursor-pointer shrink-0"
        >
          <RotateCcw className="w-3.5 h-3.5" aria-hidden="true" />
          <span>{t.pdfOrganizeReset}</span>
        </button>
      </div>

      {/* Grid body */}
      <div className="flex-1 overflow-y-auto p-5">
        {loading ? (
          <div className="h-full flex items-center justify-center gap-2 text-slate-500 dark:text-slate-400 text-xs">
            <Loader2 className="w-5 h-5 animate-spin text-mint-500" aria-hidden="true" />
            <span>{t.previewLoading}</span>
          </div>
        ) : error ? (
          <div className="h-full flex items-center justify-center text-red-500 text-xs text-center p-6">
            {error}
          </div>
        ) : (
          <div className="grid grid-cols-2 sm:grid-cols-3 lg:grid-cols-4 gap-4">
            {pdfOrganizePages.map((item, idx) => {
              const thumb = pageThumbnails[item.page_number];
              const isDragging = dragIndex === idx;
              const isOver = dragOverIndex === idx && dragIndex !== null && dragIndex !== idx;

              return (
                <div
                  key={item.id}
                  draggable
                  onDragStart={() => setDragIndex(idx)}
                  onDragOver={(e) => {
                    e.preventDefault();
                    setDragOverIndex(idx);
                  }}
                  onDragLeave={() => setDragOverIndex(null)}
                  onDrop={() => {
                    if (dragIndex !== null && dragIndex !== idx) {
                      movePdfOrganizePage(dragIndex, idx);
                    }
                    setDragIndex(null);
                    setDragOverIndex(null);
                  }}
                  onDragEnd={() => {
                    setDragIndex(null);
                    setDragOverIndex(null);
                  }}
                  className={`group rounded-2xl border p-2.5 transition-all flex flex-col gap-2 bg-white dark:bg-slate-900 shadow-sm ${
                    isOver
                      ? 'border-mint-500 ring-2 ring-mint-500/40 scale-[1.02]'
                      : item.deleted
                      ? 'border-rose-300 dark:border-rose-800/70 opacity-60'
                      : 'border-slate-200 dark:border-slate-800 hover:border-mint-500/50'
                  } ${isDragging ? 'opacity-40' : ''}`}
                >
                  {/* Card header */}
                  <div className="flex items-center justify-between text-[10px] font-mono">
                    <span className="inline-flex items-center gap-1 text-slate-500 dark:text-slate-400 cursor-grab active:cursor-grabbing">
                      <GripVertical className="w-3 h-3" aria-hidden="true" />
                      <strong className="text-slate-700 dark:text-slate-200">
                        #{idx + 1}
                      </strong>
                      {item.page_number !== idx + 1 && (
                        <span className="text-slate-400">({item.page_number})</span>
                      )}
                    </span>

                    {item.rotation_delta !== 0 && !item.deleted && (
                      <span className="px-1.5 py-0.5 rounded bg-cyan-500/15 text-cyan-700 dark:text-cyan-300 font-bold">
                        {item.rotation_delta}°
                      </span>
                    )}
                    {item.deleted && (
                      <span className="px-1.5 py-0.5 rounded bg-rose-500/15 text-rose-600 dark:text-rose-400 font-bold uppercase">
                        ✕
                      </span>
                    )}
                  </div>

                  {/* Thumbnail preview with live CSS rotation */}
                  <div className="relative aspect-[3/4] rounded-xl bg-slate-100 dark:bg-slate-800 overflow-hidden flex items-center justify-center">
                    {thumb ? (
                      <img
                        src={thumb}
                        alt={`Page ${item.page_number}`}
                        draggable={false}
                        className={`max-w-full max-h-full object-contain transition-transform duration-200 ${
                          item.deleted ? 'grayscale' : ''
                        }`}
                        style={{ transform: `rotate(${item.rotation_delta}deg)` }}
                      />
                    ) : (
                      <Loader2 className="w-4 h-4 animate-spin text-slate-400" aria-hidden="true" />
                    )}
                  </div>

                  {/* Controls */}
                  <div className="flex items-center justify-between gap-1 pt-0.5">
                    <div className="flex items-center gap-0.5">
                      <button
                        type="button"
                        disabled={idx === 0}
                        onClick={() => movePdfOrganizePage(idx, idx - 1)}
                        aria-label={t.pdfOrganizeMoveLeft}
                        title={t.pdfOrganizeMoveLeft}
                        className="p-1 rounded-lg text-slate-500 dark:text-slate-400 hover:bg-slate-100 dark:hover:bg-slate-800 disabled:opacity-30 cursor-pointer disabled:cursor-not-allowed"
                      >
                        <ArrowLeft className="w-3.5 h-3.5" aria-hidden="true" />
                      </button>
                      <button
                        type="button"
                        disabled={idx === pdfOrganizePages.length - 1}
                        onClick={() => movePdfOrganizePage(idx, idx + 1)}
                        aria-label={t.pdfOrganizeMoveRight}
                        title={t.pdfOrganizeMoveRight}
                        className="p-1 rounded-lg text-slate-500 dark:text-slate-400 hover:bg-slate-100 dark:hover:bg-slate-800 disabled:opacity-30 cursor-pointer disabled:cursor-not-allowed"
                      >
                        <ArrowRight className="w-3.5 h-3.5" aria-hidden="true" />
                      </button>
                    </div>

                    <div className="flex items-center gap-0.5">
                      {!item.deleted && (
                        <>
                          <button
                            type="button"
                            onClick={() => rotatePdfOrganizePage(item.id, -90)}
                            aria-label={t.pdfOrganizeRotateLeft}
                            title={t.pdfOrganizeRotateLeft}
                            className="p-1 rounded-lg text-slate-500 dark:text-slate-400 hover:text-cyan-600 hover:bg-cyan-500/10 cursor-pointer"
                          >
                            <RotateCcw className="w-3.5 h-3.5" aria-hidden="true" />
                          </button>
                          <button
                            type="button"
                            onClick={() => rotatePdfOrganizePage(item.id, 90)}
                            aria-label={t.pdfOrganizeRotateRight}
                            title={t.pdfOrganizeRotateRight}
                            className="p-1 rounded-lg text-slate-500 dark:text-slate-400 hover:text-cyan-600 hover:bg-cyan-500/10 cursor-pointer"
                          >
                            <RotateCw className="w-3.5 h-3.5" aria-hidden="true" />
                          </button>
                        </>
                      )}
                      <button
                        type="button"
                        onClick={() => toggleDeletePdfOrganizePage(item.id)}
                        aria-label={item.deleted ? t.pdfOrganizeRestore : t.pdfOrganizeDelete}
                        title={item.deleted ? t.pdfOrganizeRestore : t.pdfOrganizeDelete}
                        className={`p-1 rounded-lg cursor-pointer ${
                          item.deleted
                            ? 'text-emerald-600 dark:text-emerald-400 hover:bg-emerald-500/10'
                            : 'text-slate-500 dark:text-slate-400 hover:text-rose-500 hover:bg-rose-500/10'
                        }`}
                      >
                        {item.deleted ? (
                          <Undo2 className="w-3.5 h-3.5" aria-hidden="true" />
                        ) : (
                          <Trash2 className="w-3.5 h-3.5" aria-hidden="true" />
                        )}
                      </button>
                    </div>
                  </div>
                </div>
              );
            })}
          </div>
        )}
      </div>
    </div>
  );
};
