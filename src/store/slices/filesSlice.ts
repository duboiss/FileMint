import type { DestinationConfig } from '../../types';
import { getFileMetadata } from '../fileMetadata';
import type { FileMintState, StoreGet, StoreSet } from '../types';
import {
  getInitialDestMode,
  getInitialNamingPattern,
  getInitialSubfolderName,
  getPresetOptions,
  isTauriEnv,
} from '../helpers';
import { persistConfigToDisk } from '../runtime';
import { resetPreview } from './previewSlice';

export const createFilesSlice = (set: StoreSet, get: StoreGet) => ({
  screen: 'home' as FileMintState['screen'],
  files: [],
  activePreviewIndex: 0,

  destinationConfig: {
    mode: getInitialDestMode(),
    custom_suffix: null,
    naming_pattern: getInitialNamingPattern(),
    overwrite_existing: false,
    subfolder_name: getInitialSubfolderName(),
  },

  addFiles: async (paths: string[]) => {
    if (!isTauriEnv()) return;

    try {
      const newFiles = await getFileMetadata(paths);

      if (newFiles.length === 0) {
        if (paths.length > 0) {
          get().showAppToast(get().t.unsupportedFilesAlert, undefined, 'info');
        }
        return;
      }

      const currentFiles = get().files;
      const existingPaths = new Set(currentFiles.map((f) => f.path));
      const filteredNew = newFiles.filter((file) => {
        if (existingPaths.has(file.path)) return false;
        existingPaths.add(file.path);
        return true;
      });
      if (filteredNew.length === 0) {
        // If the user re-opened an already-queued file while viewing another screen
        // (e.g. during a background batch), jump back to config on that file instead of dead-ending.
        const firstMatchIdx = currentFiles.findIndex((f) => newFiles.some((nf) => nf.path === f.path));
        if (get().screen !== 'config' && firstMatchIdx >= 0) {
          const changed = firstMatchIdx !== get().activePreviewIndex;
          set({
            screen: 'config', activePreviewIndex: firstMatchIdx,
            ...(changed ? resetPreview() : {}),
          });
          if (changed || !get().preview) await get().refreshPreview();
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
        ...(activeIndexChanged ? resetPreview() : {}),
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
      get().showAppToast(get().t.fileLoadError, String(err), 'error');
    }
  },

  removeFile: (index: number) => {
    const removed = get().files[index];
    if (!removed) return;
    if (removed.fileType !== 'unknown' && get().runningBatchTypes[removed.fileType]) {
      get().showAppToast(get().t.batchAlreadyRunning, undefined, 'info');
      return;
    }
    const files = get().files.filter((_, i) => i !== index);
    const newMergeOrder = get().pdfMergeOrder.filter((p) => p !== removed.path);
    if (files.length === 0) {
      get().clearFiles();
    } else {
      const active = get().activePreviewIndex;
      const newActive = Math.min(active - Number(index < active), files.length - 1);
      set({
        files, pdfMergeOrder: newMergeOrder, activePreviewIndex: newActive,
        ...(active === index ? resetPreview() : {}),
      });
      if (active === index) void get().refreshPreview();
    }
  },

  clearFiles: () => {
    const { files, pdfMergeOrder, runningBatchTypes, activePreviewIndex } = get();
    const kept = files.filter((file) => file.fileType !== 'unknown' && runningBatchTypes[file.fileType]);
    if (!kept.length) {
      set({ files: [], pdfMergeOrder: [], screen: 'home', activePreviewIndex: 0, ...resetPreview() });
      return;
    }

    const keptPaths = new Set(kept.map((file) => file.path));
    const active = kept.indexOf(files[activePreviewIndex]);
    set({
      files: kept,
      pdfMergeOrder: pdfMergeOrder.filter((path) => keptPaths.has(path)),
      screen: 'config',
      activePreviewIndex: active >= 0 ? active : Math.min(activePreviewIndex, kept.length - 1),
      ...(active < 0 ? resetPreview() : {}),
    });
    get().showAppToast(get().t.batchAlreadyRunning, undefined, 'info');
    if (active < 0) void get().refreshPreview();
  },

  setActivePreviewIndex: (index: number) => {
    if (!get().files[index] || index === get().activePreviewIndex) return;
    set({ activePreviewIndex: index, ...resetPreview() });
    void get().refreshPreview();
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

  resetToHome: () => {
    if (get().files.length > 0) {
      set({ screen: 'config', batchSummary: null });
      void get().refreshPreview();
      return;
    }
    const defaultPresetId = get().defaultImagePreset;
    const defaultProfile =
      get().customProfiles.find((p) => p.id === defaultPresetId) || get().customProfiles[0];
    const anyRunning = Object.values(get().runningBatchTypes).some(Boolean);
    set({
      files: [],
      screen: 'home',
      activePreviewIndex: 0,
      pdfMergeOrder: [],
      ...resetPreview(),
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
