import { invoke } from '@tauri-apps/api/core';
import type {
  BatchSummary,
  ImageConfigTab,
  PdfPageImageResult,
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
  };
};
