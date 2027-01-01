import { invoke } from '@tauri-apps/api/core';
import type {
  AppConfig,
  BatchSummary,
  ContextMenuMode,
  ContextMenuStatus,
  CustomProfile,
  ImageConfigTab,
  ThemeMode,
  VideoProfile,
  WatchFolderConfig,
  WatchFolderRule,
  WatchProcessedEvent,
} from '../../types';
import { Language, translations } from '../../i18n/translations';
import type { FileMintState, StoreGet, StoreSet } from '../types';
import {
  applyThemeToDom,
  BUILTIN_LIGHT_NAMES,
  BUILTIN_QUALITY_NAMES,
  getInitialAutoSwitchToFile,
  getInitialContextMenuMode,
  getInitialLanguageData,
  getInitialLifetimeFilesCount,
  getInitialLifetimeSavedBytes,
  getInitialMinimizeToTrayOnClose,
  getInitialTrayAutoStart,
  getInitialTrayEnabled,
  getInitialTrayImageProfile,
  getInitialTrayPdfProfile,
  getInitialTrayShortcut,
  getInitialTrayVideoProfile,
  getInitialUpdateCheckEnabled,
  getInitialWatchFolderConfig,
  isTauriEnv,
  normalizeTrayPdfProfileId,
  saveCustomPdfProfilesToStorage,
  saveCustomProfilesToStorage,
  saveLifetimeStatsToStorage,
  saveWatchFoldersToStorage,
  validateAndSanitizePdfProfiles,
} from '../helpers';
import { persistConfigToDisk, syncWatchFoldersToBackend } from '../runtime';

let watchToastTimer: ReturnType<typeof setTimeout> | null = null;
let appToastTimer: ReturnType<typeof setTimeout> | null = null;

export const createSettingsSlice = (
  set: StoreSet,
  get: StoreGet,
  initial: {
    initialLangData: ReturnType<typeof getInitialLanguageData>;
    initialTab: ImageConfigTab;
    initialPresetId: string;
    initialTheme: ThemeMode;
    initialWatchFolders: WatchFolderRule[];
  }
) => {
  const { initialLangData, initialTab, initialPresetId, initialTheme, initialWatchFolders } = initial;
  return {
    defaultImageTab: initialTab,
    defaultImagePreset: initialPresetId,
    language: initialLangData.language,
    showWelcomeModal: initialLangData.showWelcome,
    t: translations[initialLangData.language],

    lifetimeSavedBytes: getInitialLifetimeSavedBytes(),
    lifetimeFilesCount: getInitialLifetimeFilesCount(),

    recordBatchCompletion: (summary: BatchSummary) => {
      const addSaved = Math.max(0, summary.total_saved_bytes);
      const addFiles = summary.success_count;
      const nextSaved = get().lifetimeSavedBytes + addSaved;
      const nextFiles = get().lifetimeFilesCount + addFiles;
      saveLifetimeStatsToStorage(nextSaved, nextFiles);
      set({ lifetimeSavedBytes: nextSaved, lifetimeFilesCount: nextFiles });
      persistConfigToDisk();
    },

    resetLifetimeStats: () => {
      saveLifetimeStatsToStorage(0, 0);
      set({ lifetimeSavedBytes: 0, lifetimeFilesCount: 0 });
      persistConfigToDisk();
    },

    watchFolders: initialWatchFolders,
    watchFolderConfig: getInitialWatchFolderConfig(initialWatchFolders),
    lastWatchEvent: null,
    watchToastVisible: false,

    setWatchFolders: async (rules: WatchFolderRule[]) => {
      saveWatchFoldersToStorage(rules);
      set({
        watchFolders: rules,
        watchFolderConfig: getInitialWatchFolderConfig(rules),
      });
      persistConfigToDisk();
      await syncWatchFoldersToBackend(rules, get());
    },

    addWatchFolder: async (rule?: Partial<WatchFolderRule>): Promise<string> => {
      const id = `watch_${Date.now()}_${Math.random().toString(36).substring(2, 7)}`;
      const newRule: WatchFolderRule = {
        id,
        name: rule?.name || '',
        enabled: rule?.enabled ?? true,
        watch_path: rule?.watch_path || '',
        output_path: rule?.output_path ?? null,
        delete_source: rule?.delete_source ?? false,
        profile_id: rule?.profile_id ?? null,
      };
      const updated = [...get().watchFolders, newRule];
      await get().setWatchFolders(updated);
      return id;
    },

    updateWatchFolder: async (id: string, update: Partial<WatchFolderRule>) => {
      const updated = get().watchFolders.map((r) => {
        if (r.id !== id) return r;
        return { ...r, ...update };
      });
      await get().setWatchFolders(updated);
    },

    removeWatchFolder: async (id: string) => {
      const updated = get().watchFolders.filter((r) => r.id !== id);
      await get().setWatchFolders(updated);
    },

    toggleWatchFolder: async (id: string, enabled?: boolean) => {
      const updated = get().watchFolders.map((r) => {
        if (r.id !== id) return r;
        const nextEnabled = enabled !== undefined ? enabled : !r.enabled;
        return { ...r, enabled: nextEnabled };
      });
      await get().setWatchFolders(updated);
    },

    setWatchFolderConfig: async (configUpdate: Partial<WatchFolderConfig>) => {
      const currentRules = get().watchFolders;
      if (currentRules.length === 0) {
        await get().addWatchFolder(configUpdate);
      } else {
        await get().updateWatchFolder(currentRules[0].id, configUpdate);
      }
    },

    recordWatchProcessed: (event: WatchProcessedEvent) => {
      const nextSaved = get().lifetimeSavedBytes + Math.max(0, event.saved_bytes);
      const nextFiles = get().lifetimeFilesCount + 1;
      saveLifetimeStatsToStorage(nextSaved, nextFiles);
      set({
        lifetimeSavedBytes: nextSaved,
        lifetimeFilesCount: nextFiles,
        lastWatchEvent: event,
        watchToastVisible: true,
      });

      if (watchToastTimer) {
        clearTimeout(watchToastTimer);
      }
      watchToastTimer = setTimeout(() => {
        set({ watchToastVisible: false });
        watchToastTimer = null;
      }, 5000);
    },

    dismissWatchToast: () => {
      if (watchToastTimer) {
        clearTimeout(watchToastTimer);
        watchToastTimer = null;
      }
      set({ watchToastVisible: false });
    },

    appToast: null,

    showAppToast: (title: string, description?: string, type: 'success' | 'info' | 'warning' | 'error' = 'success') => {
      if (appToastTimer) {
        clearTimeout(appToastTimer);
        appToastTimer = null;
      }
      const id = `toast_${Date.now()}`;
      set({ appToast: { id, title, description, type } });
      appToastTimer = setTimeout(() => {
        set({ appToast: null });
        appToastTimer = null;
      }, 4500);
    },

    dismissAppToast: () => {
      if (appToastTimer) {
        clearTimeout(appToastTimer);
        appToastTimer = null;
      }
      set({ appToast: null });
    },

    settingsOpen: false,
    updateCheckEnabled: getInitialUpdateCheckEnabled(),
    autoSwitchToFile: getInitialAutoSwitchToFile(),
    trayEnabled: getInitialTrayEnabled(),
    trayAutoStart: getInitialTrayAutoStart(),
    minimizeToTrayOnClose: getInitialMinimizeToTrayOnClose(),
    trayShortcut: getInitialTrayShortcut(),
    trayImageProfile: getInitialTrayImageProfile(),
    trayPdfProfile: getInitialTrayPdfProfile(),
    trayVideoProfile: getInitialTrayVideoProfile(),

    contextMenuEnabled: false,
    contextMenuMode: getInitialContextMenuMode(),
    contextMenuLoading: false,
    theme: initialTheme,

    setLanguage: (lang: Language) => {
      try {
        localStorage.setItem('filemint_language', lang);
      } catch (err) {
        console.warn('Erreur sauvegarde langue :', err);
      }
      if (typeof document !== 'undefined') {
        document.documentElement.lang = lang;
      }
      const newT = translations[lang];
      const updatedProfiles = get().customProfiles.map((p) => {
        if (p.id === 'preset_none') return { ...p, name: newT.presetNone };
        if (p.id === 'preset_web' && (p.name === 'Web' || !p.name)) return { ...p, name: newT.presetWeb };
        if (p.id === 'preset_quality' && (BUILTIN_QUALITY_NAMES.includes(p.name) || !p.name)) return { ...p, name: newT.presetQuality };
        if (p.id === 'preset_light' && (BUILTIN_LIGHT_NAMES.includes(p.name) || !p.name)) return { ...p, name: newT.presetLight };
        return p;
      });
      saveCustomProfilesToStorage(updatedProfiles);
      const prevT = get().t;
      let hasCustomWatermark = false;
      try {
        hasCustomWatermark = Boolean(localStorage.getItem('filemint_default_watermark_text')?.trim());
      } catch {}
      const updateDefaultWatermark =
        !hasCustomWatermark && get().defaultWatermarkText === prevT.watermarkDefaultValue;
      const updateActiveWatermark =
        !hasCustomWatermark && get().watermarkOptions.text === prevT.watermarkDefaultValue;
      set((state) => ({
        language: lang,
        t: newT,
        customProfiles: updatedProfiles,
        ...(updateDefaultWatermark ? { defaultWatermarkText: newT.watermarkDefaultValue } : {}),
        ...(updateActiveWatermark
          ? { watermarkOptions: { ...state.watermarkOptions, text: newT.watermarkDefaultValue } }
          : {}),
      }));
      persistConfigToDisk();
      // Only refresh classic context menu labels if classic mode is currently enabled
      if (get().contextMenuEnabled && get().contextMenuMode === 'classic' && isTauriEnv()) {
        get().toggleContextMenu(true, 'classic');
      }
      if (isTauriEnv()) {
        invoke('apply_tray_settings', {
          enabled: get().trayEnabled,
          minimizeOnClose: get().minimizeToTrayOnClose,
          lang,
        }).catch(() => {});
      }
    },

    setWelcomeModalOpen: (open: boolean) => {
      set({ showWelcomeModal: open });
    },

    setScreen: (screen: FileMintState['screen']) =>
      set((state) => ({
        screen: screen === 'home' && state.files.length > 0 ? 'config' : screen,
      })),
    setSettingsOpen: (open: boolean) => set({ settingsOpen: open }),
    setUpdateCheckEnabled: (enabled: boolean) => {
      try {
        localStorage.setItem('filemint_update_check', String(enabled));
      } catch {}
      set({ updateCheckEnabled: enabled });
      persistConfigToDisk();
    },
    setAutoSwitchToFile: (enabled: boolean) => {
      try {
        localStorage.setItem('filemint_auto_switch_to_file', String(enabled));
      } catch {}
      set({ autoSwitchToFile: enabled });
      persistConfigToDisk();
    },
    setTrayEnabled: (enabled: boolean) => {
      try {
        localStorage.setItem('filemint_tray_enabled', String(enabled));
      } catch {}
      set({ trayEnabled: enabled });
      if (isTauriEnv()) {
        invoke('apply_tray_settings', {
          enabled,
          minimizeOnClose: get().minimizeToTrayOnClose,
          lang: get().language,
        }).catch(() => {});
      }
      persistConfigToDisk();
    },
    setTrayAutoStart: (enabled: boolean) => {
      try {
        localStorage.setItem('filemint_tray_auto_start', String(enabled));
      } catch {}
      set({ trayAutoStart: enabled });
      persistConfigToDisk();
    },
    setTrayImageProfile: (profile: string) => {
      try {
        localStorage.setItem('filemint_tray_image_profile', profile);
      } catch {}
      set({ trayImageProfile: profile });
      persistConfigToDisk();
    },
    setTrayPdfProfile: (profile: string) => {
      const normalized = normalizeTrayPdfProfileId(profile);
      try {
        localStorage.setItem('filemint_tray_pdf_profile', normalized);
      } catch {}
      set({ trayPdfProfile: normalized });
      persistConfigToDisk();
    },
    setTrayVideoProfile: (profile: VideoProfile) => {
      try {
        localStorage.setItem('filemint_tray_video_profile', profile);
      } catch {}
      set({ trayVideoProfile: profile });
      persistConfigToDisk();
    },
    setMinimizeToTrayOnClose: (enabled: boolean) => {
      try {
        localStorage.setItem('filemint_minimize_to_tray_on_close', String(enabled));
      } catch {}
      set({ minimizeToTrayOnClose: enabled });
      if (isTauriEnv()) {
        invoke('apply_tray_settings', {
          enabled: get().trayEnabled,
          minimizeOnClose: enabled,
          lang: get().language,
        }).catch(() => {});
      }
      persistConfigToDisk();
    },
    setTrayShortcut: async (shortcut: string): Promise<string | null> => {
      if (isTauriEnv()) {
        try {
          await invoke('set_tray_shortcut', { shortcut });
        } catch (err) {
          return String(err);
        }
      }
      try {
        localStorage.setItem('filemint_tray_shortcut', shortcut);
      } catch {}
      set({ trayShortcut: shortcut });
      persistConfigToDisk();
      return null;
    },
    setTheme: (theme: ThemeMode) => {
      try {
        localStorage.setItem('filemint_theme', theme);
      } catch (err) {
        console.warn('Erreur sauvegarde thème :', err);
      }
      set({ theme });
      applyThemeToDom(theme);
      persistConfigToDisk();
    },

    setDefaultImageTab: (tab: ImageConfigTab) => {
      set({ defaultImageTab: tab });
      try {
        localStorage.setItem('filemint_default_tab', tab);
      } catch {}
      persistConfigToDisk();
    },

    setDefaultImagePreset: (presetId: string) => {
      set({ defaultImagePreset: presetId });
      const profile = get().customProfiles.find((p) => p.id === presetId);
      if (profile) {
        get().applyCustomProfile(presetId);
      }
      try {
        localStorage.setItem('filemint_default_preset', presetId);
      } catch {}
      persistConfigToDisk();

      // Keep watch folders in sync
      const watchFolders = get().watchFolders;
      if (watchFolders.length > 0 && isTauriEnv()) {
        syncWatchFoldersToBackend(watchFolders, get());
      }
    },

    setContextMenuMode: async (mode: ContextMenuMode) => {
      try {
        localStorage.setItem('filemint_context_menu_mode', mode);
      } catch {}
      set({ contextMenuMode: mode });
      persistConfigToDisk();
      if (mode === 'disabled') {
        await get().toggleContextMenu(false, 'disabled');
      } else {
        await get().toggleContextMenu(true, mode);
      }
    },

    toggleContextMenu: async (enable: boolean, mode?: ContextMenuMode) => {
      const targetMode = mode
        ? mode
        : enable
        ? get().contextMenuMode === 'disabled'
          ? 'modern'
          : get().contextMenuMode
        : 'disabled';
      const shouldEnable = enable && targetMode !== 'disabled';
      // Optimistic update so UI reflects click instantly without perceived freeze
      set({
        contextMenuEnabled: shouldEnable,
        contextMenuMode: targetMode,
        contextMenuLoading: true,
      });
      if (!isTauriEnv()) {
        set({ contextMenuLoading: false });
        return;
      }
      try {
        const res = await invoke<ContextMenuStatus>('toggle_windows_context_menu', {
          enable: shouldEnable,
          mode: targetMode,
          lang: get().language,
        });
        set({
          contextMenuEnabled: res.enabled,
          contextMenuMode: (res.mode as ContextMenuMode) || targetMode,
        });

        if (shouldEnable && res.enabled) {
          get().showAppToast(
            get().t.contextMenuReadyTitle,
            get().t.contextMenuReadyDesc,
            'success'
          );

          if (isTauriEnv()) {
            import('@tauri-apps/plugin-notification')
              .then(({ isPermissionGranted, sendNotification }) => {
                isPermissionGranted()
                  .then((granted) => {
                    if (granted) {
                      sendNotification({
                        title: 'FileMint',
                        body: get().t.contextMenuReadyTitle,
                      });
                    }
                  })
                  .catch(() => {});
              })
              .catch(() => {});
          }
        }
      } catch (err) {
        console.error('Erreur menu contextuel :', err);
      } finally {
        set({ contextMenuLoading: false });
      }
    },

    initSettings: async () => {
      if (!isTauriEnv()) return;

      // 1. Load persistent configuration from disk (%APPDATA%/FileMint/config.json)
      try {
        const diskConfig = await invoke<AppConfig>('get_app_config');
        if (diskConfig) {
          const updates: Partial<FileMintState> = {};

          // Language & Welcome modal
          if (
            diskConfig.language === 'fr' ||
            diskConfig.language === 'en' ||
            diskConfig.language === 'es' ||
            diskConfig.language === 'de'
          ) {
            const lang = diskConfig.language as Language;
            updates.language = lang;
            updates.showWelcomeModal = false;
            updates.t = translations[lang];
            try {
              localStorage.setItem('filemint_language', lang);
            } catch {}
          }

          // Theme
          if (
            diskConfig.theme === 'light' ||
            diskConfig.theme === 'dark' ||
            diskConfig.theme === 'system'
          ) {
            const theme = diskConfig.theme as ThemeMode;
            updates.theme = theme;
            applyThemeToDom(theme);
            try {
              localStorage.setItem('filemint_theme', theme);
            } catch {}
          }

          // Context Menu Mode
          if (diskConfig.context_menu_mode) {
            updates.contextMenuMode = diskConfig.context_menu_mode as ContextMenuMode;
            try {
              localStorage.setItem('filemint_context_menu_mode', diskConfig.context_menu_mode);
            } catch {}
          }

          // Destination settings
          const nextDest = { ...get().destinationConfig };
          let destChanged = false;
          if (diskConfig.naming_pattern) {
            nextDest.naming_pattern = diskConfig.naming_pattern;
            destChanged = true;
            try {
              localStorage.setItem('filemint_naming_pattern', diskConfig.naming_pattern);
            } catch {}
          }
          if (diskConfig.subfolder_name) {
            nextDest.subfolder_name = diskConfig.subfolder_name;
            destChanged = true;
            try {
              localStorage.setItem('filemint_subfolder_name', diskConfig.subfolder_name);
            } catch {}
          }
          if (diskConfig.custom_folder) {
            try {
              localStorage.setItem('filemint_custom_folder', diskConfig.custom_folder);
            } catch {}
          }
          if (diskConfig.default_dest_mode) {
            if (diskConfig.default_dest_mode === 'original') {
              nextDest.mode = 'SameAsOriginal';
            } else if (diskConfig.default_dest_mode === 'custom' && diskConfig.custom_folder) {
              nextDest.mode = { Custom: diskConfig.custom_folder };
            } else {
              nextDest.mode = 'FileMintSubfolder';
            }
            destChanged = true;
          }
          if (destChanged) {
            updates.destinationConfig = nextDest;
          }

          // Tabs & Presets
          if (diskConfig.default_tab) {
            updates.defaultImageTab = diskConfig.default_tab as ImageConfigTab;
            try {
              localStorage.setItem('filemint_default_tab', diskConfig.default_tab);
            } catch {}
          }
          if (diskConfig.default_preset) {
            updates.defaultImagePreset = diskConfig.default_preset;
            try {
              localStorage.setItem('filemint_default_preset', diskConfig.default_preset);
            } catch {}
          }

          // Update check toggle
          if (typeof diskConfig.update_check === 'boolean') {
            updates.updateCheckEnabled = diskConfig.update_check;
            try {
              localStorage.setItem('filemint_update_check', String(diskConfig.update_check));
            } catch {}
          }

          // Auto-switch to newly added file toggle
          if (typeof diskConfig.auto_switch_to_file === 'boolean') {
            updates.autoSwitchToFile = diskConfig.auto_switch_to_file;
            try {
              localStorage.setItem('filemint_auto_switch_to_file', String(diskConfig.auto_switch_to_file));
            } catch {}
          }

          // System tray settings
          if (typeof diskConfig.tray_enabled === 'boolean') {
            updates.trayEnabled = diskConfig.tray_enabled;
            try {
              localStorage.setItem('filemint_tray_enabled', String(diskConfig.tray_enabled));
            } catch {}
          }
          if (typeof diskConfig.tray_auto_start === 'boolean') {
            updates.trayAutoStart = diskConfig.tray_auto_start;
            try {
              localStorage.setItem('filemint_tray_auto_start', String(diskConfig.tray_auto_start));
            } catch {}
          }
          if (typeof diskConfig.minimize_to_tray_on_close === 'boolean') {
            updates.minimizeToTrayOnClose = diskConfig.minimize_to_tray_on_close;
            try {
              localStorage.setItem(
                'filemint_minimize_to_tray_on_close',
                String(diskConfig.minimize_to_tray_on_close)
              );
            } catch {}
          }
          if (typeof diskConfig.tray_shortcut === 'string') {
            updates.trayShortcut = diskConfig.tray_shortcut;
            try {
              localStorage.setItem('filemint_tray_shortcut', diskConfig.tray_shortcut);
            } catch {}
          }
          if (typeof diskConfig.tray_image_profile === 'string' && diskConfig.tray_image_profile.trim()) {
            updates.trayImageProfile = diskConfig.tray_image_profile.trim();
            try {
              localStorage.setItem('filemint_tray_image_profile', updates.trayImageProfile);
            } catch {}
          }
          if (typeof diskConfig.tray_pdf_profile === 'string' && diskConfig.tray_pdf_profile.trim()) {
            const normalizedPdf = normalizeTrayPdfProfileId(diskConfig.tray_pdf_profile);
            updates.trayPdfProfile = normalizedPdf;
            try {
              localStorage.setItem('filemint_tray_pdf_profile', normalizedPdf);
            } catch {}
          }
          if (
            diskConfig.tray_video_profile === 'high' ||
            diskConfig.tray_video_profile === 'balanced' ||
            diskConfig.tray_video_profile === 'compact'
          ) {
            updates.trayVideoProfile = diskConfig.tray_video_profile;
            try {
              localStorage.setItem('filemint_tray_video_profile', diskConfig.tray_video_profile);
            } catch {}
          }
          if (isTauriEnv()) {
            invoke('apply_tray_settings', {
              enabled:
                typeof diskConfig.tray_enabled === 'boolean'
                  ? diskConfig.tray_enabled
                  : get().trayEnabled,
              minimizeOnClose:
                typeof diskConfig.minimize_to_tray_on_close === 'boolean'
                  ? diskConfig.minimize_to_tray_on_close
                  : get().minimizeToTrayOnClose,
              lang: diskConfig.language || get().language,
            }).catch(() => {});
          }

          // Lifetime stats (take max between disk and current)
          const diskSaved = diskConfig.lifetime_saved_bytes || 0;
          const diskFiles = diskConfig.lifetime_files_count || 0;
          const currentSaved = get().lifetimeSavedBytes;
          const currentFiles = get().lifetimeFilesCount;
          if (diskSaved > currentSaved || diskFiles > currentFiles) {
            const finalSaved = Math.max(diskSaved, currentSaved);
            const finalFiles = Math.max(diskFiles, currentFiles);
            updates.lifetimeSavedBytes = finalSaved;
            updates.lifetimeFilesCount = finalFiles;
            saveLifetimeStatsToStorage(finalSaved, finalFiles);
          }

          // Custom profiles
          if (Array.isArray(diskConfig.custom_profiles) && diskConfig.custom_profiles.length > 0) {
            const currentProfiles = get().customProfiles;
            const isTrayWindow =
              typeof window !== 'undefined' && window.location.search.includes('window=tray');
            if (
              isTrayWindow ||
              currentProfiles.length <= 1 ||
              diskConfig.custom_profiles.length > currentProfiles.length
            ) {
              const currentT = get().t;
              const localizedDiskProfiles = diskConfig.custom_profiles.map((p: CustomProfile) => {
                if (p.id === 'preset_none') return { ...p, name: currentT.presetNone || 'Aucun' };
                if (p.id === 'preset_web' && (p.name === 'Web' || !p.name)) return { ...p, name: currentT.presetWeb || 'Web' };
                if (p.id === 'preset_quality' && (BUILTIN_QUALITY_NAMES.includes(p.name) || !p.name)) return { ...p, name: currentT.presetQuality || 'Qualité' };
                if (p.id === 'preset_light' && (BUILTIN_LIGHT_NAMES.includes(p.name) || !p.name)) return { ...p, name: currentT.presetLight || 'Léger' };
                return p;
              });
              updates.customProfiles = localizedDiskProfiles;
              saveCustomProfilesToStorage(localizedDiskProfiles);
            }
          }

          if (Array.isArray(diskConfig.custom_pdf_profiles) && diskConfig.custom_pdf_profiles.length > 0) {
            const sanitizedPdf = validateAndSanitizePdfProfiles(diskConfig.custom_pdf_profiles, get().t);
            updates.customPdfProfiles = sanitizedPdf;
            saveCustomPdfProfilesToStorage(sanitizedPdf);
          }

          // Watch folders
          if (Array.isArray(diskConfig.watch_folders) && diskConfig.watch_folders.length > 0) {
            const currentWatch = get().watchFolders;
            if (currentWatch.length === 0 && diskConfig.watch_folders.length > 0) {
              updates.watchFolders = diskConfig.watch_folders;
              updates.watchFolderConfig = getInitialWatchFolderConfig(diskConfig.watch_folders);
              saveWatchFoldersToStorage(diskConfig.watch_folders);
            }
          }

          if (Object.keys(updates).length > 0) {
            set(updates);
          } else if (!diskConfig.language) {
            // First run on clean installation: save current settings to disk
            persistConfigToDisk();
          }
        }
      } catch (err) {
        console.warn('Failed to load app config from disk:', err);
      }

      // 2. Windows Context Menu status check
      try {
        const savedMode = (localStorage.getItem('filemint_context_menu_mode') as ContextMenuMode) || null;
        const res = await invoke<ContextMenuStatus>('get_windows_context_menu_status');

        if (savedMode === 'disabled') {
          // If user explicitly configured disabled, enforce it and clean up any stray registration
          if (res.enabled) {
            invoke('toggle_windows_context_menu', {
              enable: false,
              mode: 'disabled',
              lang: get().language,
            }).catch(() => {});
          }
          set({
            contextMenuEnabled: false,
            contextMenuMode: 'disabled',
          });
        } else {
          set({
            contextMenuEnabled: res.enabled,
            contextMenuMode: (res.mode as ContextMenuMode) || savedMode || get().contextMenuMode,
          });
        }
      } catch {
        // Silently ignore if not running in Windows shell environment
      }

      // 3. Watch folders backend synchronization
      try {
        const watchFolders = get().watchFolders;
        if (watchFolders.some((f) => f.enabled && f.watch_path)) {
          syncWatchFoldersToBackend(watchFolders, get()).catch((err) =>
            console.warn('Erreur synchronisation dossiers surveillés au démarrage :', err)
          );
        }
      } catch (err) {
        console.warn('Erreur initialisation dossiers surveillés :', err);
      }
    },
  };
};
