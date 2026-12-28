import React, { useEffect, useRef, useState } from 'react';
import { useFileMintStore, isTauriEnv } from '../../store/useFileMintStore';
import { drawWatermarkOnCanvas } from '../../utils/watermarkRenderer';
import { loadPdfDocument, renderPdfPageFromDoc } from '../../utils/pdfPreviewRenderer';
import { invoke } from '@tauri-apps/api/core';
import { Loader2, Stamp } from 'lucide-react';

export const WatermarkPreview: React.FC = () => {
  const { files, activePreviewIndex, watermarkOptions, preview, t } = useFileMintStore();
  const activeFile = files[activePreviewIndex];
  const canvasRef = useRef<HTMLCanvasElement>(null);
  const [sourceImg, setSourceImg] = useState<HTMLImageElement | null>(null);
  const [loading, setLoading] = useState(false);

  const isPdf = activeFile?.fileType === 'pdf';
  const activePath = activeFile?.path;
  const fallbackDataUrl = preview?.original_data_url || preview?.data_url || null;

  // Load base image (either active image data URL or rendered PDF Page 1)
  useEffect(() => {
    let cancelled = false;
    let pdfDoc: Awaited<ReturnType<typeof loadPdfDocument>> | null = null;

    async function loadBase() {
      if (!activePath) return;
      setLoading(true);

      let urlToLoad: string | null;
      let objectUrlToRevoke: string | null = null;

      try {
        if (isPdf && isTauriEnv()) {
          const raw = await invoke<number[] | Uint8Array>('load_pdf_bytes', { path: activePath });
          const bytes = raw instanceof Uint8Array ? raw : new Uint8Array(raw);
          pdfDoc = await loadPdfDocument(bytes);
          if (cancelled) return;
          const rendered = await renderPdfPageFromDoc(pdfDoc, 1, 900);
          urlToLoad = rendered.dataUrl;
        } else if (!isPdf && isTauriEnv()) {
          const raw = await invoke<number[] | Uint8Array>('load_image_bytes', { path: activePath });
          const bytes = raw instanceof Uint8Array ? raw : new Uint8Array(raw);
          const safeCopy = new Uint8Array(bytes);
          objectUrlToRevoke = URL.createObjectURL(new Blob([safeCopy]));
          urlToLoad = objectUrlToRevoke;
        } else {
          urlToLoad = fallbackDataUrl;
        }

        if (!urlToLoad || cancelled) {
          if (objectUrlToRevoke) URL.revokeObjectURL(objectUrlToRevoke);
          if (!cancelled) setLoading(false);
          return;
        }

        const img = new Image();
        img.onload = () => {
          if (objectUrlToRevoke) URL.revokeObjectURL(objectUrlToRevoke);
          if (!cancelled) {
            setSourceImg(img);
            setLoading(false);
          }
        };
        img.onerror = () => {
          if (objectUrlToRevoke) URL.revokeObjectURL(objectUrlToRevoke);
          if (!cancelled) setLoading(false);
        };
        img.src = urlToLoad;
      } catch {
        if (objectUrlToRevoke) URL.revokeObjectURL(objectUrlToRevoke);
        if (!cancelled) setLoading(false);
      }
    }

    loadBase();

    return () => {
      cancelled = true;
      if (pdfDoc) {
        pdfDoc.cleanup().catch(() => {});
        pdfDoc.loadingTask.destroy().catch(() => {});
      }
    };
  }, [activePath, isPdf, fallbackDataUrl]);

  // Repaint watermark immediately whenever text or style sliders change
  useEffect(() => {
    const canvas = canvasRef.current;
    if (!canvas || !sourceImg) return;
    const ctx = canvas.getContext('2d');
    if (!ctx) return;

    const maxEdge = 1100;
    const w = sourceImg.naturalWidth || sourceImg.width || 800;
    const h = sourceImg.naturalHeight || sourceImg.height || 600;
    const scale = Math.max(w, h) > maxEdge ? maxEdge / Math.max(w, h) : 1;

    canvas.width = Math.max(1, Math.round(w * scale));
    canvas.height = Math.max(1, Math.round(h * scale));

    ctx.fillStyle = '#ffffff';
    ctx.fillRect(0, 0, canvas.width, canvas.height);
    ctx.drawImage(sourceImg, 0, 0, canvas.width, canvas.height);
    drawWatermarkOnCanvas(ctx, canvas.width, canvas.height, watermarkOptions);
  }, [sourceImg, watermarkOptions]);

  return (
    <div className="flex-1 flex flex-col bg-slate-100/50 dark:bg-slate-950/40 overflow-hidden relative select-none">
      {/* Top Preview Bar */}
      <div className="h-12 px-5 border-b border-slate-200 dark:border-slate-800 bg-white/70 dark:bg-slate-900/70 flex items-center justify-between text-xs backdrop-blur-sm z-10 shrink-0">
        <div className="flex items-center gap-2 font-semibold text-slate-800 dark:text-slate-100 min-w-0">
          <Stamp className="w-4 h-4 text-mint-500 shrink-0" aria-hidden="true" />
          <span className="truncate">{t.watermarkTitle}</span>
          {isPdf && (
            <span className="text-[10px] font-mono px-1.5 py-0.5 rounded bg-mint-500/10 text-mint-600 dark:text-mint-400 shrink-0">
              {t.pdfPage1Preview}
            </span>
          )}
        </div>
        {!watermarkOptions.text.trim() && (
          <span className="text-[11px] text-amber-600 dark:text-amber-400 font-medium truncate ml-2">
            {t.watermarkPreviewEmpty}
          </span>
        )}
      </div>

      {/* Live Canvas Stage */}
      <div className="flex-1 min-h-0 flex items-center justify-center p-6 overflow-auto">
        {loading && !sourceImg ? (
          <div className="flex flex-col items-center gap-2 text-slate-500 dark:text-slate-400 text-xs">
            <Loader2 className="w-7 h-7 animate-spin text-mint-500" />
            <span>{t.previewLoading}</span>
          </div>
        ) : (
          <canvas
            ref={canvasRef}
            aria-label={t.watermarkTitle}
            className="max-w-full max-h-full rounded-xl shadow-2xl border border-slate-200 dark:border-slate-800 bg-white object-contain"
          />
        )}
      </div>
    </div>
  );
};
