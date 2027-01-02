import { invoke } from '@tauri-apps/api/core';
import type {
  AppConfig,
  CustomProfile,
  ImageTransformOptions,
  PdfCompressionOptions,
  PdfCustomProfile,
  VideoCompressionOptions,
  VideoProfile,
  WatchFolderRule,
} from '../types';
import type { FileMintState } from './types';
import { isTauriEnv, resolvePdfCompressionOptions } from './helpers';

let stateGetter: (() => FileMintState) | null = null;
export const registerStoreGetter = (getter: () => FileMintState) => {
  stateGetter = getter;
};

let pdfToImageCancelled = false;
export const isPdfToImageCancelled = () => pdfToImageCancelled;
export const setPdfToImageCancelled = (cancelled: boolean) => {
  pdfToImageCancelled = cancelled;
};

let previewDebounceTimer: ReturnType<typeof setTimeout> | null = null;
export const clearPreviewDebounce = () => {
  if (previewDebounceTimer) {
    clearTimeout(previewDebounceTimer);
    previewDebounceTimer = null;
  }
};
export const schedulePreview = (fn: () => void, delayMs: number) => {
  clearPreviewDebounce();
  previewDebounceTimer = setTimeout(() => {
    previewDebounceTimer = null;
    fn();
  }, delayMs);
};

let previewRequestId = 0;
export const nextPreviewRequestId = () => {
  previewRequestId += 1;
  return previewRequestId;
};
export const getPreviewRequestId = () => previewRequestId;

export const syncWatchFoldersToBackend = async (
  rules: WatchFolderRule[],
  store: {
    defaultImagePreset: string;
    customProfiles: CustomProfile[];
    customPdfProfiles: PdfCustomProfile[];
    imageOptions: ImageTransformOptions;
    pdfOptions: PdfCompressionOptions;
    ffmpegPath: string;
  }
) => {
  if (!isTauriEnv()) return;
  const resolved = rules.map((r) => {
    const profileId = r.profile_id || store.defaultImagePreset;
    const profile =
      store.customProfiles.find((p) => p.id === profileId) ||
      store.customProfiles[0];
    const imageOptions =
      r.image_options || (profile ? profile.options : store.imageOptions);

    const pdfProfileId = r.pdf_profile_id || null;
    const pdfOptions =
      pdfProfileId === 'off'
        ? null
        : pdfProfileId
          ? resolvePdfCompressionOptions(pdfProfileId, store.customPdfProfiles)
          : store.pdfOptions;

    const videoProfileId = r.video_profile_id || null;
    const videoOptions: VideoCompressionOptions | null =
      videoProfileId && videoProfileId !== 'off'
        ? r.video_options ?? {
            output_format: 'mp4_h264',
            profile: videoProfileId as VideoProfile,
            max_resolution: 'original',
            strip_audio: false,
            strip_metadata: true,
          }
        : null;

    return {
      ...r,
      image_options: imageOptions,
      pdf_profile_id: pdfProfileId,
      pdf_options: pdfOptions,
      video_profile_id: videoProfileId,
      video_options: videoOptions,
      ffmpeg_path: store.ffmpegPath || null,
    };
  });
  try {
    await invoke('set_watch_folder_rules', { rules: resolved });
  } catch (err) {
    console.error('Erreur synchronisation dossiers surveillés :', err);
  }
};

let saveConfigTimer: ReturnType<typeof setTimeout> | null = null;
export const persistConfigToDisk = () => {
  if (!isTauriEnv()) return;
  if (saveConfigTimer) clearTimeout(saveConfigTimer);
  saveConfigTimer = setTimeout(() => {
    try {
      const state = stateGetter ? stateGetter() : null;
      if (!state) return;
      let defaultDestModeStr = 'subfolder';
      if (typeof state.destinationConfig.mode === 'string') {
        if (state.destinationConfig.mode === 'SameAsOriginal') {
          defaultDestModeStr = 'original';
        } else {
          defaultDestModeStr = 'subfolder';
        }
      } else if (
        state.destinationConfig.mode &&
        typeof state.destinationConfig.mode === 'object' &&
        'Custom' in state.destinationConfig.mode
      ) {
        defaultDestModeStr = 'custom';
      }

      const config: AppConfig = {
        language: state.language,
        theme: state.theme,
        context_menu_mode: state.contextMenuMode,
        naming_pattern: state.destinationConfig.naming_pattern || '{nom}',
        subfolder_name: state.destinationConfig.subfolder_name || 'FileMint',
        default_dest_mode: defaultDestModeStr,
        custom_folder: localStorage.getItem('filemint_custom_folder') || null,
        default_tab: state.defaultImageTab,
        default_preset: state.defaultImagePreset,
        update_check: state.updateCheckEnabled,
        auto_switch_to_file: state.autoSwitchToFile,
        lifetime_saved_bytes: state.lifetimeSavedBytes,
        lifetime_files_count: state.lifetimeFilesCount,
        custom_profiles: state.customProfiles,
        watch_folders: state.watchFolders,
        ffmpeg_path: state.ffmpegPath || null,
        tray_enabled: state.trayEnabled,
        tray_auto_start: state.trayAutoStart,
        minimize_to_tray_on_close: state.minimizeToTrayOnClose,
        tray_shortcut: state.trayShortcut,
        tray_image_profile: state.trayImageProfile,
        tray_pdf_profile: state.trayPdfProfile,
        tray_video_profile: state.trayVideoProfile,
        custom_pdf_profiles: state.customPdfProfiles,
      };
      invoke('save_app_config', { config }).catch((err) => {
        console.warn('Failed to persist config to disk:', err);
      });
    } catch (e) {
      console.warn('Failed to prepare config for disk persistence:', e);
    }
  }, 300);
};
