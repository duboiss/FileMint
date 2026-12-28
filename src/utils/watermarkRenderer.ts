import type * as PdfjsTypes from 'pdfjs-dist';
import type { WatermarkOptions, WatermarkImageFormat } from '../types';
import type { Language } from '../i18n/types';

export const WATERMARK_COLORS = [
  { id: 'slate', hex: '#475569' },
  { id: 'black', hex: '#0f172a' },
  { id: 'red', hex: '#dc2626' },
  { id: 'blue', hex: '#2563eb' },
  { id: 'white', hex: '#ffffff' },
] as const;

export const DEFAULT_WATERMARK_OPTIONS: WatermarkOptions = {
  text: 'Confidentiel',
  mode: 'tiled',
  opacity: 28,
  fontSize: 24,
  angle: -35,
  spacing: 115,
  color: '#475569',
  pdfDpi: 150,
  imageFormat: 'jpg',
  imageQuality: 90,
};

/**
 * Formats today's date in a user-friendly locale format for watermark stamps.
 */
export function formatTodayDate(language: Language): string {
  const now = new Date();
  const dd = String(now.getDate()).padStart(2, '0');
  const mm = String(now.getMonth() + 1).padStart(2, '0');
  const yyyy = now.getFullYear();
  if (language === 'en') {
    return `${yyyy}-${mm}-${dd}`;
  }
  if (language === 'de') {
    return `${dd}.${mm}.${yyyy}`;
  }
  return `${dd}/${mm}/${yyyy}`;
}

/**
 * Appends today's date to an existing watermark text without duplicating it.
 */
export function appendDateToWatermarkText(text: string, language: Language): string {
  const dateStr = formatTodayDate(language);
  const trimmed = text.trim();
  if (trimmed.includes(dateStr)) return trimmed;
  return trimmed ? `${trimmed} — ${dateStr}` : dateStr;
}

/**
 * Paints the watermark directly onto a Canvas 2D context so the result is
 * irreversibly flattened into the pixel data (anti-removal protection).
 */
export function drawWatermarkOnCanvas(
  ctx: CanvasRenderingContext2D,
  width: number,
  height: number,
  options: WatermarkOptions
): void {
  const text = options.text.trim();
  if (!text || width <= 0 || height <= 0) return;

  const baseSize = Math.min(width, height);
  // Scale font proportionally so preview and 150/200 DPI exports match 1:1
  const fontPx = Math.max(10, Math.round((options.fontSize / 600) * baseSize));
  const rad = (options.angle * Math.PI) / 180;
  const alpha = Math.max(0.05, Math.min(0.95, options.opacity / 100));

  ctx.save();
  ctx.globalAlpha = alpha;
  ctx.fillStyle = options.color || '#475569';
  ctx.font = `700 ${fontPx}px system-ui, -apple-system, "Segoe UI", Roboto, sans-serif`;
  ctx.textAlign = 'center';
  ctx.textBaseline = 'middle';

  // Subtle stroke halo when using white watermark for legibility on light backgrounds
  const useHalo = options.color.toLowerCase() === '#ffffff';
  if (useHalo) {
    ctx.strokeStyle = 'rgba(15, 23, 42, 0.35)';
    ctx.lineWidth = Math.max(1, fontPx * 0.08);
    ctx.lineJoin = 'round';
  }

  const drawText = (x: number, y: number) => {
    if (useHalo) ctx.strokeText(text, x, y);
    ctx.fillText(text, x, y);
  };

  if (options.mode === 'center') {
    ctx.translate(width / 2, height / 2);
    ctx.rotate(rad);
    // Shrink if wider than diagonal margin
    const maxAllowed = Math.hypot(width, height) * 0.72;
    const measured = ctx.measureText(text).width;
    if (measured > maxAllowed && measured > 0) {
      const scale = maxAllowed / measured;
      ctx.scale(scale, scale);
    }
    drawText(0, 0);
  } else {
    // Diagonal repeating staggered grid covering full rotated bounding box
    const measured = Math.max(ctx.measureText(text).width, fontPx * 4);
    const spacingFactor = Math.max(0.6, Math.min(2.2, options.spacing / 100));
    const stepX = Math.max(fontPx * 3, measured * 1.15 * spacingFactor);
    const stepY = Math.max(fontPx * 2.4, fontPx * 4.2 * spacingFactor);
    const diag = Math.hypot(width, height);

    ctx.translate(width / 2, height / 2);
    ctx.rotate(rad);

    const cols = Math.ceil(diag / stepX) + 2;
    const rows = Math.ceil(diag / stepY) + 2;

    for (let row = -rows; row <= rows; row++) {
      const y = row * stepY;
      const offsetX = row % 2 === 0 ? 0 : stepX * 0.5;
      for (let col = -cols; col <= cols; col++) {
        drawText(col * stepX + offsetX, y);
      }
    }
  }

  ctx.restore();
}

function canvasToBlobAsync(
  canvas: HTMLCanvasElement,
  mime: string,
  quality?: number
): Promise<Blob | null> {
  return new Promise((resolve) => canvas.toBlob(resolve, mime, quality));
}

function loadImageFromBlob(blob: Blob): Promise<HTMLImageElement> {
  return new Promise((resolve, reject) => {
    const url = URL.createObjectURL(blob);
    const img = new Image();
    img.onload = () => {
      URL.revokeObjectURL(url);
      resolve(img);
    };
    img.onerror = (err) => {
      URL.revokeObjectURL(url);
      reject(err);
    };
    img.src = url;
  });
}

export interface WatermarkedImageResult {
  bytes: Uint8Array;
  width: number;
  height: number;
  mimeType: string;
}

/**
 * Renders raw image bytes onto an offscreen canvas, flattens the watermark
 * into the pixels, and exports encoded image bytes for Rust persistence.
 */
export async function renderWatermarkedImageBytes(
  sourceBytes: Uint8Array,
  sourceMime: string,
  options: WatermarkOptions,
  targetFormat: WatermarkImageFormat,
  quality: number
): Promise<WatermarkedImageResult> {
  const safeCopy = new Uint8Array(sourceBytes);
  const blob = new Blob([safeCopy], { type: sourceMime || 'image/png' });
  const img = await loadImageFromBlob(blob);

  const canvas = document.createElement('canvas');
  let ctx: CanvasRenderingContext2D | null = null;
  try {
    canvas.width = Math.max(1, img.naturalWidth || img.width);
    canvas.height = Math.max(1, img.naturalHeight || img.height);
    ctx = canvas.getContext('2d', { alpha: targetFormat !== 'jpg' });
    if (!ctx) {
      throw new Error('Canvas 2D context unavailable');
    }

    if (targetFormat === 'jpg') {
      ctx.fillStyle = '#ffffff';
      ctx.fillRect(0, 0, canvas.width, canvas.height);
    }

    ctx.drawImage(img, 0, 0, canvas.width, canvas.height);
    drawWatermarkOnCanvas(ctx, canvas.width, canvas.height, options);

    const clampedQ = Math.max(10, Math.min(100, quality)) / 100;
    let outBlob: Blob | null = null;
    if (targetFormat === 'webp') {
      const webpBlob = await canvasToBlobAsync(canvas, 'image/webp', clampedQ);
      if (webpBlob && webpBlob.type === 'image/webp') outBlob = webpBlob;
    } else if (targetFormat === 'jpg') {
      outBlob = await canvasToBlobAsync(canvas, 'image/jpeg', clampedQ);
    }
    if (!outBlob) {
      outBlob = await canvasToBlobAsync(canvas, 'image/png');
    }
    if (!outBlob) {
      throw new Error('Impossible d’encoder l’image filigranée');
    }

    return {
      bytes: new Uint8Array(await outBlob.arrayBuffer()),
      width: canvas.width,
      height: canvas.height,
      mimeType: outBlob.type,
    };
  } finally {
    if (ctx) ctx.clearRect(0, 0, canvas.width, canvas.height);
    canvas.width = 1;
    canvas.height = 1;
  }
}

export interface RenderedWatermarkedPdfPage {
  jpeg_bytes: number[];
  width: number;
  height: number;
  page_width_pt: number;
  page_height_pt: number;
}

/**
 * Renders one PDF page at the requested DPI, flattens the watermark directly
 * into the rasterized pixels, and encodes a crisp JPEG ready for lopdf assembly.
 */
export async function renderWatermarkedPdfPage(
  pdfDoc: PdfjsTypes.PDFDocumentProxy,
  pageNum: number,
  options: WatermarkOptions,
  maxEdge = 4096
): Promise<RenderedWatermarkedPdfPage> {
  const targetPage = Math.max(1, Math.min(pageNum, pdfDoc.numPages));
  let page: PdfjsTypes.PDFPageProxy | null = null;
  const canvas = document.createElement('canvas');
  let ctx: CanvasRenderingContext2D | null = null;

  try {
    page = await pdfDoc.getPage(targetPage);
    const baseVp = page.getViewport({ scale: 1.0 });
    const rawScale = Math.max(0.5, (options.pdfDpi || 150) / 72.0);
    const maxRawEdge = Math.max(baseVp.width * rawScale, baseVp.height * rawScale);
    const effectiveScale = maxRawEdge > maxEdge ? rawScale * (maxEdge / maxRawEdge) : rawScale;
    const viewport = page.getViewport({ scale: effectiveScale });

    canvas.width = Math.max(1, Math.round(viewport.width));
    canvas.height = Math.max(1, Math.round(viewport.height));

    ctx = canvas.getContext('2d', { alpha: false });
    if (!ctx) {
      throw new Error('Canvas 2D context unavailable');
    }

    ctx.fillStyle = '#ffffff';
    ctx.fillRect(0, 0, canvas.width, canvas.height);

    await page.render({
      canvasContext: ctx,
      viewport,
      canvas,
      intent: 'print',
    }).promise;

    drawWatermarkOnCanvas(ctx, canvas.width, canvas.height, options);

    const blob = await canvasToBlobAsync(canvas, 'image/jpeg', 0.88);
    if (!blob) {
      throw new Error(`Impossible d’encoder la page ${targetPage}`);
    }

    const bytes = new Uint8Array(await blob.arrayBuffer());
    return {
      jpeg_bytes: Array.from(bytes),
      width: canvas.width,
      height: canvas.height,
      page_width_pt: baseVp.width,
      page_height_pt: baseVp.height,
    };
  } finally {
    if (page) {
      try {
        page.cleanup();
      } catch {}
    }
    if (ctx) ctx.clearRect(0, 0, canvas.width, canvas.height);
    canvas.width = 1;
    canvas.height = 1;
  }
}
