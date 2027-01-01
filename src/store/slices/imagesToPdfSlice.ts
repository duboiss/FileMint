import { invoke } from '@tauri-apps/api/core';
import type { BatchSummary, ImagesToPdfOptions, PdfPageImageResult } from '../../types';
import type { StoreGet, StoreSet } from '../types';
import { isTauriEnv } from '../helpers';

export const createImagesToPdfSlice = (set: StoreSet, get: StoreGet) => ({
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
  imagesToPdfScope: 'all' as 'all' | 'current',
  setImagesToPdfScope: (scope: 'all' | 'current') => {
    set({ imagesToPdfScope: scope });
  },
  imagesToPdfExcluded: [] as string[],
  toggleImagesToPdfInclude: (path: string) => {
    set((state) => {
      const exists = state.imagesToPdfExcluded.includes(path);
      return {
        imagesToPdfExcluded: exists
          ? state.imagesToPdfExcluded.filter((p) => p !== path)
          : [...state.imagesToPdfExcluded, path],
      };
    });
  },
  setImagesToPdfIncludeAll: (includeAll: boolean) => {
    const imgPaths = includeAll
      ? []
      : get()
          .files.filter((f) => f.fileType === 'image')
          .map((f) => f.path);
    set({ imagesToPdfExcluded: imgPaths });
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
    const {
      files,
      activePreviewIndex,
      imagesToPdfScope,
      imagesToPdfExcluded,
      imagesToPdfOrder,
      imagesToPdfOptions,
      destinationConfig,
    } = get();
    const allImageFiles = files.filter((f) => f.fileType === 'image');
    if (allImageFiles.length === 0) return false;

    const activeFile = files[activePreviewIndex];
    const imageFiles =
      imagesToPdfScope === 'current' && activeFile?.fileType === 'image'
        ? [activeFile]
        : allImageFiles.filter((f) => !imagesToPdfExcluded.includes(f.path));
    if (imageFiles.length === 0) return false;

    const imgPaths = imageFiles.map((f) => f.path);
    const orderedPaths =
      imagesToPdfScope === 'all' && imagesToPdfOrder.length > 0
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

    if (__FILEMINT_DEMO__ && !isTauriEnv()) {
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
});
