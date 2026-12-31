import { invoke } from '@tauri-apps/api/core';
import type {
  BatchSummary,
  DestinationConfig,
  FileItem,
  PdfPreviewResponse,
  PreviewResult,
  ProgressEventPayload,
} from '../../types';
import {
  base64ToUint8Array,
  formatPageRange,
  renderPdfPage1,
  type RenderedPdfPage,
} from '../../utils/pdfPreviewRenderer';
import type { FileMintState, StoreGet, StoreSet } from '../types';
import {
  createPdfPlaceholderSvg,
  formatFileSize,
  generateLocalBrowserPreview,
  getInitialDestMode,
  getInitialNamingPattern,
  getInitialSubfolderName,
  getPresetOptions,
  isTauriEnv,
} from '../helpers';
import {
  clearPreviewDebounce,
  getPreviewRequestId,
  nextPreviewRequestId,
  persistConfigToDisk,
  setPdfToImageCancelled,
} from '../runtime';

export const createFilesSlice = (
  set: StoreSet,
  get: StoreGet
) => ({
    screen: 'home' as FileMintState['screen'],
    files: [],
    activePreviewIndex: 0,
    preview: null,
    previewLoading: false,

    destinationConfig: {
      mode: getInitialDestMode(),
      custom_suffix: null,
      naming_pattern: getInitialNamingPattern(),
      overwrite_existing: false,
      subfolder_name: getInitialSubfolderName(),
    },

    batchRunning: false,
    runningBatchTypes: {} as Partial<Record<'image' | 'pdf' | 'video', boolean>>,
    batchProgress: null,
    fileProgressMap: {} as Record<string, ProgressEventPayload>,
    batchSummary: null,

    addFiles: async (paths: string[]) => {
      if (!isTauriEnv()) {
        get().addDemoFiles();
        return;
      }

      try {
        const rawMetadata = await invoke<
          Array<{
            path: string;
            name: string;
            size_bytes: number;
            file_type: 'image' | 'pdf' | 'unknown';
            format: string;
            width?: number;
            height?: number;
            has_gps?: boolean;
            has_exif?: boolean;
          }>
        >('get_files_metadata', { paths });

        const newFiles: FileItem[] = rawMetadata.map((m) => ({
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

        if (newFiles.length === 0) {
          if (paths.length > 0) {
            get().showAppToast(get().t.unsupportedFilesAlert, undefined, 'info');
          }
          return;
        }

        const currentFiles = get().files;
        const existingPaths = new Set(currentFiles.map((f) => f.path));
        const filteredNew = newFiles.filter((f) => !existingPaths.has(f.path));
        if (filteredNew.length === 0) {
          // If the user re-opened an already-queued file while viewing another screen
          // (e.g. during a background batch), jump back to config on that file instead of dead-ending.
          const firstMatchIdx = currentFiles.findIndex((f) => newFiles.some((nf) => nf.path === f.path));
          if (get().screen !== 'config' && firstMatchIdx >= 0) {
            set({ screen: 'config', activePreviewIndex: firstMatchIdx });
            await get().refreshPreview();
            return;
          }
          get().showAppToast(get().t.duplicateFilesAlert, undefined, 'info');
          return;
        }

        const isFirstUpload = currentFiles.length === 0;
        const defaultPresetId = get().defaultImagePreset;
        const defaultProfile =
          get().customProfiles.find((p) => p.id === defaultPresetId) || get().customProfiles[0];

        const updated = [...currentFiles, ...filteredNew];
        const pdfPaths = updated.filter((f) => f.fileType === 'pdf').map((f) => f.path);
        const existingOrder = get().pdfMergeOrder;
        const newOrder = [
          ...existingOrder.filter((p) => pdfPaths.includes(p)),
          ...pdfPaths.filter((p) => !existingOrder.includes(p)),
        ];

        const prevIndex = get().activePreviewIndex;
        const autoSwitch = get().autoSwitchToFile;
        const newActiveIndex = isFirstUpload
          ? 0
          : autoSwitch
          ? updated.length - 1
          : Math.min(prevIndex, updated.length - 1);

        const activeIndexChanged = isFirstUpload || newActiveIndex !== prevIndex;

        set({
          files: updated,
          pdfMergeOrder: newOrder,
          screen: 'config',
          activePreviewIndex: newActiveIndex,
          ...(isFirstUpload && defaultProfile
            ? {
                selectedImagePreset: defaultProfile.id,
                activeCustomProfileId: defaultProfile.id,
                imageOptions: structuredClone(defaultProfile.options),
              }
            : {}),
        });

        if (activeIndexChanged || !get().preview) {
          await get().refreshPreview();
        }
      } catch (err) {
        console.warn('Erreur addFiles :', err);
        if (!isTauriEnv() && get().files.length === 0) {
          get().addDemoFiles();
        } else {
          get().showAppToast(get().t.fileLoadError, String(err), 'error');
        }
      }
    },

    addDemoFiles: () => {
      const defaultPresetId = get().defaultImagePreset;
      const defaultProfile =
        get().customProfiles.find((p) => p.id === defaultPresetId) || get().customProfiles[0];
      const demo: FileItem[] = [
        {
          path: 'C:\\Photos\\Montagne-2026.jpg',
          name: 'Montagne-2026.jpg',
          sizeBytes: 4850000,
          fileType: 'image',
          format: 'JPEG',
          width: 4032,
          height: 3024,
          hasGps: true,
          hasExif: true,
        },
        {
          path: 'C:\\Documents\\Facture-Scanee-2026.pdf',
          name: 'Facture-Scanee-2026.pdf',
          sizeBytes: 8900000,
          fileType: 'pdf',
          format: 'PDF',
        },
        {
          path: 'C:\\Design\\Logo-FileMint.png',
          name: 'Logo-FileMint.png',
          sizeBytes: 920000,
          fileType: 'image',
          format: 'PNG',
          width: 1024,
          height: 1024,
        },
      ];
      set({
        files: demo,
        screen: 'config',
        activePreviewIndex: 0,
        selectedImagePreset: defaultProfile?.id || 'preset_none',
        activeCustomProfileId: defaultProfile?.id || null,
        imageOptions: defaultProfile
          ? structuredClone(defaultProfile.options)
          : getPresetOptions('none'),
      });
      get().refreshPreview();
    },

    removeFile: (index: number) => {
      const removed = get().files[index];
      if (removed && removed.fileType !== 'unknown' && get().runningBatchTypes[removed.fileType]) {
        get().showAppToast(get().t.batchAlreadyRunning, undefined, 'info');
        return;
      }
      const files = get().files.filter((_, i) => i !== index);
      const newMergeOrder = removed ? get().pdfMergeOrder.filter((p) => p !== removed.path) : get().pdfMergeOrder;
      if (files.length === 0) {
        set({ files: [], pdfMergeOrder: [], screen: 'home', preview: null, activePreviewIndex: 0 });
      } else {
        const newActive = Math.min(get().activePreviewIndex, files.length - 1);
        set({ files, pdfMergeOrder: newMergeOrder, activePreviewIndex: newActive });
        get().refreshPreview();
      }
    },

    clearFiles: () => {
      const { files, pdfMergeOrder, runningBatchTypes, activePreviewIndex } = get();
      const kept = files.filter((f) => f.fileType !== 'unknown' && Boolean(runningBatchTypes[f.fileType]));
      if (kept.length === 0) {
        set({ files: [], pdfMergeOrder: [], screen: 'home', preview: null, activePreviewIndex: 0 });
        return;
      }
      const keptPaths = new Set(kept.map((f) => f.path));
      const newMergeOrder = pdfMergeOrder.filter((p) => keptPaths.has(p));
      const newActive = Math.min(activePreviewIndex, kept.length - 1);
      set({ files: kept, pdfMergeOrder: newMergeOrder, screen: 'config', activePreviewIndex: newActive });
      get().showAppToast(get().t.batchAlreadyRunning, undefined, 'info');
      get().refreshPreview();
    },

    setActivePreviewIndex: (index: number) => {
      set({ activePreviewIndex: index });
      get().refreshPreview();
    },

    setDestinationConfig: (config: Partial<DestinationConfig>) => {
      if (config.naming_pattern !== undefined) {
        try {
          localStorage.setItem('filemint_naming_pattern', config.naming_pattern || '{nom}');
        } catch {}
      }
      if (config.subfolder_name !== undefined) {
        try {
          localStorage.setItem('filemint_subfolder_name', config.subfolder_name || 'FileMint');
        } catch {}
      }
      if (config.mode !== undefined) {
        try {
          if (typeof config.mode === 'string') {
            localStorage.setItem('filemint_default_dest_mode', config.mode);
          } else if (config.mode && typeof config.mode === 'object' && 'Custom' in config.mode) {
            localStorage.setItem('filemint_default_dest_mode', 'Custom');
            localStorage.setItem('filemint_custom_folder', config.mode.Custom);
          }
        } catch {}
      }
      set((state) => ({
        destinationConfig: { ...state.destinationConfig, ...config },
      }));
      persistConfigToDisk();
    },

    refreshPreview: async () => {
      clearPreviewDebounce();

      const { files, activePreviewIndex, imageOptions, pdfOptions } = get();
      const activeFile = files[activePreviewIndex];
      if (!activeFile || (activeFile.fileType !== 'image' && activeFile.fileType !== 'pdf')) {
        set({ preview: null, previewLoading: false });
        return;
      }

      const reqId = nextPreviewRequestId();
      set({ previewLoading: true });

      // PDF Page 1 high-performance preview
      if (activeFile.fileType === 'pdf') {
        if (!isTauriEnv()) {
          const isTargetSize = Boolean(pdfOptions.target_size_kb && pdfOptions.target_size_kb > 0);
          const targetBytes = (pdfOptions.target_size_kb || 0) * 1024;
          const estimatedPercent = isTargetSize
            ? (activeFile.sizeBytes > 0 && activeFile.sizeBytes > targetBytes
                ? Math.round(((activeFile.sizeBytes - targetBytes) / activeFile.sizeBytes) * 100)
                : 0)
            : 0;
          const estimatedFinal = isTargetSize
            ? Math.min(activeFile.sizeBytes, targetBytes)
            : activeFile.sizeBytes;

          if (reqId === getPreviewRequestId()) {
            const previewSvg = createPdfPlaceholderSvg(activeFile.name, 'Aperçu Page 1 (Simulé)');
            set({
              preview: {
                data_url: previewSvg,
                original_data_url: previewSvg,
                original_width: 600,
                original_height: 850,
                new_width: 600,
                new_height: 850,
                original_bytes: activeFile.sizeBytes,
                estimated_bytes: estimatedFinal,
                saved_percentage: estimatedPercent,
                transparency_loss_warning: false,
              },
              previewLoading: false,
            });
          }
          return;
        }

        try {
          const res = await invoke<PdfPreviewResponse>('generate_pdf_preview', {
            path: activeFile.path,
            options: pdfOptions,
          });

          const origBytes = base64ToUint8Array(res.original_page_pdf_base64);

          let origPage: RenderedPdfPage;
          try {
            origPage = await renderPdfPage1(origBytes, 650);
          } catch (e) {
            console.warn("Échec renderPdfPage1(origBytes) :", e);
            throw e;
          }

          // In PDF mode, preview displays Page 1 of the document.
          // Re-rendering 1,370 CAD vector streams a second time costs 5+ seconds and 1.5+ GB of WebView memory
          // for zero perceptible visual change on screen.
          // Setting compPage = origPage delivers an ultra-fast, lightweight 1-pass render in ~3s with < 700MB RAM.
          const compPage = origPage;

          if (reqId === getPreviewRequestId()) {
            const currentSelected = get().selectedPdfPages;
            const updatedSelected =
              currentSelected.length === 0
                ? Array.from({ length: res.total_pages }, (_, i) => i + 1)
                : currentSelected.filter((p) => p <= res.total_pages);

            set({
              activePdfTotalPages: res.total_pages,
              selectedPdfPages: updatedSelected,
              pdfPageRangeInput: formatPageRange(updatedSelected),
              preview: {
                original_data_url: origPage.dataUrl,
                data_url: compPage.dataUrl,
                original_bytes: res.original_bytes,
                estimated_bytes: res.estimated_bytes,
                saved_percentage: res.saved_percentage,
                original_width: origPage.width,
                original_height: origPage.height,
                new_width: compPage.width,
                new_height: compPage.height,
                transparency_loss_warning: false,
              },
              previewLoading: false,
            });
          }
        } catch (err) {
          console.error("Erreur lors de la génération de la prévisualisation PDF :", err);
          if (reqId === getPreviewRequestId()) {
            // Attempt direct visual render of Page 1 from raw PDF file bytes via pdfjsLib
            try {
              const raw = await invoke<number[] | Uint8Array>('load_pdf_bytes', { path: activeFile.path });
              const bytes = raw instanceof Uint8Array ? raw : new Uint8Array(raw);
              const directPage = await renderPdfPage1(bytes);
              set({
                preview: {
                  original_data_url: directPage.dataUrl,
                  data_url: directPage.dataUrl,
                  original_bytes: activeFile.sizeBytes,
                  estimated_bytes: activeFile.sizeBytes,
                  saved_percentage: 0,
                  original_width: directPage.width,
                  original_height: directPage.height,
                  new_width: directPage.width,
                  new_height: directPage.height,
                  transparency_loss_warning: false,
                },
                previewLoading: false,
              });
              return;
            } catch (directErr) {
              console.error("Échec du rendu direct PDF :", directErr);
            }

            const fallbackSvg = createPdfPlaceholderSvg(activeFile.name, 'Document PDF');
            set({
              preview: {
                original_data_url: fallbackSvg,
                data_url: fallbackSvg,
                original_bytes: activeFile.sizeBytes,
                estimated_bytes: activeFile.sizeBytes,
                saved_percentage: 0,
                original_width: 600,
                original_height: 850,
                new_width: 600,
                new_height: 850,
                transparency_loss_warning: false,
              },
              previewLoading: false,
            });
          }
        }
        return;
      }

      // Image preview
      if (!isTauriEnv()) {
        const localResult = generateLocalBrowserPreview(activeFile, imageOptions);
        if (reqId === getPreviewRequestId()) {
          set({ preview: localResult, previewLoading: false });
        }
        return;
      }

      try {
        const preview = await invoke<PreviewResult>('generate_image_preview', {
          path: activeFile.path,
          options: imageOptions,
        });
        if (reqId === getPreviewRequestId()) {
          set({ preview, previewLoading: false });
        }
      } catch (err) {
        console.warn("Invoke natif indisponible, utilisation du moteur de prévisualisation local :", err);
        const localResult = generateLocalBrowserPreview(activeFile, imageOptions);
        if (reqId === getPreviewRequestId()) {
          set({ preview: localResult, previewLoading: false });
        }
      }
    },

    startBatch: async () => {
      const {
        files,
        imageOptions,
        pdfOptions,
        videoOptions,
        destinationConfig,
        pdfToolMode,
        activePreviewIndex,
      } = get();
      if (files.length === 0) return;

      const activeFile = files[activePreviewIndex] || files[0];
      const activeType = activeFile?.fileType;
      if (activeType !== 'image' && activeType !== 'pdf' && activeType !== 'video') return;
      const pdfFiles = files.filter((f) => f.fileType === 'pdf');

      if (activeType === 'pdf' && pdfToolMode === 'merge') {
        if (pdfFiles.length >= 2) {
          const ok = await get().executePdfMerge();
          if (ok) return;
        } else {
          return;
        }
      }

      if (activeType === 'pdf' && pdfToolMode === 'split') {
        const targetPdf = activeFile?.fileType === 'pdf' ? activeFile : pdfFiles[0];
        if (targetPdf) {
          const targetIndex = files.findIndex((f) => f.path === targetPdf.path);
          if (targetIndex !== -1 && targetIndex !== activePreviewIndex) {
            set({ activePreviewIndex: targetIndex });
          }
          const ok = await get().executePdfSplit();
          if (ok) return;
        } else {
          return;
        }
      }

      if (activeType === 'pdf' && pdfToolMode === 'to_image') {
        const targetPdf = activeFile?.fileType === 'pdf' ? activeFile : pdfFiles[0];
        if (targetPdf) {
          const targetIndex = files.findIndex((f) => f.path === targetPdf.path);
          if (targetIndex !== -1 && targetIndex !== activePreviewIndex) {
            set({ activePreviewIndex: targetIndex });
          }
          await get().executePdfToImage();
        }
        return;
      }

      // Treat images, PDFs, and videos as independent batches
      if (get().runningBatchTypes[activeType]) return;
      const batchFiles = files.filter((f) => f.fileType === activeType);
      if (batchFiles.length === 0) return;

      const processedPaths = new Set(batchFiles.map((f) => f.path));
      const processedNames = new Set(batchFiles.map((f) => f.name));
      const initialProgress: ProgressEventPayload = {
        current_index: 0,
        total_items: batchFiles.length,
        current_file: batchFiles[0]?.name || '',
        success: true,
        error_message: null,
        saved_bytes: 0,
        file_progress: 0,
      };

      set((state) => {
        const nextTypes = { ...state.runningBatchTypes, [activeType]: true };
        const nextMap = { ...state.fileProgressMap };
        if (initialProgress.current_file) {
          nextMap[initialProgress.current_file] = initialProgress;
        }
        return {
          runningBatchTypes: nextTypes,
          batchRunning: true,
          batchProgress: initialProgress,
          fileProgressMap: nextMap,
          batchSummary: null,
        };
      });

      const finishType = (extra: Partial<FileMintState> = {}) => {
        set((state) => {
          const nextTypes = { ...state.runningBatchTypes };
          delete nextTypes[activeType];
          const anyRunning = Object.values(nextTypes).some(Boolean);
          const nextMap = { ...state.fileProgressMap };
          for (const name of processedNames) {
            delete nextMap[name];
          }
          const nextBatchProgress = anyRunning
            ? state.batchProgress && processedNames.has(state.batchProgress.current_file)
              ? null
              : state.batchProgress
            : null;
          return {
            runningBatchTypes: nextTypes,
            batchRunning: anyRunning,
            fileProgressMap: nextMap,
            batchProgress: nextBatchProgress,
            ...extra,
          };
        });
      };

      if (!isTauriEnv()) {
        for (let i = 0; i < batchFiles.length; i++) {
          await new Promise((r) => setTimeout(r, 200));
          const file = batchFiles[i];
          const prog: ProgressEventPayload = {
            current_index: i + 1,
            total_items: batchFiles.length,
            current_file: file.name,
            success: true,
            error_message: null,
            saved_bytes: 0,
          };
          set((state) => ({
            batchProgress: prog,
            fileProgressMap: { ...state.fileProgressMap, [file.name]: prog },
          }));
        }

        const mockSummary: BatchSummary = {
          total_items: batchFiles.length,
          success_count: batchFiles.length,
          failure_count: 0,
          total_original_bytes: batchFiles.reduce((acc, f) => acc + f.sizeBytes, 0),
          total_final_bytes: batchFiles.reduce((acc, f) => acc + f.sizeBytes, 0),
          total_saved_bytes: 0,
          cancelled: false,
          items: batchFiles.map((f) => ({
            file_name: f.name,
            original_size: f.sizeBytes,
            final_size: f.sizeBytes,
            success: true,
            error: null,
            output_path: `./FileMint/${f.name}`,
          })),
        };
        get().recordBatchCompletion(mockSummary);
        const curr = get();
        if (mockSummary.cancelled) {
          finishType({ batchSummary: null });
          get().showAppToast(curr.t.batchCancelled, undefined, 'info');
          return;
        }
        if (activeType === 'image' && batchFiles.length === 1 && mockSummary.failure_count === 0) {
          const item = mockSummary.items[0];
          const detail = item
            ? `${formatFileSize(item.original_size, curr.language)} → ${formatFileSize(item.final_size, curr.language)}`
            : undefined;
          finishType({ batchSummary: null });
          get().showAppToast(curr.t.batchCompleted, detail, 'success');
          return;
        }
        const stillOnProcessed =
          curr.screen === 'config' &&
          Boolean(curr.files[curr.activePreviewIndex]) &&
          processedPaths.has(curr.files[curr.activePreviewIndex].path);
        finishType({
          batchSummary: mockSummary,
          ...(stillOnProcessed ? { screen: 'results' as const } : {}),
        });
        if (!stillOnProcessed && curr.screen !== 'results') {
          get().showAppToast(curr.t.batchCompleted, undefined, 'success');
        }
        return;
      }

      const items = batchFiles.map((file) => {
        if (file.fileType === 'pdf') {
          return {
            input_path: file.path,
            action: { Pdf: pdfOptions },
          };
        } else if (file.fileType === 'video') {
          return {
            input_path: file.path,
            action: { Video: videoOptions },
          };
        } else {
          return {
            input_path: file.path,
            action: { Image: imageOptions },
          };
        }
      });

      try {
        const summary = await invoke<BatchSummary>('start_batch_processing', {
          request: {
            items,
            destination: destinationConfig,
          },
        });
        get().recordBatchCompletion(summary);
        const curr = get();
        if (summary.cancelled) {
          finishType({ batchSummary: null });
          get().showAppToast(curr.t.batchCancelled, undefined, 'info');
          return;
        }
        if (activeType === 'image' && batchFiles.length === 1 && summary.failure_count === 0) {
          const item = summary.items[0];
          const pct =
            summary.total_original_bytes > 0 && summary.total_saved_bytes > 0
              ? ` (-${Math.round((summary.total_saved_bytes / summary.total_original_bytes) * 100)}%)`
              : '';
          const detail = item
            ? `${formatFileSize(item.original_size, curr.language)} → ${formatFileSize(item.final_size, curr.language)}${pct}`
            : undefined;
          finishType({ batchSummary: null });
          get().showAppToast(curr.t.batchCompleted, detail, 'success');
          return;
        }
        const stillOnProcessed =
          curr.screen === 'config' &&
          Boolean(curr.files[curr.activePreviewIndex]) &&
          processedPaths.has(curr.files[curr.activePreviewIndex].path);
        finishType({
          batchSummary: summary,
          ...(stillOnProcessed ? { screen: 'results' as const } : {}),
        });
        if (!stillOnProcessed && curr.screen !== 'results') {
          get().showAppToast(curr.t.batchCompleted, undefined, 'success');
        }
      } catch (err) {
        console.error('Erreur durant le traitement par lot :', err);
        finishType();
      }
    },

    cancelBatch: async (batchType?: 'image' | 'pdf' | 'video') => {
      if (!batchType || batchType === 'pdf') {
        setPdfToImageCancelled(true);
      }
      const applyCancelState = () => {
        set((state) => {
          if (!batchType) {
            return {
              runningBatchTypes: {},
              batchRunning: false,
              batchProgress: null,
              fileProgressMap: {},
            };
          }
          const next = { ...state.runningBatchTypes };
          delete next[batchType];
          const anyRunning = Object.values(next).some(Boolean);
          const nextMap = { ...state.fileProgressMap };
          const cancelledNames = new Set(
            state.files.filter((f) => f.fileType === batchType).map((f) => f.name)
          );
          for (const name of cancelledNames) {
            delete nextMap[name];
          }
          return {
            runningBatchTypes: next,
            batchRunning: anyRunning,
            fileProgressMap: nextMap,
            batchProgress: anyRunning
              ? state.batchProgress && cancelledNames.has(state.batchProgress.current_file)
                ? null
                : state.batchProgress
              : null,
          };
        });
      };
      if (!isTauriEnv()) {
        applyCancelState();
        return;
      }
      try {
        await invoke('cancel_batch_processing', { batchType: batchType || null });
        applyCancelState();
      } catch (err) {
        console.error("Erreur lors de l'annulation :", err);
      }
    },

    resetToHome: () => {
      if (get().files.length > 0) {
        set({ screen: 'config' as FileMintState['screen'], batchSummary: null });
        get().refreshPreview();
        return;
      }
      const defaultPresetId = get().defaultImagePreset;
      const defaultProfile =
        get().customProfiles.find((p) => p.id === defaultPresetId) || get().customProfiles[0];
      const anyRunning = Object.values(get().runningBatchTypes).some(Boolean);
      set({
        files: [],
        screen: 'home' as FileMintState['screen'],
        preview: null,
        batchSummary: null,
        ...(anyRunning
          ? {}
          : {
              batchProgress: null,
              fileProgressMap: {},
              batchRunning: false,
              runningBatchTypes: {},
            }),
        selectedImagePreset: defaultProfile?.id || 'preset_none',
        activeCustomProfileId: defaultProfile?.id || null,
        imageOptions: defaultProfile
          ? structuredClone(defaultProfile.options)
          : getPresetOptions('none'),
      });
    },
});
