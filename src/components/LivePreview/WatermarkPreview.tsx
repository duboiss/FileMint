import { useEffect, useRef, useState } from 'react';
import { useFileMintStore, isTauriEnv } from '../../store/useFileMintStore';
import { drawWatermarkOnCanvas } from '../../utils/watermarkRenderer';
import type { PreviewResult } from '../../types';
import { loadPdfDocument, renderPdfPageFromDoc } from '../../utils/pdfPreviewRenderer';
import { invoke } from '@tauri-apps/api/core';
import { Loader2, Stamp } from '../icons';

export function WatermarkPreview({ preview }: { preview: PreviewResult | null }) {
  const { files, activePreviewIndex, watermarkOptions, t } = useFileMintStore();
  const activeFile = files[activePreviewIndex];
  const canvasRef = useRef<HTMLCanvasElement>(null);
  const [sourceImg, setSourceImg] = useState<HTMLImageElement | null>(null);
  const [loading, setLoading] = useState(false);

  const activePath = activeFile?.path;
  const fallbackDataUrl = isTauriEnv() ? null : preview?.original_data_url || preview?.data_url || null;

  // Image watermarks are already rendered by the comparison pipeline.
  useEffect(() => {
    let cancelled = false;
    let pdfDoc: Awaited<ReturnType<typeof loadPdfDocument>> | null = null;

    async function loadBase() {
      if (!activePath) return;
      setLoading(true);

      let urlToLoad: string | null;

      try {
        if (isTauriEnv()) {
          const raw = await invoke<number[] | Uint8Array>('load_pdf_bytes', { path: activePath });
          const bytes = raw instanceof Uint8Array ? raw : new Uint8Array(raw);
          if (cancelled) return;
          pdfDoc = await loadPdfDocument(bytes);
          if (cancelled) {
            await pdfDoc.loadingTask.destroy();
            return;
          }
          const rendered = await renderPdfPageFromDoc(pdfDoc, 1, 900);
          urlToLoad = rendered.dataUrl;
        } else {
          urlToLoad = fallbackDataUrl;
        }

        if (!urlToLoad || cancelled) {
          if (!cancelled) setLoading(false);
          return;
        }

        const img = new Image();
        img.onload = () => {
          if (!cancelled) {
            setSourceImg(img);
            setLoading(false);
          }
        };
        img.onerror = () => {
          if (!cancelled) setLoading(false);
        };
        img.src = urlToLoad;
      } catch {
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
  }, [activePath, fallbackDataUrl]);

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
    <>
      <div className="fm-preview-toolbar">
        <div className="fm-preview-heading">
          <h3 title={activePath}>{activeFile?.name}</h3>
          <span className="fm-preview-dimensions">{t.pdfPage1Preview}</span>
        </div>
        <span className="fm-preview-tag">
          <Stamp className="size-4" aria-hidden="true" />{t.tabWatermark}
        </span>
      </div>
      <div className="fm-preview-stage">
        {sourceImg ? (
          <canvas
            ref={canvasRef} aria-label={t.watermarkTitle}
            className="max-h-full max-w-full rounded-xl bg-white object-contain ring-1 ring-(--fm-line)"
          />
        ) : (
          <div className="flex items-center gap-2 text-(--fm-sub)">
            {loading && <Loader2 className="size-4 animate-spin text-(--fm-accent)" aria-hidden="true" />}
            {loading ? t.previewLoading : t.previewUnavailable}
          </div>
        )}
      </div>
      <div className="fm-preview-status">
        <div className="fm-preview-mode">
          <Stamp aria-hidden="true" />
          <span>{watermarkOptions.text.trim() ? t.watermarkTitle : t.previewWatermarkPrompt}</span>
        </div>
      </div>
    </>
  );
}
