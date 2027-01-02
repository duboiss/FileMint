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
  renderWatermarkedPdfPage,
} from '../../utils/watermarkRenderer';
import type { StoreGet, StoreSet } from '../types';
import { isTauriEnv } from '../helpers';
import { isPdfToImageCancelled, setPdfToImageCancelled } from '../runtime';

const DEFAULT_WATERMARK_STORAGE_KEY = 'filemint_default_watermark_text';

const getInitialDefaultWatermarkText = (fallback: string): string => {
  try {
    const saved = localStorage.getItem(DEFAULT_WATERMARK_STORAGE_KEY);
    if (typeof saved === 'string' && saved.trim().length > 0) {
      return saved;
    }
  } catch {}
  return fallback;
};

export const createWatermarkSlice = (
  set: StoreSet,
  get: StoreGet,
  fallbackText: string = 'Confidentiel'
) => {
  const initialDefaultWatermarkText = getInitialDefaultWatermarkText(fallbackText);

  return {
    activeImageTab: 'presets' as ImageConfigTab,
    setActiveImageTab: (tab: ImageConfigTab) => {
      set({ activeImageTab: tab });
    },

    defaultWatermarkText: initialDefaultWatermarkText,
    setDefaultWatermarkText: (text: string) => {
      try {
        if (text.trim().length > 0) {
          localStorage.setItem(DEFAULT_WATERMARK_STORAGE_KEY, text);
        } else {
          localStorage.removeItem(DEFAULT_WATERMARK_STORAGE_KEY);
        }
      } catch {}
      set((state) => ({
        defaultWatermarkText: text,
        watermarkOptions: { ...state.watermarkOptions, text },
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
      const { files, activePreviewIndex, watermarkOptions, pdfOutputNames, destinationConfig, t } = get();
      const activeFile = files[activePreviewIndex];
      if (!activeFile || activeFile.fileType !== 'pdf') return false;
      const customOutputName = pdfOutputNames.watermark?.trim() || null;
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

      if (__FILEMINT_DEMO__ && !isTauriEnv()) {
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
                file_name: (() => {
                  const stem = activeFile.name.replace(/\.pdf$/i, '');
                  const base = (customOutputName || '{nom}_filigrane.pdf')
                    .replace(/\{nom\}/gi, stem)
                    .replace(/\{name\}/gi, stem);
                  return base.toLowerCase().endsWith('.pdf') ? base : `${base}.pdf`;
                })(),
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
          outputName: customOutputName,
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
  };
};
