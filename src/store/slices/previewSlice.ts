import { invoke } from '@tauri-apps/api/core';
import { generateDemoPreview } from '../../demo/preview';
import type { FileItem, ImageTransformOptions, PreviewResult } from '../../types';
import { generatePdfPreview } from '../../utils/pdfPreview';
import { formatPageRange } from '../../utils/pdfPreviewRenderer';
import { isTauriEnv } from '../helpers';
import { clearPreviewDebounce, getPreviewRequestId, nextPreviewRequestId } from '../runtime';
import type { StoreGet, StoreSet } from '../types';

function generateImagePreview(file: FileItem, options: ImageTransformOptions) {
  if (__FILEMINT_DEMO__ && !isTauriEnv()) return generateDemoPreview(file, options);
  return invoke<PreviewResult>('generate_image_preview', { path: file.path, options });
}

export function resetPreview() {
  clearPreviewDebounce();
  nextPreviewRequestId();
  return {
    preview: null, previewLoading: false,
    activePdfPageSizePt: null, activePdfTotalPages: 0,
    selectedPdfPages: [], pdfPageRangeInput: '', pdfOrganizePages: [],
  };
}

export const createPreviewSlice = (set: StoreSet, get: StoreGet) => ({
  preview: null,
  previewLoading: false,

  refreshPreview: async () => {
    clearPreviewDebounce();
    const { files, activePreviewIndex, imageOptions, pdfOptions } = get();
    const file = files[activePreviewIndex];
    if (!file || (file.fileType !== 'image' && file.fileType !== 'pdf')) {
      set(resetPreview());
      return;
    }

    const request = nextPreviewRequestId();
    set({ previewLoading: true });
    try {
      if (file.fileType === 'pdf') {
        const { preview, total } = await generatePdfPreview(file, pdfOptions);
        if (request !== getPreviewRequestId()) return;
        const { selectedPdfPages, activePdfTotalPages } = get();
        const pages = total ?? activePdfTotalPages;
        const selected = activePdfTotalPages === 0
          ? Array.from({ length: pages }, (_, i) => i + 1)
          : selectedPdfPages.filter((page) => page <= pages);
        set({
          activePdfTotalPages: pages, selectedPdfPages: selected,
          pdfPageRangeInput: formatPageRange(selected), preview, previewLoading: false,
        });
      } else {
        const preview = await generateImagePreview(file, imageOptions);
        if (request === getPreviewRequestId()) set({ preview, previewLoading: false });
      }
    } catch (error) {
      console.warn('Preview unavailable:', error);
      if (request === getPreviewRequestId()) set({ preview: null, previewLoading: false });
    }
  },
});
