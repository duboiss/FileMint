import { invoke } from '@tauri-apps/api/core';
import type { FfmpegStatus, VideoCompressionOptions } from '../../types';
import type { StoreGet, StoreSet } from '../types';
import { isTauriEnv } from '../helpers';
import { persistConfigToDisk, syncWatchFoldersToBackend } from '../runtime';

const FFMPEG_PATH_STORAGE_KEY = 'filemint_ffmpeg_path';

const getInitialFfmpegPath = (): string => {
  try {
    return localStorage.getItem(FFMPEG_PATH_STORAGE_KEY) || '';
  } catch {
    return '';
  }
};

export const createVideoSlice = (set: StoreSet, get: StoreGet) => ({
  ffmpegPath: getInitialFfmpegPath(),
  ffmpegStatus: null as FfmpegStatus | null,
  ffmpegChecking: false,

  videoOptions: {
    output_format: 'mp4_h264',
    profile: 'balanced',
    max_resolution: 'original',
    strip_audio: false,
    strip_metadata: true,
  } as VideoCompressionOptions,

  quickDropVideoProfile: 'balanced' as VideoCompressionOptions['profile'],

  setVideoOptions: (options: Partial<VideoCompressionOptions>) => {
    set((state) => ({
      videoOptions: { ...state.videoOptions, ...options },
    }));
  },

  setQuickDropVideoProfile: (profile: VideoCompressionOptions['profile']) => {
    set({ quickDropVideoProfile: profile });
  },

  setFfmpegPath: async (path: string) => {
    const trimmed = path.trim();
    try {
      if (trimmed) localStorage.setItem(FFMPEG_PATH_STORAGE_KEY, trimmed);
      else localStorage.removeItem(FFMPEG_PATH_STORAGE_KEY);
    } catch {}
    set({ ffmpegPath: trimmed });
    persistConfigToDisk();
    await get().checkFfmpegAvailability(trimmed || undefined);
    if (get().watchFolders.length > 0 && isTauriEnv()) {
      await syncWatchFoldersToBackend(get().watchFolders, get());
    }
  },

  checkFfmpegAvailability: async (customPath?: string) => {
    if (!isTauriEnv()) {
      set({
        ffmpegStatus: {
          available: false,
          ffmpeg_path: null,
          ffprobe_path: null,
          version: null,
          source: null,
          encoders: [],
        },
        ffmpegChecking: false,
      });
      return;
    }

    set({ ffmpegChecking: true });
    try {
      const target = customPath !== undefined ? customPath : get().ffmpegPath || undefined;
      const status = await invoke<FfmpegStatus>('check_ffmpeg_available', {
        customPath: target || null,
      });
      set({ ffmpegStatus: status, ffmpegChecking: false });
    } catch {
      set({
        ffmpegStatus: {
          available: false,
          ffmpeg_path: null,
          ffprobe_path: null,
          version: null,
          source: null,
          encoders: [],
        },
        ffmpegChecking: false,
      });
    }
  },
});
