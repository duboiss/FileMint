import { invoke } from '@tauri-apps/api/core';
import type {
  BatchSummary,
  PdfCompressionOptions,
  PdfCustomProfile,
  PdfPageImageResult,
  PdfSplitAction,
  PdfToImageOptions,
  PdfToolMode,
} from '../../types';
import {
  formatPageRange,
  loadPdfDocument,
  parsePageRange,
  renderPdfPageToImageBytes,
} from '../../utils/pdfPreviewRenderer';
import type { StoreGet, StoreSet } from '../types';
import {
  getDefaultPdfProfiles,
  isBuiltinPdfProfile,
  isTauriEnv,
  MAX_CUSTOM_PROFILES,
  resolveDestinationDir,
  saveCustomPdfProfilesToStorage,
  saveWatchFoldersToStorage,
} from '../helpers';
import {
  isPdfToImageCancelled,
  persistConfigToDisk,
  schedulePreview,
  setPdfToImageCancelled,
  syncWatchFoldersToBackend,
} from '../runtime';

export const createPdfSlice = (
  set: StoreSet,
  get: StoreGet,
  initialPdfProfiles?: PdfCustomProfile[],
) => ({
    pdfOptions: {
      profile: 'Balanced',
      optimize_structure: true,
      recompress_images: true,
    } as PdfCompressionOptions,
    customPdfProfiles: initialPdfProfiles ?? getDefaultPdfProfiles({
      profileReadable: 'Lisible',
      profileBalanced: 'Équilibré',
      profileCompact: 'Compact',
    } as never),
    activeCustomPdfProfileId: 'pdf_preset_balanced' as string | null,

    pdfToolMode: 'compress' as PdfToolMode,
    pdfMergeOrder: [] as string[],
    pdfMergeOutputName: '{nom}_fusion.pdf',
    pdfSplitAction: 'single_pdf' as PdfSplitAction,
    pdfToImageOptions: {
      format: 'jpg',
      dpi: 150,
      quality: 90,
      lossless: false,
      transparent_bg: false,
    } as PdfToImageOptions,
    activePdfPageSizePt: null,
    selectedPdfPages: [],
    pdfPageRangeInput: '',
    activePdfTotalPages: 1,

    setPdfToolMode: (mode: PdfToolMode) => {
      set({ pdfToolMode: mode });
    },

    setPdfMergeOrder: (order: string[]) => {
      set({ pdfMergeOrder: order });
    },

    reorderPdfMerge: (fromIdx: number, toIdx: number) => {
      const order = [...get().pdfMergeOrder];
      if (fromIdx < 0 || fromIdx >= order.length || toIdx < 0 || toIdx >= order.length) return;
      const [item] = order.splice(fromIdx, 1);
      order.splice(toIdx, 0, item);
      set({ pdfMergeOrder: order });
    },

    setPdfMergeOutputName: (name: string) => {
      set({ pdfMergeOutputName: name });
    },

    setPdfSplitAction: (action: PdfSplitAction) => {
      set({ pdfSplitAction: action });
    },

    setPdfToImageOptions: (options: Partial<PdfToImageOptions>) => {
      set((state) => {
        const next = { ...state.pdfToImageOptions, ...options };
        if (next.format === 'jpg' || next.format === 'jpeg') {
          next.transparent_bg = false;
        }
        return { pdfToImageOptions: next };
      });
    },

    setActivePdfPageSizePt: (size: { width: number; height: number } | null) => {
      set({ activePdfPageSizePt: size });
    },

    setSelectedPdfPages: (pages: number[]) => {
      const sorted = Array.from(new Set(pages)).sort((a, b) => a - b);
      set({
        selectedPdfPages: sorted,
        pdfPageRangeInput: formatPageRange(sorted),
      });
    },

    togglePdfPageSelection: (pageNum: number) => {
      const current = get().selectedPdfPages;
      const next = current.includes(pageNum)
        ? current.filter((p) => p !== pageNum)
        : [...current, pageNum].sort((a, b) => a - b);
      set({
        selectedPdfPages: next,
        pdfPageRangeInput: formatPageRange(next),
      });
    },

    selectAllPdfPages: () => {
      const total = get().activePdfTotalPages;
      const all = Array.from({ length: total }, (_, i) => i + 1);
      set({
        selectedPdfPages: all,
        pdfPageRangeInput: formatPageRange(all),
      });
    },

    deselectAllPdfPages: () => {
      set({
        selectedPdfPages: [],
        pdfPageRangeInput: '',
      });
    },

    invertPdfPageSelection: () => {
      const total = get().activePdfTotalPages;
      const currentSet = new Set(get().selectedPdfPages);
      const inverted: number[] = [];
      for (let p = 1; p <= total; p++) {
        if (!currentSet.has(p)) inverted.push(p);
      }
      set({
        selectedPdfPages: inverted,
        pdfPageRangeInput: formatPageRange(inverted),
      });
    },

    setPdfPageRangeInput: (input: string) => {
      const total = get().activePdfTotalPages;
      const parsed = parsePageRange(input, total);
      set({
        pdfPageRangeInput: input,
        selectedPdfPages: parsed,
      });
    },

    setActivePdfTotalPages: (total: number) => {
      set({ activePdfTotalPages: Math.max(1, total) });
    },

    setPdfOptions: (options: Partial<PdfCompressionOptions>) => {
      set((state) => ({
        pdfOptions: { ...state.pdfOptions, ...options },
        activeCustomPdfProfileId: null,
      }));

      // Debounce preview update to keep slider and profile switches silky smooth
      schedulePreview(() => {
        get().refreshPreview();
      }, 100);
    },

    saveCustomPdfProfile: (name: string) => {
      const trimmed = name.trim().slice(0, 40);
      if (!trimmed) return false;
      const current = get().customPdfProfiles;
      const customOnly = current.filter((p) => !isBuiltinPdfProfile(p.id));
      if (customOnly.length >= MAX_CUSTOM_PROFILES) return false;
      const newProfile: PdfCustomProfile = {
        id: `pdf_profile_${Date.now()}_${Math.random().toString(36).substring(2, 7)}`,
        name: trimmed,
        options: structuredClone(get().pdfOptions),
        createdAt: Date.now(),
      };
      const updated = [...current, newProfile];
      saveCustomPdfProfilesToStorage(updated);
      set({
        customPdfProfiles: updated,
        activeCustomPdfProfileId: newProfile.id,
      });
      persistConfigToDisk();
      return true;
    },

    applyCustomPdfProfile: (id: string) => {
      const profile = get().customPdfProfiles.find((p) => p.id === id);
      if (!profile) return;
      set({
        pdfOptions: structuredClone(profile.options),
        activeCustomPdfProfileId: id,
      });
      schedulePreview(() => {
        get().refreshPreview();
      }, 50);
    },

    deleteCustomPdfProfile: (id: string) => {
      if (isBuiltinPdfProfile(id)) return;
      const updated = get().customPdfProfiles.filter((p) => p.id !== id);
      saveCustomPdfProfilesToStorage(updated);
      set((state) => {
        const nextTrayPdfProfile =
          state.trayPdfProfile === id ? 'pdf_preset_balanced' : state.trayPdfProfile;
        if (state.trayPdfProfile === id) {
          try {
            localStorage.setItem('filemint_tray_pdf_profile', nextTrayPdfProfile);
          } catch {}
        }
        const hadWatchRef = state.watchFolders.some((r) => r.pdf_profile_id === id);
        const nextWatchFolders = hadWatchRef
          ? state.watchFolders.map((r) =>
              r.pdf_profile_id === id ? { ...r, pdf_profile_id: null } : r,
            )
          : state.watchFolders;
        if (hadWatchRef) {
          saveWatchFoldersToStorage(nextWatchFolders);
        }
        return {
          customPdfProfiles: updated,
          activeCustomPdfProfileId:
            state.activeCustomPdfProfileId === id ? null : state.activeCustomPdfProfileId,
          trayPdfProfile: nextTrayPdfProfile,
          watchFolders: nextWatchFolders,
        };
      });
      persistConfigToDisk();
      if (isTauriEnv() && get().watchFolders.length > 0) {
        void syncWatchFoldersToBackend(get().watchFolders, get());
      }
    },

    renameCustomPdfProfile: (id: string, newName: string) => {
      if (isBuiltinPdfProfile(id)) return false;
      const trimmed = newName.trim().slice(0, 40);
      if (!trimmed) return false;
      const updated = get().customPdfProfiles.map((p) =>
        p.id === id ? { ...p, name: trimmed } : p,
      );
      saveCustomPdfProfilesToStorage(updated);
      set({ customPdfProfiles: updated });
      persistConfigToDisk();
      return true;
    },

    updateCustomPdfProfileOptions: (id: string) => {
      if (isBuiltinPdfProfile(id)) return false;
      const current = get().customPdfProfiles;
      if (!current.some((p) => p.id === id)) return false;
      const currentOptions = structuredClone(get().pdfOptions);
      const updated = current.map((p) =>
        p.id === id ? { ...p, options: currentOptions } : p,
      );
      saveCustomPdfProfilesToStorage(updated);
      set({
        customPdfProfiles: updated,
        activeCustomPdfProfileId: id,
      });
      persistConfigToDisk();
      return true;
    },

    restoreDefaultPdfProfiles: () => {
      const defaults = getDefaultPdfProfiles(get().t);
      saveCustomPdfProfilesToStorage(defaults);
      const nextTrayPdfProfile = defaults.some((p) => p.id === get().trayPdfProfile)
        ? get().trayPdfProfile
        : 'pdf_preset_balanced';
      try {
        localStorage.setItem('filemint_tray_pdf_profile', nextTrayPdfProfile);
      } catch {}
      set({
        customPdfProfiles: defaults,
        activeCustomPdfProfileId: 'pdf_preset_balanced',
        pdfOptions: structuredClone(defaults[1].options),
        trayPdfProfile: nextTrayPdfProfile,
      });
      persistConfigToDisk();
      schedulePreview(() => {
        get().refreshPreview();
      }, 50);
    },

    executePdfMerge: async (): Promise<boolean> => {
      const { files, pdfMergeOrder, pdfMergeOutputName, destinationConfig } = get();
      const pdfFiles = files.filter((f) => f.fileType === 'pdf');
      if (pdfFiles.length < 2) return false;

      const orderedPaths =
        pdfMergeOrder.length > 0
          ? pdfMergeOrder.filter((p) => pdfFiles.some((f) => f.path === p))
          : pdfFiles.map((f) => f.path);

      for (const f of pdfFiles) {
        if (!orderedPaths.includes(f.path)) orderedPaths.push(f.path);
      }

      if (orderedPaths.length < 2) return false;

      const firstFile = pdfFiles.find((f) => f.path === orderedPaths[0]) || pdfFiles[0];
      const destDir = resolveDestinationDir(firstFile.path, destinationConfig);

      const baseNameWithoutExt = firstFile.name.replace(/\.[^/.]+$/, '');
      const rawPattern = pdfMergeOutputName.trim() || '{nom}_fusion.pdf';
      let resolvedFileName = rawPattern
        .replace(/\{nom\}/gi, baseNameWithoutExt)
        .replace(/\{name\}/gi, baseNameWithoutExt);

      if (!resolvedFileName.toLowerCase().endsWith('.pdf')) {
        resolvedFileName += '.pdf';
      }

      const sep = firstFile.path.includes('\\') ? '\\' : '/';
      const finalOutputPath = `${destDir}${sep}${resolvedFileName}`;

      set({
        batchRunning: true,
        batchProgress: {
          current_index: 1,
          total_items: 1,
          current_file: resolvedFileName,
          success: true,
          error_message: null,
          saved_bytes: 0,
        },
        batchSummary: null,
        screen: 'results',
      });

      if (__FILEMINT_DEMO__ && !isTauriEnv()) {
        await new Promise((r) => setTimeout(r, 400));
        const totalOrig = pdfFiles.reduce((acc, f) => acc + f.sizeBytes, 0);
        const finalSize = totalOrig;
        const mockSummary: BatchSummary = {
          total_items: 1,
          success_count: 1,
          failure_count: 0,
          total_original_bytes: totalOrig,
          total_final_bytes: finalSize,
          total_saved_bytes: 0,
          cancelled: false,
          items: [
            {
              file_name: resolvedFileName,
              original_size: totalOrig,
              final_size: finalSize,
              success: true,
              error: null,
              output_path: finalOutputPath,
            },
          ],
        };
        get().recordBatchCompletion(mockSummary);
        set({ batchRunning: false, batchSummary: mockSummary });
        return true;
      }

      try {
        const result = await invoke<{
          original_bytes: number;
          compressed_bytes: number;
          saved_percentage: number;
          pages_count: number;
          image_count_optimized: number;
        }>('merge_pdfs', {
          inputPaths: orderedPaths,
          outputPath: finalOutputPath,
        });

        const summary: BatchSummary = {
          total_items: 1,
          success_count: 1,
          failure_count: 0,
          total_original_bytes: result.original_bytes,
          total_final_bytes: result.compressed_bytes,
          total_saved_bytes: Math.max(0, result.original_bytes - result.compressed_bytes),
          cancelled: false,
          items: [
            {
              file_name: resolvedFileName,
              original_size: result.original_bytes,
              final_size: result.compressed_bytes,
              success: true,
              error: null,
              output_path: finalOutputPath,
            },
          ],
        };

        get().recordBatchCompletion(summary);
        set({ batchRunning: false, batchSummary: summary });
        return true;
      } catch (err: any) {
        console.error('Erreur lors de la fusion PDF :', err);
        set({
          batchRunning: false,
          batchSummary: {
            total_items: 1,
            success_count: 0,
            failure_count: 1,
            total_original_bytes: 0,
            total_final_bytes: 0,
            total_saved_bytes: 0,
            cancelled: false,
            items: [
              {
                file_name: resolvedFileName,
                original_size: 0,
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

    executePdfSplit: async (): Promise<boolean> => {
      const {
        files,
        activePreviewIndex,
        pdfSplitAction,
        selectedPdfPages,
        pdfPageRangeInput,
        pdfOutputNames,
        destinationConfig,
        activePdfTotalPages,
      } = get();

      const activeFile = files[activePreviewIndex];
      if (!activeFile || activeFile.fileType !== 'pdf') return false;

      const destDir = resolveDestinationDir(activeFile.path, destinationConfig);
      const baseNameWithoutExt = activeFile.name.replace(/\.[^/.]+$/, '');
      const sep = activeFile.path.includes('\\') ? '\\' : '/';
      const customSplitPattern = pdfOutputNames.split?.trim() || '';

      if (pdfSplitAction === 'single_pdf') {
        const pagesToExtract =
          selectedPdfPages.length > 0
            ? selectedPdfPages
            : parsePageRange(pdfPageRangeInput, activePdfTotalPages);

        if (pagesToExtract.length === 0) return false;

        const rangeStr = formatPageRange(pagesToExtract).replace(/[, ]+/g, '_');
        const resolvedBase = customSplitPattern
          ? customSplitPattern
              .replace(/\{nom\}/gi, baseNameWithoutExt)
              .replace(/\{name\}/gi, baseNameWithoutExt)
          : `${baseNameWithoutExt}_pages_${rangeStr}`;
        const resolvedFileName = resolvedBase.toLowerCase().endsWith('.pdf')
          ? resolvedBase
          : `${resolvedBase}.pdf`;
        const finalOutputPath = `${destDir}${sep}${resolvedFileName}`;

        set({
          batchRunning: true,
          batchProgress: {
            current_index: 1,
            total_items: 1,
            current_file: resolvedFileName,
            success: true,
            error_message: null,
            saved_bytes: 0,
          },
          batchSummary: null,
          screen: 'results',
        });

        if (__FILEMINT_DEMO__ && !isTauriEnv()) {
          await new Promise((r) => setTimeout(r, 600));
          const mockSummary: BatchSummary = {
            total_items: 1,
            success_count: 1,
            failure_count: 0,
            total_original_bytes: activeFile.sizeBytes,
            total_final_bytes: Math.round(
              activeFile.sizeBytes * (pagesToExtract.length / (activePdfTotalPages || 1))
            ),
            total_saved_bytes: 0,
            cancelled: false,
            items: [
              {
                file_name: resolvedFileName,
                original_size: activeFile.sizeBytes,
                final_size: Math.round(
                  activeFile.sizeBytes * (pagesToExtract.length / (activePdfTotalPages || 1))
                ),
                success: true,
                error: null,
                output_path: finalOutputPath,
              },
            ],
          };
          get().recordBatchCompletion(mockSummary);
          set({ batchRunning: false, batchSummary: mockSummary });
          return true;
        }

        try {
          const result = await invoke<{
            original_bytes: number;
            compressed_bytes: number;
            saved_percentage: number;
            pages_count: number;
            image_count_optimized: number;
          }>('extract_pdf_pages', {
            inputPath: activeFile.path,
            pages: pagesToExtract,
            outputPath: finalOutputPath,
          });

          const summary: BatchSummary = {
            total_items: 1,
            success_count: 1,
            failure_count: 0,
            total_original_bytes: result.original_bytes,
            total_final_bytes: result.compressed_bytes,
            total_saved_bytes: Math.max(0, result.original_bytes - result.compressed_bytes),
            cancelled: false,
            items: [
              {
                file_name: resolvedFileName,
                original_size: result.original_bytes,
                final_size: result.compressed_bytes,
                success: true,
                error: null,
                output_path: finalOutputPath,
              },
            ],
          };

          get().recordBatchCompletion(summary);
          set({ batchRunning: false, batchSummary: summary });
          return true;
        } catch (err: any) {
          console.error("Erreur lors de l'extraction PDF :", err);
          return false;
        }
      } else {
        // Split all pages
        set({
          batchRunning: true,
          batchProgress: {
            current_index: 1,
            total_items: activePdfTotalPages || 1,
            current_file: activeFile.name,
            success: true,
            error_message: null,
            saved_bytes: 0,
          },
          batchSummary: null,
          screen: 'results',
        });

        const splitBaseName = customSplitPattern
          ? customSplitPattern
              .replace(/\{nom\}/gi, baseNameWithoutExt)
              .replace(/\{name\}/gi, baseNameWithoutExt)
              .replace(/\.pdf$/i, '')
          : baseNameWithoutExt;

        if (__FILEMINT_DEMO__ && !isTauriEnv()) {
          await new Promise((r) => setTimeout(r, 600));
          const total = activePdfTotalPages || 2;
          const mockItems = Array.from({ length: total }, (_, i) => ({
            file_name: `${splitBaseName}_page_${i + 1}.pdf`,
            original_size: Math.round(activeFile.sizeBytes / total),
            final_size: Math.round(activeFile.sizeBytes / total),
            success: true,
            error: null,
            output_path: `${destDir}${sep}${splitBaseName}_page_${i + 1}.pdf`,
          }));
          const mockSummary: BatchSummary = {
            total_items: total,
            success_count: total,
            failure_count: 0,
            total_original_bytes: activeFile.sizeBytes,
            total_final_bytes: activeFile.sizeBytes,
            total_saved_bytes: 0,
            cancelled: false,
            items: mockItems,
          };
          get().recordBatchCompletion(mockSummary);
          set({ batchRunning: false, batchSummary: mockSummary });
          return true;
        }

        try {
          const generatedPaths = await invoke<string[]>('split_pdf_all', {
            inputPath: activeFile.path,
            outputDir: destDir,
            baseName: splitBaseName,
          });

          const items = generatedPaths.map((p) => {
            const lastSep = Math.max(p.lastIndexOf('/'), p.lastIndexOf('\\'));
            const fName = lastSep >= 0 ? p.substring(lastSep + 1) : p;
            return {
              file_name: fName,
              original_size: Math.round(activeFile.sizeBytes / (generatedPaths.length || 1)),
              final_size: Math.round(activeFile.sizeBytes / (generatedPaths.length || 1)),
              success: true,
              error: null,
              output_path: p,
            };
          });

          const summary: BatchSummary = {
            total_items: generatedPaths.length,
            success_count: generatedPaths.length,
            failure_count: 0,
            total_original_bytes: activeFile.sizeBytes,
            total_final_bytes: activeFile.sizeBytes,
            total_saved_bytes: 0,
            cancelled: false,
            items,
          };

          get().recordBatchCompletion(summary);
          set({ batchRunning: false, batchSummary: summary });
          return true;
        } catch (err: any) {
          console.error('Erreur lors du découpage PDF :', err);
          return false;
        }
      }
    },

    executePdfToImage: async (): Promise<boolean> => {
      const {
        files,
        activePreviewIndex,
        pdfToImageOptions,
        selectedPdfPages,
        pdfPageRangeInput,
        pdfOutputNames,
        activePdfTotalPages,
        destinationConfig,
        t,
      } = get();

      const activeFile = files[activePreviewIndex];
      if (!activeFile || activeFile.fileType !== 'pdf') return false;

      const pagesToExport =
        selectedPdfPages.length > 0
          ? selectedPdfPages
          : parsePageRange(pdfPageRangeInput, activePdfTotalPages);

      if (pagesToExport.length === 0) return false;

      setPdfToImageCancelled(false);
      const destDir = resolveDestinationDir(activeFile.path, destinationConfig);
      const baseNameWithoutExt = activeFile.name.replace(/\.[^/.]+$/, '');
      const customImagePrefix = pdfOutputNames.to_image?.trim() || null;
      const resolvedPrefix = customImagePrefix
        ? customImagePrefix
            .replace(/\{nom\}/gi, baseNameWithoutExt)
            .replace(/\{name\}/gi, baseNameWithoutExt)
            .replace(/\.pdf$/i, '')
        : baseNameWithoutExt;
      const sep = activeFile.path.includes('\\') ? '\\' : '/';
      const ext = pdfToImageOptions.format;
      const total = pagesToExport.length;
      const padWidth = Math.max(2, String(Math.max(activePdfTotalPages, ...pagesToExport)).length);

      set({
        batchRunning: true,
        batchProgress: {
          current_index: 0,
          total_items: total,
          current_file: activeFile.name,
          success: true,
          error_message: null,
          saved_bytes: 0,
        },
        batchSummary: null,
        screen: 'results',
      });

      if (__FILEMINT_DEMO__ && !isTauriEnv()) {
        const mockItems = [];
        for (let i = 0; i < total; i++) {
          if (isPdfToImageCancelled()) break;
          await new Promise((r) => setTimeout(r, 150));
          const pageNum = pagesToExport[i];
          const padded = String(pageNum).padStart(padWidth, '0');
          const fileName = `${resolvedPrefix}_page_${padded}.${ext}`;
          mockItems.push({
            file_name: fileName,
            original_size: 0,
            final_size: 0,
            success: true,
            error: null,
            output_path: `${destDir}${sep}${fileName}`,
          });
          set({
            batchProgress: {
              current_index: i + 1,
              total_items: total,
              current_file: fileName,
              success: true,
              error_message: null,
              saved_bytes: 0,
            },
          });
        }

        const mockSummary: BatchSummary = {
          total_items: total,
          success_count: mockItems.length,
          failure_count: 0,
          total_original_bytes: activeFile.sizeBytes,
          total_final_bytes: 0,
          total_saved_bytes: 0,
          cancelled: isPdfToImageCancelled(),
          operation: 'pdf_to_image',
          items: mockItems,
        };
        get().recordBatchCompletion(mockSummary);
        set({ batchRunning: false, batchSummary: mockSummary });
        return true;
      }

      let pdfDoc: Awaited<ReturnType<typeof loadPdfDocument>> | null = null;
      const items: BatchSummary['items'] = [];
      let totalFinalBytes = 0;
      let successCount = 0;
      let failureCount = 0;

      try {
        const rawBytes = await invoke<number[] | Uint8Array>('load_pdf_bytes', {
          path: activeFile.path,
        });
        const pdfBytes = rawBytes instanceof Uint8Array ? rawBytes : new Uint8Array(rawBytes);
        pdfDoc = await loadPdfDocument(pdfBytes);

        const docTotalPages = pdfDoc.numPages;
        const validPages = pagesToExport.filter((p) => p >= 1 && p <= docTotalPages);
        const effectiveTotal = validPages.length || 1;
        const effectivePad = Math.max(2, String(Math.max(docTotalPages, 10)).length);
        const allowTransparent =
          pdfToImageOptions.transparent_bg && (ext === 'png' || ext === 'webp');

        for (let i = 0; i < validPages.length; i++) {
          if (isPdfToImageCancelled()) break;

          const pageNum = validPages[i];
          const padded = String(pageNum).padStart(effectivePad, '0');
          const expectedName = `${resolvedPrefix}_page_${padded}.${ext}`;

          set({
            batchProgress: {
              current_index: i + 1,
              total_items: effectiveTotal,
              current_file: expectedName,
              success: true,
              error_message: null,
              saved_bytes: 0,
            },
          });

          try {
            const rendered = await renderPdfPageToImageBytes(pdfDoc, pageNum, pdfToImageOptions.dpi, {
              transparentBg: allowTransparent,
              preferLossyWebp: ext === 'webp' && !pdfToImageOptions.lossless,
              quality: pdfToImageOptions.quality,
            });

            if (isPdfToImageCancelled()) break;

            const saved = await invoke<PdfPageImageResult>('save_pdf_page_image', {
              inputPath: activeFile.path,
              pageNum,
              totalPages: docTotalPages,
              imageBytes: Array.from(rendered.bytes),
              format: ext,
              quality: pdfToImageOptions.quality,
              lossless: pdfToImageOptions.lossless,
              transparentBg: allowTransparent,
              destination: destinationConfig,
              outputName: customImagePrefix,
            });

            totalFinalBytes += saved.size_bytes;
            successCount++;
            items.push({
              file_name: saved.file_name,
              original_size: 0,
              final_size: saved.size_bytes,
              success: true,
              error: null,
              output_path: saved.output_path,
            });
          } catch (pageErr) {
            failureCount++;
            items.push({
              file_name: expectedName,
              original_size: 0,
              final_size: 0,
              success: false,
              error: `${t.pdfToImagePageError} ${pageNum} : ${String(pageErr)}`,
              output_path: null,
            });
          }

          // Yield briefly to keep progress UI responsive
          await new Promise((r) => setTimeout(r, 0));
        }

        const summary: BatchSummary = {
          total_items: validPages.length,
          success_count: successCount,
          failure_count: failureCount,
          total_original_bytes: activeFile.sizeBytes,
          total_final_bytes: totalFinalBytes,
          total_saved_bytes: 0,
          cancelled: isPdfToImageCancelled(),
          operation: 'pdf_to_image',
          items,
        };

        get().recordBatchCompletion(summary);
        set({ batchRunning: false, batchSummary: summary });
        return true;
      } catch (err) {
        console.error('Erreur lors de la conversion PDF vers image :', err);
        set({
          batchRunning: false,
          batchSummary: {
            total_items: total,
            success_count: 0,
            failure_count: 1,
            total_original_bytes: activeFile.sizeBytes,
            total_final_bytes: 0,
            total_saved_bytes: 0,
            cancelled: false,
            operation: 'pdf_to_image',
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
});
