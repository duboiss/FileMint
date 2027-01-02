import { invoke } from '@tauri-apps/api/core';
import type {
  BatchSummary,
  PdfMetadataStripOptions,
  PdfOrganizePageItem,
  PdfPageImageResult,
  PdfSecurityOptions,
  PdfSecurityTabMode,
  PdfToolMode,
} from '../../types';
import type { StoreGet, StoreSet } from '../types';
import { isTauriEnv } from '../helpers';

const expandDemoPdfName = (raw: string | undefined, fallback: string, fileName: string): string => {
  const stem = fileName.replace(/\.pdf$/i, '');
  const base = (raw?.trim() || fallback)
    .replace(/\{nom\}/gi, stem)
    .replace(/\{name\}/gi, stem);
  return base.toLowerCase().endsWith('.pdf') ? base : `${base}.pdf`;
};

let insertedOrganizeSeq = 0;

export const createInitialOrganizePages = (totalPages: number): PdfOrganizePageItem[] =>
  Array.from({ length: Math.max(0, totalPages) }, (_, idx) => ({
    id: `page-${idx + 1}`,
    page_number: idx + 1,
    rotation_delta: 0,
    deleted: false,
  }));

export const createPdfToolsSlice = (set: StoreSet, get: StoreGet) => ({
  pdfSecurityTabMode: 'password' as PdfSecurityTabMode,
  setPdfSecurityTabMode: (mode: PdfSecurityTabMode) => {
    set({ pdfSecurityTabMode: mode });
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

  pdfMetadataStripOptions: {
    strip_info: true,
    strip_xmp: true,
    strip_thumbnails: true,
    strip_annotations: false,
  } as PdfMetadataStripOptions,
  setPdfMetadataStripOptions: (options: Partial<PdfMetadataStripOptions>) => {
    set((state) => ({
      pdfMetadataStripOptions: { ...state.pdfMetadataStripOptions, ...options },
    }));
  },

  pdfOrganizePages: [] as PdfOrganizePageItem[],
  pdfOutputNames: {} as Partial<Record<PdfToolMode, string>>,
  setPdfOutputName: (mode: PdfToolMode, name: string | undefined) => {
    set((state) => {
      const next = { ...state.pdfOutputNames };
      if (name === undefined) {
        delete next[mode];
      } else {
        next[mode] = name;
      }
      return { pdfOutputNames: next };
    });
  },
  initPdfOrganizePages: (totalPages: number) => {
    set({ pdfOrganizePages: createInitialOrganizePages(totalPages) });
  },
  insertPdfOrganizePages: (sourcePath: string, sourceName: string, pageCount: number) => {
    if (pageCount <= 0) return;
    set((state) => {
      const batch = ++insertedOrganizeSeq;
      const added: PdfOrganizePageItem[] = Array.from({ length: pageCount }, (_, idx) => ({
        id: `ext-${batch}-${idx + 1}`,
        page_number: idx + 1,
        rotation_delta: 0,
        deleted: false,
        source_path: sourcePath,
        source_name: sourceName,
      }));
      return { pdfOrganizePages: [...state.pdfOrganizePages, ...added] };
    });
  },
  resetPdfOrganizePages: () => {
    const { activePdfTotalPages } = get();
    set({ pdfOrganizePages: createInitialOrganizePages(activePdfTotalPages) });
  },
  rotatePdfOrganizePage: (id: string, deltaDeg: number) => {
    set((state) => ({
      pdfOrganizePages: state.pdfOrganizePages.map((p) => {
        if (p.id !== id) return p;
        const next = (((p.rotation_delta + deltaDeg) % 360) + 360) % 360;
        return { ...p, rotation_delta: next };
      }),
    }));
  },
  toggleDeletePdfOrganizePage: (id: string) => {
    set((state) => ({
      pdfOrganizePages: state.pdfOrganizePages.map((p) =>
        p.id === id ? { ...p, deleted: !p.deleted } : p
      ),
    }));
  },
  movePdfOrganizePage: (fromIdx: number, toIdx: number) => {
    set((state) => {
      const list = state.pdfOrganizePages;
      if (
        fromIdx < 0 ||
        toIdx < 0 ||
        fromIdx >= list.length ||
        toIdx >= list.length ||
        fromIdx === toIdx
      ) {
        return {};
      }
      const next = [...list];
      const [moved] = next.splice(fromIdx, 1);
      next.splice(toIdx, 0, moved);
      return { pdfOrganizePages: next };
    });
  },

  executePdfOrganize: async (): Promise<boolean> => {
    const { files, activePreviewIndex, pdfOrganizePages, pdfOutputNames, destinationConfig, t } = get();
    const activeFile = files[activePreviewIndex];
    if (!activeFile || activeFile.fileType !== 'pdf') return false;
    const customOutputName = pdfOutputNames.organize?.trim() || null;

    const kept = pdfOrganizePages.filter((p) => !p.deleted);
    if (kept.length === 0) {
      get().showAppToast(t.pdfOrganizeEmptyError, undefined, 'error');
      return false;
    }

    set({
      batchRunning: true,
      screen: 'results',
      batchSummary: null,
      batchProgress: {
        current_index: 1,
        total_items: kept.length,
        current_file: activeFile.name,
        success: true,
        error_message: null,
        saved_bytes: 0,
      },
    });

    if (__FILEMINT_DEMO__ && !isTauriEnv()) {
      await new Promise((r) => setTimeout(r, 300));
      set({
        batchRunning: false,
        batchSummary: {
          total_items: kept.length,
          success_count: kept.length,
          failure_count: 0,
          total_original_bytes: activeFile.sizeBytes,
          total_final_bytes: activeFile.sizeBytes,
          total_saved_bytes: 0,
          cancelled: false,
          operation: 'pdf_organize',
          items: [
            {
              file_name: expandDemoPdfName(customOutputName ?? undefined, '{nom}_organise.pdf', activeFile.name),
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
      const saved = await invoke<PdfPageImageResult>('organize_pdf_pages', {
        inputPath: activeFile.path,
        operations: kept.map((p) => ({
          page_number: p.page_number,
          rotation_delta: p.rotation_delta,
          ...(p.source_path ? { source_path: p.source_path } : {}),
        })),
        destination: destinationConfig,
        outputName: customOutputName,
      });

      const summary: BatchSummary = {
        total_items: kept.length,
        success_count: kept.length,
        failure_count: 0,
        total_original_bytes: activeFile.sizeBytes,
        total_final_bytes: saved.size_bytes,
        total_saved_bytes: Math.max(0, activeFile.sizeBytes - saved.size_bytes),
        cancelled: false,
        operation: 'pdf_organize',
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
          total_items: kept.length,
          success_count: 0,
          failure_count: 1,
          total_original_bytes: activeFile.sizeBytes,
          total_final_bytes: 0,
          total_saved_bytes: 0,
          cancelled: false,
          operation: 'pdf_organize',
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

  executePdfMetadataStrip: async (): Promise<boolean> => {
    const { files, activePreviewIndex, pdfMetadataStripOptions, pdfOutputNames, destinationConfig } = get();
    const activeFile = files[activePreviewIndex];
    if (!activeFile || activeFile.fileType !== 'pdf') return false;
    const customOutputName = pdfOutputNames.metadata?.trim() || null;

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

    if (__FILEMINT_DEMO__ && !isTauriEnv()) {
      await new Promise((r) => setTimeout(r, 300));
      set({
        batchRunning: false,
        batchSummary: {
          total_items: 1,
          success_count: 1,
          failure_count: 0,
          total_original_bytes: activeFile.sizeBytes,
          total_final_bytes: Math.max(0, activeFile.sizeBytes - 2048),
          total_saved_bytes: Math.min(2048, activeFile.sizeBytes),
          cancelled: false,
          operation: 'pdf_metadata',
          items: [
            {
              file_name: expandDemoPdfName(customOutputName ?? undefined, '{nom}_nettoye.pdf', activeFile.name),
              original_size: activeFile.sizeBytes,
              final_size: Math.max(0, activeFile.sizeBytes - 2048),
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
      const saved = await invoke<PdfPageImageResult>('strip_pdf_metadata', {
        inputPath: activeFile.path,
        options: pdfMetadataStripOptions,
        destination: destinationConfig,
        outputName: customOutputName,
      });

      const summary: BatchSummary = {
        total_items: 1,
        success_count: 1,
        failure_count: 0,
        total_original_bytes: activeFile.sizeBytes,
        total_final_bytes: saved.size_bytes,
        total_saved_bytes: Math.max(0, activeFile.sizeBytes - saved.size_bytes),
        cancelled: false,
        operation: 'pdf_metadata',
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
          operation: 'pdf_metadata',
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

  executePdfSecurity: async (): Promise<boolean> => {
    const { files, activePreviewIndex, pdfSecurityOptions, pdfOutputNames, destinationConfig, t } = get();
    const activeFile = files[activePreviewIndex];
    if (!activeFile || activeFile.fileType !== 'pdf') return false;
    const customOutputName = pdfOutputNames.security?.trim() || null;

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

    if (__FILEMINT_DEMO__ && !isTauriEnv()) {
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
              file_name: expandDemoPdfName(customOutputName ?? undefined, `{nom}${suffix}.pdf`, activeFile.name),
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
            outputName: customOutputName,
          })
        : await invoke<PdfPageImageResult>('unlock_pdf_with_password', {
            inputPath: activeFile.path,
            password: pdfSecurityOptions.password,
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
});
