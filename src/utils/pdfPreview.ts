import { invoke } from '@tauri-apps/api/core';
import type { FileItem, PdfCompressionOptions, PdfPreviewResponse, PreviewResult } from '../types';
import { estimateDemoPdf } from '../demo/summary';
import { demoPdf } from '../demo/files';
import { isTauriEnv } from '../store/helpers';
import { base64ToUint8Array, renderPdfPage1 } from './pdfPreviewRenderer';

export async function readPdfBytes(path: string) {
  if (!isTauriEnv()) {
    if (!__FILEMINT_DEMO__ || path !== demoPdf.path) return null;
    const response = await fetch(demoPdf.path);
    if (!response.ok) throw new Error(response.statusText);
    return new Uint8Array(await response.arrayBuffer());
  }
  const raw = await invoke<number[] | Uint8Array>('load_pdf_bytes', { path });
  return raw instanceof Uint8Array ? raw : new Uint8Array(raw);
}

async function firstPage(file: FileItem, options: PdfCompressionOptions) {
  if (isTauriEnv()) {
    try {
      const result = await invoke<PdfPreviewResponse>('generate_pdf_preview', { path: file.path, options });
      const bytes = base64ToUint8Array(result.original_page_pdf_base64);
      return {
        page: await renderPdfPage1(bytes),
        total: result.total_pages,
        original: result.original_bytes,
        estimate: result.estimated_bytes,
        savings: result.saved_percentage,
      };
    } catch (error) {
      // An unsupported optimization can still leave a document that PDF.js can display.
      console.warn('PDF estimate unavailable:', error);
    }
  }

  const bytes = await readPdfBytes(file.path);
  if (!bytes) throw new Error('PDF unavailable');
  const original = file.sizeBytes;
  let estimate = original;
  let total = null;
  if (__FILEMINT_DEMO__ && !isTauriEnv()) {
    estimate = estimateDemoPdf(original, options);
    total = 3;
  }
  return {
    page: await renderPdfPage1(bytes), total,
    original, estimate, savings: original ? Math.round(100 * (1 - estimate / original)) : 0,
  };
}

export async function generatePdfPreview(file: FileItem, options: PdfCompressionOptions) {
  const { page, total, original, estimate, savings } = await firstPage(file, options);
  // Reuse the page raster. Rendering large vector documents twice exhausts WebView memory.
  const preview: PreviewResult = {
    data_url: page.dataUrl,
    original_data_url: page.dataUrl,
    original_width: page.width,
    original_height: page.height,
    new_width: page.width,
    new_height: page.height,
    original_bytes: original,
    estimated_bytes: estimate,
    saved_percentage: savings,
    transparency_loss_warning: false,
  };
  return { preview, total };
}
