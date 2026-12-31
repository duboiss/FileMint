import { invoke } from '@tauri-apps/api/core';
import type {
  BatchSummary,
  FileItem,
  PdfCompressionOptions,
  PdfPageImageResult,
  QuickDropFileType,
  QuickDropPdfAction,
} from '../../types';
import { loadPdfDocument } from '../../utils/pdfPreviewRenderer';
import { renderWatermarkedPdfPage } from '../../utils/watermarkRenderer';
import type { StoreGet, StoreSet } from '../types';
import { getPresetOptions, isTauriEnv } from '../helpers';

const QUICK_DROP_AUTO_START_KEY = 'filemint_quick_drop_auto_start';

const getInitialQuickDropAutoStart = (): boolean => {
  try {
    return localStorage.getItem(QUICK_DROP_AUTO_START_KEY) === 'true';
  } catch {
    return false;
  }
};

export const filterQuickDropBatch = (
  incoming: FileItem[],
  currentFiles: FileItem[],
  currentType: QuickDropFileType | null
): {
  accepted: FileItem[];
  nextType: QuickDropFileType | null;
  ignoredCount: number;
  ignoredWrongTypeCount: number;
  ignoredUnsupportedCount: number;
} => {
  const existingPaths = new Set(currentFiles.map((f) => f.path));
  let detectedType: QuickDropFileType | null = currentType;
  const accepted: FileItem[] = [];
  let ignoredWrongTypeCount = 0;
  let ignoredUnsupportedCount = 0;

  for (const item of incoming) {
    if (existingPaths.has(item.path)) continue;
    if (item.fileType !== 'image' && item.fileType !== 'pdf' && item.fileType !== 'video') {
      ignoredUnsupportedCount += 1;
      continue;
    }
    if (!detectedType) {
      detectedType = item.fileType;
    }
    if (item.fileType !== detectedType) {
      ignoredWrongTypeCount += 1;
      continue;
    }
    existingPaths.add(item.path);
    accepted.push(item);
  }

  return {
    accepted,
    nextType: detectedType,
    ignoredCount: ignoredWrongTypeCount + ignoredUnsupportedCount,
    ignoredWrongTypeCount,
    ignoredUnsupportedCount,
  };
};

export const createQuickDropSlice = (set: StoreSet, get: StoreGet) => ({
  quickDropFiles: [] as FileItem[],
  quickDropType: null as QuickDropFileType | null,
  quickDropAutoStart: getInitialQuickDropAutoStart(),
  quickDropImageProfileId: 'preset_web',
  quickDropPdfAction: 'Balanced' as QuickDropPdfAction,
  quickDropRunning: false,
  quickDropLastSummary: null as BatchSummary | null,
  quickDropReturnScreen: 'home' as 'home' | 'config' | 'results',

  openQuickDropMode: () => {
    set((state) => ({
      quickDropReturnScreen:
        state.screen === 'quick_drop' ? state.quickDropReturnScreen : state.screen,
      screen: 'quick_drop',
      quickDropLastSummary: null,
    }));
  },

  closeQuickDropMode: () => {
    set((state) => ({
      screen: state.quickDropReturnScreen || 'home',
    }));
  },

  setQuickDropAutoStart: (enabled: boolean) => {
    try {
      localStorage.setItem(QUICK_DROP_AUTO_START_KEY, String(enabled));
    } catch {}
    set({ quickDropAutoStart: enabled });
  },

  setQuickDropImageProfileId: (profileId: string) => {
    set({ quickDropImageProfileId: profileId });
  },

  setQuickDropPdfAction: (action: QuickDropPdfAction) => {
    set({ quickDropPdfAction: action });
  },

  removeQuickDropFile: (path: string) => {
    set((state) => {
      const nextFiles = state.quickDropFiles.filter((f) => f.path !== path);
      return {
        quickDropFiles: nextFiles,
        quickDropType: nextFiles.length > 0 ? state.quickDropType : null,
      };
    });
  },

  clearQuickDropFiles: () => {
    set({
      quickDropFiles: [],
      quickDropType: null,
      quickDropLastSummary: null,
    });
  },

  addQuickDropFiles: async (paths: string[]) => {
    if (paths.length === 0) return;

    const state = get();
    let incoming: FileItem[];

    if (!isTauriEnv()) {
      // Browser demo mode: derive type from extension
      incoming = paths.map((p, idx) => {
        const lower = p.toLowerCase();
        const isPdf = lower.endsWith('.pdf');
        const isVideo = /\.(mp4|mov|mkv|webm|avi|m4v)$/.test(lower);
        const isImg = /\.(jpg|jpeg|png|webp|avif|bmp|gif|tiff|tif|heic|heif)$/.test(lower);
        return {
          path: p,
          name: p.split(/[\\/]/).pop() || `file_${idx + 1}`,
          sizeBytes: isVideo ? 18_000_000 : isPdf ? 1_200_000 : 850_000,
          fileType: isPdf ? 'pdf' : isVideo ? 'video' : isImg ? 'image' : 'unknown',
          format: isPdf
            ? 'PDF'
            : isVideo
            ? (lower.split('.').pop() || 'MP4').toUpperCase()
            : isImg
            ? (lower.split('.').pop() || 'JPG').toUpperCase()
            : 'UNKNOWN',
        };
      });
    } else {
      try {
        const rawMetadata = await invoke<
          Array<{
            path: string;
            name: string;
            size_bytes: number;
            file_type: 'image' | 'pdf' | 'video' | 'unknown';
            format: string;
            width?: number;
            height?: number;
            has_gps?: boolean;
            has_exif?: boolean;
          }>
        >('get_files_metadata', { paths });

        incoming = rawMetadata.map((m) => ({
          path: m.path,
          name: m.name,
          sizeBytes: m.size_bytes,
          fileType: m.file_type,
          format: m.format,
          width: m.width,
          height: m.height,
          hasGps: m.has_gps ?? false,
          hasExif: m.has_exif ?? false,
        }));
      } catch (err) {
        get().showAppToast(String(err), undefined, 'error');
        return;
      }
    }

    const result = filterQuickDropBatch(
      incoming,
      state.quickDropFiles,
      state.quickDropType
    );

    if (result.ignoredWrongTypeCount > 0 && result.nextType) {
      const msg =
        result.nextType === 'image'
          ? state.t.quickDropIgnoredPdfs.replace('{n}', String(result.ignoredWrongTypeCount))
          : result.nextType === 'video'
          ? state.t.quickDropIgnoredNonVideos.replace('{n}', String(result.ignoredWrongTypeCount))
          : state.t.quickDropIgnoredImages.replace('{n}', String(result.ignoredWrongTypeCount));
      get().showAppToast(state.t.quickDropMixedWarningTitle, msg, 'info');
    } else if (result.ignoredUnsupportedCount > 0) {
      get().showAppToast(state.t.unsupportedFilesAlert, undefined, 'info');
    }

    if (result.accepted.length === 0) return;

    set({
      quickDropFiles: [...state.quickDropFiles, ...result.accepted],
      quickDropType: result.nextType,
      quickDropLastSummary: null,
    });

    if (get().quickDropAutoStart && !get().quickDropRunning) {
      await get().executeQuickDrop();
    }
  },

  executeQuickDrop: async (): Promise<boolean> => {
    const {
      quickDropFiles,
      quickDropType,
      quickDropImageProfileId,
      quickDropPdfAction,
      quickDropVideoProfile,
      videoOptions,
      customProfiles,
      destinationConfig,
      watermarkOptions,
      defaultWatermarkText,
      t,
    } = get();

    if (quickDropFiles.length === 0 || !quickDropType) return false;

    const batchFiles = [...quickDropFiles];
    const totalOriginal = batchFiles.reduce((acc, f) => acc + f.sizeBytes, 0);

    set({
      quickDropRunning: true,
      quickDropLastSummary: null,
      batchProgress: {
        current_index: 0,
        total_items: batchFiles.length,
        current_file: batchFiles[0].name,
        success: true,
        error_message: null,
        saved_bytes: 0,
      },
    });

    if (!isTauriEnv()) {
      await new Promise((r) => setTimeout(r, 350));
      const estSaved = quickDropPdfAction === 'watermark' ? 0 : Math.round(totalOriginal * 0.35);
      const summary: BatchSummary = {
        total_items: batchFiles.length,
        success_count: batchFiles.length,
        failure_count: 0,
        total_original_bytes: totalOriginal,
        total_final_bytes: Math.max(0, totalOriginal - estSaved),
        total_saved_bytes: estSaved,
        cancelled: false,
        operation:
          quickDropType === 'pdf' && quickDropPdfAction === 'metadata_strip'
            ? 'pdf_metadata'
            : quickDropType === 'pdf' && quickDropPdfAction === 'watermark'
            ? 'watermark'
            : 'optimize',
        items: batchFiles.map((f) => ({
          file_name: f.name,
          original_size: f.sizeBytes,
          final_size: Math.max(0, Math.round(f.sizeBytes * 0.65)),
          success: true,
          error: null,
          output_path: f.path,
        })),
      };
      get().recordBatchCompletion(summary);
      set({
        quickDropRunning: false,
        quickDropLastSummary: summary,
        quickDropFiles: [],
        quickDropType: null,
      });
      return true;
    }

    try {
      let summary: BatchSummary;

      if (quickDropType === 'image') {
        const profile = customProfiles.find((p) => p.id === quickDropImageProfileId);
        const imageOptions = profile ? profile.options : getPresetOptions('web');
        summary = await invoke<BatchSummary>('start_batch_processing', {
          request: {
            items: batchFiles.map((file) => ({
              input_path: file.path,
              action: { Image: imageOptions },
            })),
            destination: destinationConfig,
          },
        });
      } else if (quickDropType === 'video') {
        summary = await invoke<BatchSummary>('start_batch_processing', {
          request: {
            items: batchFiles.map((file) => ({
              input_path: file.path,
              action: {
                Video: {
                  ...videoOptions,
                  profile: quickDropVideoProfile,
                },
              },
            })),
            destination: destinationConfig,
          },
        });
      } else if (
        quickDropPdfAction === 'Readable' ||
        quickDropPdfAction === 'Balanced' ||
        quickDropPdfAction === 'Compact'
      ) {
        const pdfOpts: PdfCompressionOptions = {
          profile: quickDropPdfAction,
          optimize_structure: true,
          recompress_images: true,
        };
        summary = await invoke<BatchSummary>('start_batch_processing', {
          request: {
            items: batchFiles.map((file) => ({
              input_path: file.path,
              action: { Pdf: pdfOpts },
            })),
            destination: destinationConfig,
          },
        });
      } else if (quickDropPdfAction === 'metadata_strip') {
        const items: BatchSummary['items'] = [];
        let successCount = 0;
        let failureCount = 0;
        let totalFinal = 0;
        for (let i = 0; i < batchFiles.length; i++) {
          const file = batchFiles[i];
          set({
            batchProgress: {
              current_index: i + 1,
              total_items: batchFiles.length,
              current_file: file.name,
              success: true,
              error_message: null,
              saved_bytes: 0,
            },
          });
          try {
            const saved = await invoke<PdfPageImageResult>('strip_pdf_metadata', {
              inputPath: file.path,
              options: {
                strip_info: true,
                strip_xmp: true,
                strip_thumbnails: true,
                strip_annotations: false,
              },
              destination: destinationConfig,
            });
            successCount += 1;
            totalFinal += saved.size_bytes;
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
        }
        summary = {
          total_items: batchFiles.length,
          success_count: successCount,
          failure_count: failureCount,
          total_original_bytes: totalOriginal,
          total_final_bytes: totalFinal,
          total_saved_bytes: Math.max(0, totalOriginal - totalFinal),
          cancelled: false,
          operation: 'pdf_metadata',
          items,
        };
      } else {
        // PDF Watermark batch using current watermark options / default text
        const effectiveWm = {
          ...watermarkOptions,
          text: watermarkOptions.text.trim() || defaultWatermarkText || 'Confidentiel',
        };
        const items: BatchSummary['items'] = [];
        let successCount = 0;
        let failureCount = 0;
        let totalFinal = 0;
        for (let i = 0; i < batchFiles.length; i++) {
          const file = batchFiles[i];
          set({
            batchProgress: {
              current_index: i + 1,
              total_items: batchFiles.length,
              current_file: file.name,
              success: true,
              error_message: null,
              saved_bytes: 0,
            },
          });
          let pdfDoc: Awaited<ReturnType<typeof loadPdfDocument>> | null = null;
          try {
            const rawBytes = await invoke<number[] | Uint8Array>('load_pdf_bytes', {
              path: file.path,
            });
            const pdfBytes = rawBytes instanceof Uint8Array ? rawBytes : new Uint8Array(rawBytes);
            pdfDoc = await loadPdfDocument(pdfBytes);
            const renderedPages = [];
            for (let pageNum = 1; pageNum <= pdfDoc.numPages; pageNum++) {
              renderedPages.push(await renderWatermarkedPdfPage(pdfDoc, pageNum, effectiveWm));
            }
            const saved = await invoke<PdfPageImageResult>('save_watermarked_pdf', {
              inputPath: file.path,
              pages: renderedPages,
              destination: destinationConfig,
            });
            successCount += 1;
            totalFinal += saved.size_bytes;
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
          } finally {
            if (pdfDoc) {
              await pdfDoc.cleanup().catch(() => {});
              await pdfDoc.loadingTask.destroy().catch(() => {});
            }
          }
        }
        summary = {
          total_items: batchFiles.length,
          success_count: successCount,
          failure_count: failureCount,
          total_original_bytes: totalOriginal,
          total_final_bytes: totalFinal,
          total_saved_bytes: 0,
          cancelled: false,
          operation: 'watermark',
          items,
        };
      }

      get().recordBatchCompletion(summary);
      set({
        quickDropRunning: false,
        quickDropLastSummary: summary,
        quickDropFiles: [],
        quickDropType: null,
      });
      if (summary.success_count > 0) {
        get().showAppToast(
          t.quickDropCompletedTitle,
          `${summary.success_count} / ${summary.total_items}`,
          'success'
        );
      }
      return summary.success_count > 0;
    } catch (err) {
      set({ quickDropRunning: false });
      get().showAppToast(String(err), undefined, 'error');
      return false;
    }
  },
});
