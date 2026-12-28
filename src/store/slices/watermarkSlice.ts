import { invoke } from '@tauri-apps/api/core';
import type {
  BatchSummary,
  ImageConfigTab,
  ImagesToPdfOptions,
  PdfPageImageResult,
  PdfSecurityOptions,
  WatermarkOptions,
} from '../../types';
import { loadPdfDocument } from '../../utils/pdfPreviewRenderer';
import {
  DEFAULT_WATERMARK_OPTIONS,
  renderWatermarkedImageBytes,
  renderWatermarkedPdfPage,
} from '../../utils/watermarkRenderer';
import type { StoreGet, StoreSet } from '../types';
import { isTauriEnv } from '../helpers';
import { isPdfToImageCancelled, setPdfToImageCancelled } from '../runtime';

const IMAGE_MIME_BY_EXT: Record<string, string> = {
  jpg: 'image/jpeg',
  jpeg: 'image/jpeg',
  png: 'image/png',
  webp: 'image/webp',
  gif: 'image/gif',
  bmp: 'image/bmp',
  avif: 'image/avif',
  tiff: 'image/tiff',
  tif: 'image/tiff',
};

const DEFAULT_WATERMARK_STORAGE_KEY = 'filemint_default_watermark_text';
const FALLBACK_WATERMARK_TEXT = 'Confidentiel';

const getInitialDefaultWatermarkText = (): string => {
  try {
    const saved = localStorage.getItem(DEFAULT_WATERMARK_STORAGE_KEY);
    if (typeof saved === 'string' && saved.trim().length > 0) {
      return saved;
    }
  } catch {}
  return FALLBACK_WATERMARK_TEXT;
};

export const createWatermarkSlice = (set: StoreSet, get: StoreGet) => {
  const initialDefaultWatermarkText = getInitialDefaultWatermarkText();
  return {
  activeImageTab: 'presets' as ImageConfigTab,
  setActiveImageTab: (tab: ImageConfigTab) => {
    set({ activeImageTab: tab });
  },

  defaultWatermarkText: initialDefaultWatermarkText,
  setDefaultWatermarkText: (text: string) => {
    const cleaned = text.trim() || FALLBACK_WATERMARK_TEXT;
    try {
      localStorage.setItem(DEFAULT_WATERMARK_STORAGE_KEY, cleaned);
    } catch {}
    set((state) => ({
      defaultWatermarkText: cleaned,
      watermarkOptions: { ...state.watermarkOptions, text: cleaned },
    }));
  },

  watermarkOptions: {
    ...DEFAULT_WATERMARK_OPTIONS,
    text: initialDefaultWatermarkText,
  } as WatermarkOptions,
  setWatermarkOptions: (options: Partial<WatermarkOptions>) => {
    set((state) => ({
      watermarkOptions: { ...state.watermarkOptions, ...options },
    }));
  },

  imagesToPdfOptions: {
    page_size: 'a4',
    orientation: 'auto',
    margin_pt: 20,
    jpeg_quality: 85,
    output_name: 'images_combinees',
  } as ImagesToPdfOptions,
  setImagesToPdfOptions: (options: Partial<ImagesToPdfOptions>) => {
    set((state) => ({
      imagesToPdfOptions: { ...state.imagesToPdfOptions, ...options },
    }));
  },
  imagesToPdfOrder: [] as string[],
  reorderImagesToPdf: (fromIdx: number, toIdx: number) => {
    const { files, imagesToPdfOrder } = get();
    const imgPaths = files.filter((f) => f.fileType === 'image').map((f) => f.path);
    const current =
      imagesToPdfOrder.length > 0
        ? [
            ...imagesToPdfOrder.filter((p) => imgPaths.includes(p)),
            ...imgPaths.filter((p) => !imagesToPdfOrder.includes(p)),
          ]
        : imgPaths;
    if (fromIdx < 0 || toIdx < 0 || fromIdx >= current.length || toIdx >= current.length) return;
    const next = [...current];
    const [moved] = next.splice(fromIdx, 1);
    next.splice(toIdx, 0, moved);
    set({ imagesToPdfOrder: next });
  },

  executeImagesToPdf: async (): Promise<boolean> => {
    const { files, imagesToPdfOrder, imagesToPdfOptions, destinationConfig } = get();
    const imageFiles = files.filter((f) => f.fileType === 'image');
    if (imageFiles.length === 0) return false;

    const imgPaths = imageFiles.map((f) => f.path);
    const orderedPaths =
      imagesToPdfOrder.length > 0
        ? [
            ...imagesToPdfOrder.filter((p) => imgPaths.includes(p)),
            ...imgPaths.filter((p) => !imagesToPdfOrder.includes(p)),
          ]
        : imgPaths;

    const totalOriginal = imageFiles.reduce((acc, f) => acc + f.sizeBytes, 0);

    set({
      batchRunning: true,
      screen: 'results',
      batchSummary: null,
      batchProgress: {
        current_index: 1,
        total_items: orderedPaths.length,
        current_file: `${imagesToPdfOptions.output_name || 'images_combinees'}.pdf`,
        success: true,
        error_message: null,
        saved_bytes: 0,
      },
    });

    if (!isTauriEnv()) {
      await new Promise((r) => setTimeout(r, 350));
      const fileName = `${(imagesToPdfOptions.output_name || 'images_combinees').replace(/\.pdf$/i, '')}.pdf`;
      set({
        batchRunning: false,
        batchSummary: {
          total_items: orderedPaths.length,
          success_count: orderedPaths.length,
          failure_count: 0,
          total_original_bytes: totalOriginal,
          total_final_bytes: Math.round(totalOriginal * 0.85),
          total_saved_bytes: Math.max(0, Math.round(totalOriginal * 0.15)),
          cancelled: false,
          operation: 'images_to_pdf',
          items: [
            {
              file_name: fileName,
              original_size: totalOriginal,
              final_size: Math.round(totalOriginal * 0.85),
              success: true,
              error: null,
              output_path: orderedPaths[0],
            },
          ],
        },
      });
      return true;
    }

    try {
      const saved = await invoke<PdfPageImageResult>('save_images_as_pdf', {
        inputPaths: orderedPaths,
        options: imagesToPdfOptions,
        destination: destinationConfig,
      });

      const summary: BatchSummary = {
        total_items: orderedPaths.length,
        success_count: orderedPaths.length,
        failure_count: 0,
        total_original_bytes: totalOriginal,
        total_final_bytes: saved.size_bytes,
        total_saved_bytes: Math.max(0, totalOriginal - saved.size_bytes),
        cancelled: false,
        operation: 'images_to_pdf',
        items: [
          {
            file_name: saved.file_name,
            original_size: totalOriginal,
            final_size: saved.size_bytes,
            success: true,
            error: null,
            output_path: saved.output_path,
          },
        ],
      };

      get().recordBatchCompletion(summary);
      set({ batchRunning: false, batchSummary: summary });
      return true;
    } catch (err) {
      set({
        batchRunning: false,
        batchSummary: {
          total_items: orderedPaths.length,
          success_count: 0,
          failure_count: 1,
          total_original_bytes: totalOriginal,
          total_final_bytes: 0,
          total_saved_bytes: 0,
          cancelled: false,
          operation: 'images_to_pdf',
          items: [
            {
              file_name: `${imagesToPdfOptions.output_name || 'images_combinees'}.pdf`,
              original_size: totalOriginal,
              final_size: 0,
              success: false,
              error: String(err),
              output_path: null,
            },
          ],
        },
      });
      return false;
    }
  },

  executePdfWatermark: async (): Promise<boolean> => {
    const { files, activePreviewIndex, watermarkOptions, destinationConfig, t } = get();
    const activeFile = files[activePreviewIndex];
    if (!activeFile || activeFile.fileType !== 'pdf') return false;
    if (!watermarkOptions.text.trim()) {
      get().showAppToast(t.watermarkEmptyTextError, undefined, 'error');
      return false;
    }

    setPdfToImageCancelled(false);
    set({
      batchRunning: true,
      screen: 'results',
      batchSummary: null,
      batchProgress: {
        current_index: 0,
        total_items: 1,
        current_file: activeFile.name,
        success: true,
        error_message: null,
        saved_bytes: 0,
      },
    });

    if (!isTauriEnv()) {
      await new Promise((r) => setTimeout(r, 400));
      set({
        batchRunning: false,
        batchSummary: {
          total_items: 1,
          success_count: 1,
          failure_count: 0,
          total_original_bytes: activeFile.sizeBytes,
          total_final_bytes: Math.round(activeFile.sizeBytes * 1.05),
          total_saved_bytes: 0,
          cancelled: false,
          operation: 'watermark',
          items: [
            {
              file_name: activeFile.name.replace(/\.pdf$/i, '_filigrane.pdf'),
              original_size: activeFile.sizeBytes,
              final_size: Math.round(activeFile.sizeBytes * 1.05),
              success: true,
              error: null,
              output_path: activeFile.path,
            },
          ],
        },
      });
      return true;
    }

    let pdfDoc: Awaited<ReturnType<typeof loadPdfDocument>> | null = null;
    try {
      const rawBytes = await invoke<number[] | Uint8Array>('load_pdf_bytes', {
        path: activeFile.path,
      });
      const pdfBytes = rawBytes instanceof Uint8Array ? rawBytes : new Uint8Array(rawBytes);
      pdfDoc = await loadPdfDocument(pdfBytes);

      const totalPages = pdfDoc.numPages;
      const renderedPages = [];

      for (let pageNum = 1; pageNum <= totalPages; pageNum++) {
        if (isPdfToImageCancelled()) break;
        set({
          batchProgress: {
            current_index: pageNum,
            total_items: totalPages,
            current_file: `${activeFile.name} (${pageNum}/${totalPages})`,
            success: true,
            error_message: null,
            saved_bytes: 0,
          },
        });
        const rendered = await renderWatermarkedPdfPage(pdfDoc, pageNum, watermarkOptions);
        renderedPages.push(rendered);
        await new Promise((r) => setTimeout(r, 0));
      }

      if (isPdfToImageCancelled()) {
        set({
          batchRunning: false,
          batchSummary: {
            total_items: totalPages,
            success_count: 0,
            failure_count: 0,
            total_original_bytes: activeFile.sizeBytes,
            total_final_bytes: 0,
            total_saved_bytes: 0,
            cancelled: true,
            operation: 'watermark',
            items: [],
          },
        });
        return false;
      }

      const saved = await invoke<PdfPageImageResult>('save_watermarked_pdf', {
        inputPath: activeFile.path,
        pages: renderedPages,
        destination: destinationConfig,
      });

      const summary: BatchSummary = {
        total_items: 1,
        success_count: 1,
        failure_count: 0,
        total_original_bytes: activeFile.sizeBytes,
        total_final_bytes: saved.size_bytes,
        total_saved_bytes: 0,
        cancelled: false,
        operation: 'watermark',
        items: [
          {
            file_name: saved.file_name,
            original_size: activeFile.sizeBytes,
            final_size: saved.size_bytes,
            success: true,
            error: null,
            output_path: saved.output_path,
          },
        ],
      };

      get().recordBatchCompletion(summary);
      set({ batchRunning: false, batchSummary: summary });
      return true;
    } catch (err) {
      set({
        batchRunning: false,
        batchSummary: {
          total_items: 1,
          success_count: 0,
          failure_count: 1,
          total_original_bytes: activeFile.sizeBytes,
          total_final_bytes: 0,
          total_saved_bytes: 0,
          cancelled: false,
          operation: 'watermark',
          items: [
            {
              file_name: activeFile.name,
              original_size: activeFile.sizeBytes,
              final_size: 0,
              success: false,
              error: String(err),
              output_path: null,
            },
          ],
        },
      });
      return false;
    } finally {
      if (pdfDoc) {
        await pdfDoc.cleanup().catch(() => {});
        await pdfDoc.loadingTask.destroy().catch(() => {});
      }
    }
  },

  executeImageWatermark: async (): Promise<boolean> => {
    const { files, watermarkOptions, destinationConfig, t } = get();
    const imageFiles = files.filter((f) => f.fileType === 'image');
    if (imageFiles.length === 0) return false;
    if (!watermarkOptions.text.trim()) {
      get().showAppToast(t.watermarkEmptyTextError, undefined, 'error');
      return false;
    }

    setPdfToImageCancelled(false);
    set({
      batchRunning: true,
      screen: 'results',
      batchSummary: null,
      batchProgress: {
        current_index: 0,
        total_items: imageFiles.length,
        current_file: imageFiles[0].name,
        success: true,
        error_message: null,
        saved_bytes: 0,
      },
    });

    const items: BatchSummary['items'] = [];
    let totalOriginal = 0;
    let totalFinal = 0;
    let successCount = 0;
    let failureCount = 0;

    if (!isTauriEnv()) {
      await new Promise((r) => setTimeout(r, 350));
      for (const file of imageFiles) {
        totalOriginal += file.sizeBytes;
        const est = Math.round(file.sizeBytes * 0.92);
        totalFinal += est;
        successCount += 1;
        items.push({
          file_name: `${file.name.replace(/\.[^/.]+$/, '')}_filigrane.${watermarkOptions.imageFormat}`,
          original_size: file.sizeBytes,
          final_size: est,
          success: true,
          error: null,
          output_path: file.path,
        });
      }
      set({
        batchRunning: false,
        batchSummary: {
          total_items: imageFiles.length,
          success_count: successCount,
          failure_count: 0,
          total_original_bytes: totalOriginal,
          total_final_bytes: totalFinal,
          total_saved_bytes: Math.max(0, totalOriginal - totalFinal),
          cancelled: false,
          operation: 'watermark',
          items,
        },
      });
      return true;
    }

    for (let i = 0; i < imageFiles.length; i++) {
      if (isPdfToImageCancelled()) break;
      const file = imageFiles[i];
      totalOriginal += file.sizeBytes;

      set({
        batchProgress: {
          current_index: i + 1,
          total_items: imageFiles.length,
          current_file: file.name,
          success: true,
          error_message: null,
          saved_bytes: 0,
        },
      });

      try {
        const rawBytes = await invoke<number[] | Uint8Array>('load_image_bytes', {
          path: file.path,
        });
        const sourceBytes = rawBytes instanceof Uint8Array ? rawBytes : new Uint8Array(rawBytes);
        const ext = file.name.split('.').pop()?.toLowerCase() || 'png';
        const mime = IMAGE_MIME_BY_EXT[ext] || 'image/png';

        const rendered = await renderWatermarkedImageBytes(
          sourceBytes,
          mime,
          watermarkOptions,
          watermarkOptions.imageFormat,
          watermarkOptions.imageQuality
        );

        const saved = await invoke<PdfPageImageResult>('save_watermarked_image', {
          inputPath: file.path,
          imageBytes: Array.from(rendered.bytes),
          format: watermarkOptions.imageFormat,
          quality: watermarkOptions.imageQuality,
          destination: destinationConfig,
        });

        totalFinal += saved.size_bytes;
        successCount += 1;
        items.push({
          file_name: saved.file_name,
          original_size: file.sizeBytes,
          final_size: saved.size_bytes,
          success: true,
          error: null,
          output_path: saved.output_path,
        });
      } catch (err) {
        failureCount += 1;
        items.push({
          file_name: file.name,
          original_size: file.sizeBytes,
          final_size: 0,
          success: false,
          error: String(err),
          output_path: null,
        });
      }
      await new Promise((r) => setTimeout(r, 0));
    }

    const summary: BatchSummary = {
      total_items: imageFiles.length,
      success_count: successCount,
      failure_count: failureCount,
      total_original_bytes: totalOriginal,
      total_final_bytes: totalFinal,
      total_saved_bytes: Math.max(0, totalOriginal - totalFinal),
      cancelled: isPdfToImageCancelled(),
      operation: 'watermark',
      items,
    };

    get().recordBatchCompletion(summary);
    set({ batchRunning: false, batchSummary: summary });
    return true;
  },

  pdfSecurityOptions: {
    action: 'protect',
    password: '',
    confirmPassword: '',
    allow_print: true,
    allow_copy: true,
    allow_modify: false,
  } as PdfSecurityOptions,
  setPdfSecurityOptions: (options: Partial<PdfSecurityOptions>) => {
    set((state) => ({
      pdfSecurityOptions: { ...state.pdfSecurityOptions, ...options },
    }));
  },

  executePdfSecurity: async (): Promise<boolean> => {
    const { files, activePreviewIndex, pdfSecurityOptions, destinationConfig, t } = get();
    const activeFile = files[activePreviewIndex];
    if (!activeFile || activeFile.fileType !== 'pdf') return false;

    if (!pdfSecurityOptions.password) {
      get().showAppToast(t.pdfSecurityEmptyPasswordError, undefined, 'error');
      return false;
    }
    if (
      pdfSecurityOptions.action === 'protect' &&
      pdfSecurityOptions.password !== pdfSecurityOptions.confirmPassword
    ) {
      get().showAppToast(t.pdfSecurityMismatchError, undefined, 'error');
      return false;
    }

    const isProtect = pdfSecurityOptions.action === 'protect';
    set({
      batchRunning: true,
      screen: 'results',
      batchSummary: null,
      batchProgress: {
        current_index: 1,
        total_items: 1,
        current_file: activeFile.name,
        success: true,
        error_message: null,
        saved_bytes: 0,
      },
    });

    if (!isTauriEnv()) {
      await new Promise((r) => setTimeout(r, 300));
      const suffix = isProtect ? '_protege' : '_deverrouille';
      set({
        batchRunning: false,
        pdfSecurityOptions: { ...pdfSecurityOptions, password: '', confirmPassword: '' },
        batchSummary: {
          total_items: 1,
          success_count: 1,
          failure_count: 0,
          total_original_bytes: activeFile.sizeBytes,
          total_final_bytes: activeFile.sizeBytes,
          total_saved_bytes: 0,
          cancelled: false,
          operation: 'pdf_security',
          items: [
            {
              file_name: activeFile.name.replace(/\.pdf$/i, `${suffix}.pdf`),
              original_size: activeFile.sizeBytes,
              final_size: activeFile.sizeBytes,
              success: true,
              error: null,
              output_path: activeFile.path,
            },
          ],
        },
      });
      return true;
    }

    try {
      const saved = isProtect
        ? await invoke<PdfPageImageResult>('protect_pdf_with_password', {
            inputPath: activeFile.path,
            password: pdfSecurityOptions.password,
            options: {
              allow_print: pdfSecurityOptions.allow_print,
              allow_copy: pdfSecurityOptions.allow_copy,
              allow_modify: pdfSecurityOptions.allow_modify,
            },
            destination: destinationConfig,
          })
        : await invoke<PdfPageImageResult>('unlock_pdf_with_password', {
            inputPath: activeFile.path,
            password: pdfSecurityOptions.password,
            destination: destinationConfig,
          });

      const summary: BatchSummary = {
        total_items: 1,
        success_count: 1,
        failure_count: 0,
        total_original_bytes: activeFile.sizeBytes,
        total_final_bytes: saved.size_bytes,
        total_saved_bytes: 0,
        cancelled: false,
        operation: 'pdf_security',
        items: [
          {
            file_name: saved.file_name,
            original_size: activeFile.sizeBytes,
            final_size: saved.size_bytes,
            success: true,
            error: null,
            output_path: saved.output_path,
          },
        ],
      };

      get().recordBatchCompletion(summary);
      // Immediately clear sensitive passwords from memory after operation
      set({
        batchRunning: false,
        batchSummary: summary,
        pdfSecurityOptions: { ...pdfSecurityOptions, password: '', confirmPassword: '' },
      });
      return true;
    } catch (err) {
      set({
        batchRunning: false,
        batchSummary: {
          total_items: 1,
          success_count: 0,
          failure_count: 1,
          total_original_bytes: activeFile.sizeBytes,
          total_final_bytes: 0,
          total_saved_bytes: 0,
          cancelled: false,
          operation: 'pdf_security',
          items: [
            {
              file_name: activeFile.name,
              original_size: activeFile.sizeBytes,
              final_size: 0,
              success: false,
              error: String(err),
              output_path: null,
            },
          ],
        },
      });
      return false;
    }
  },
  };
};
