import { invoke } from '@tauri-apps/api/core';
import type { UpdateInfo } from '../../types';
import type { StoreGet, StoreSet } from '../types';
import { APP_VERSION, isTauriEnv } from '../helpers';

export const createUpdaterSlice = (
  set: StoreSet,
  get: StoreGet
) => ({
    updateInfo: null,
    updateDownloading: false,
    updateDownloaded: false,
    updateInstalling: false,
    updateProgress: 0,
    updateError: null,

    checkUpdates: async () => {
      if (!get().updateCheckEnabled || !isTauriEnv()) return;
      try {
        const info = await invoke<UpdateInfo | null>('check_update', {
          currentVersion: APP_VERSION,
        });
        if (info && info.has_update) {
          const isDownloaded = Boolean(info.is_downloaded);
          set({
            updateInfo: info,
            updateDownloaded: isDownloaded,
          });

          // Téléchargement automatique en arrière-plan si disponible et non encore téléchargé
          if (!isDownloaded && info.download_url && info.asset_name && !get().updateDownloading) {
            get().downloadUpdate();
          }
        }
      } catch {
        // Silently ignore if offline
      }
    },

    downloadUpdate: async () => {
      const info = get().updateInfo;
      if (!info) return;

      // If direct installer is not available for this OS or download URL is missing, open the release page in browser
      if (!info.download_url || !info.asset_name) {
        const targetUrl = info.release_notes_url || 'https://github.com/duboiss/FileMint/releases/latest';
        try {
          const { open } = await import('@tauri-apps/plugin-shell');
          await open(targetUrl);
        } catch {
          window.open(targetUrl, '_blank');
        }
        return;
      }

      set({
        updateDownloading: true,
        updateDownloaded: false,
        updateProgress: 0,
        updateError: null,
      });

      try {
        await invoke('download_update', {
          downloadUrl: info.download_url,
          assetName: info.asset_name,
          version: info.latest_version,
          expectedSha256: info.sha256 ?? null,
        });
        set({
          updateDownloading: false,
          updateDownloaded: true,
          updateProgress: 100,
        });
      } catch (err: unknown) {
        console.error('Update download failed:', err);
        set({
          updateDownloading: false,
          updateDownloaded: false,
          updateError: err instanceof Error ? err.message : String(err),
        });
      }
    },

    installAndRestart: async () => {
      set({ updateInstalling: true, updateError: null });
      try {
        await invoke('install_update');
      } catch (err: unknown) {
        console.error('Install update failed:', err);
        set({
          updateInstalling: false,
          updateError: err instanceof Error ? err.message : String(err),
        });
      }
    },
});
