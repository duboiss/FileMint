import type {
  ColorFilter,
  CustomProfile,
  ImageTransformOptions,
} from '../../types';
import type { StoreGet, StoreSet } from '../types';
import {
  getDefaultProfiles,
  getPresetOptions,
  isLossyOutputFormat,
  MAX_CUSTOM_PROFILES,
  saveCustomProfilesToStorage,
  validateAndSanitizeProfiles,
} from '../helpers';
import { clearPreviewDebounce, persistConfigToDisk, schedulePreview } from '../runtime';

export const createImageSlice = (
  set: StoreSet,
  get: StoreGet,
  initial: {
    initialProfiles: CustomProfile[];
    initialActiveProfile: CustomProfile | undefined;
  }
) => {
  const { initialProfiles, initialActiveProfile } = initial;
  return {
    selectedImagePreset: initialActiveProfile?.id || 'preset_none',
    imageOptions: initialActiveProfile
      ? structuredClone(initialActiveProfile.options)
      : getPresetOptions('none'),
    customProfiles: initialProfiles,
    activeCustomProfileId: initialActiveProfile?.id || null,

    setImageOptions: (options: Partial<ImageTransformOptions>) => {
      set((state) => {
        const merged = { ...state.imageOptions, ...options };
        const switchedToLossy =
          options.format !== undefined && isLossyOutputFormat(options.format);
        // Lossy output formats (WebP, JPEG, AVIF) always require an explicit quality
        // rather than a paradoxical "no compression" mode that secretly matched source Q.
        if (switchedToLossy && merged.compress === false && options.compress === undefined) {
          merged.compress = true;
          if (merged.quality >= 100) merged.quality = 85;
          merged.lossless = false;
        }
        if ((merged.format === 'Jpeg' || merged.format === 'Avif') && merged.lossless) {
          merged.lossless = false;
        }
        return {
          imageOptions: merged,
          selectedImagePreset: 'custom',
          activeCustomProfileId: null,
        };
      });

      // Short debounce (80ms) for smooth slider responsiveness without flooding IPC
      schedulePreview(() => {
        get().refreshPreview();
      }, 80);
    },

    setRotation: (rotation: number) => {
      const normalized = ((rotation % 360) + 360) % 360;
      get().setImageOptions({ rotation: normalized });
    },

    rotateClockwise: () => {
      const current = get().imageOptions.rotation || 0;
      const next = (current + 90) % 360;
      get().setImageOptions({ rotation: next });
    },

    toggleFlipHorizontal: () => {
      const current = get().imageOptions.flip_horizontal || false;
      get().setImageOptions({ flip_horizontal: !current });
    },

    toggleFlipVertical: () => {
      const current = get().imageOptions.flip_vertical || false;
      get().setImageOptions({ flip_vertical: !current });
    },

    toggleGrayscale: () => {
      const isGray =
        get().imageOptions.color_filter === 'grayscale' || Boolean(get().imageOptions.grayscale);
      get().setImageOptions({
        color_filter: isGray ? 'none' : 'grayscale',
        grayscale: !isGray,
      });
    },

    setColorFilter: (filter: ColorFilter) => {
      get().setImageOptions({
        color_filter: filter,
        grayscale: filter === 'grayscale',
      });
    },

    resetManipulations: () => {
      get().setImageOptions({
        rotation: 0,
        flip_horizontal: false,
        flip_vertical: false,
        grayscale: false,
        color_filter: 'none',
      });
    },

    applyImagePreset: (presetId: string) => {
      get().applyCustomProfile(presetId);
    },

    saveCustomProfile: (name: string) => {
      const trimmed = name.trim();
      if (!trimmed) return false;
      const current = get().customProfiles;
      const nonNoneProfiles = current.filter((p) => p.id !== 'preset_none');
      if (nonNoneProfiles.length >= MAX_CUSTOM_PROFILES) return false;

      const newProfile: CustomProfile = {
        id: `profile_${Date.now()}_${Math.random().toString(36).substring(2, 7)}`,
        name: trimmed,
        options: structuredClone(get().imageOptions),
        createdAt: Date.now(),
      };

      const noneProfile = current.find((p) => p.id === 'preset_none');
      const updatedNonNone = [newProfile, ...nonNoneProfiles].slice(0, MAX_CUSTOM_PROFILES);
      const updated = noneProfile ? [noneProfile, ...updatedNonNone] : updatedNonNone;
      saveCustomProfilesToStorage(updated);
      set({
        customProfiles: updated,
        selectedImagePreset: newProfile.id,
        activeCustomProfileId: newProfile.id,
      });
      persistConfigToDisk();
      return true;
    },

    applyCustomProfile: (id: string) => {
      const profile = get().customProfiles.find((p) => p.id === id);
      if (!profile) return;
      clearPreviewDebounce();
      const opts = structuredClone(profile.options);
      if (isLossyOutputFormat(opts.format) && opts.compress === false) {
        opts.compress = true;
        if (opts.quality >= 100) opts.quality = 85;
        opts.lossless = false;
      }
      if ((opts.format === 'Jpeg' || opts.format === 'Avif') && opts.lossless) {
        opts.lossless = false;
      }
      set({
        imageOptions: opts,
        selectedImagePreset: id,
        activeCustomProfileId: id,
      });
      get().refreshPreview();
    },

    deleteCustomProfile: (id: string) => {
      if (id === 'preset_none') return;
      const updated = get().customProfiles.filter((p) => p.id !== id);
      saveCustomProfilesToStorage(updated);
      set((state) => {
        const nextActiveId =
          state.activeCustomProfileId === id ? (updated[0]?.id || null) : state.activeCustomProfileId;
        const nextDefaultId =
          state.defaultImagePreset === id ? (updated[0]?.id || '') : state.defaultImagePreset;
        const nextTrayImageProfile =
          state.trayImageProfile === id ? 'preset_web' : state.trayImageProfile;
        try {
          localStorage.setItem('filemint_default_preset', nextDefaultId);
          if (state.trayImageProfile === id) {
            localStorage.setItem('filemint_tray_image_profile', nextTrayImageProfile);
          }
        } catch {}
        return {
          customProfiles: updated,
          activeCustomProfileId: nextActiveId,
          defaultImagePreset: nextDefaultId,
          trayImageProfile: nextTrayImageProfile,
        };
      });
      persistConfigToDisk();
    },

    renameCustomProfile: (id: string, newName: string) => {
      if (id === 'preset_none') return false;
      const trimmed = newName.trim();
      if (!trimmed) return false;
      const updated = get().customProfiles.map((p) =>
        p.id === id ? { ...p, name: trimmed } : p
      );
      saveCustomProfilesToStorage(updated);
      set({ customProfiles: updated });
      persistConfigToDisk();
      return true;
    },

    updateCustomProfileOptions: (id: string) => {
      if (id === 'preset_none') return false;
      const current = get().customProfiles;
      const target = current.find((p) => p.id === id);
      if (!target) return false;
      const currentOptions = structuredClone(get().imageOptions);
      const updated = current.map((p) =>
        p.id === id ? { ...p, options: currentOptions } : p
      );
      saveCustomProfilesToStorage(updated);
      set({
        customProfiles: updated,
        activeCustomProfileId: id,
        selectedImagePreset: id,
      });
      persistConfigToDisk();
      return true;
    },

    restoreDefaultProfiles: () => {
      const defaults = getDefaultProfiles(get().t);
      saveCustomProfilesToStorage(defaults);
      const nextTrayImageProfile = defaults.some((p) => p.id === get().trayImageProfile)
        ? get().trayImageProfile
        : 'preset_web';
      set({
        customProfiles: defaults,
        activeCustomProfileId: defaults[0].id,
        selectedImagePreset: defaults[0].id,
        imageOptions: structuredClone(defaults[0].options),
        defaultImagePreset: defaults[0].id,
        trayImageProfile: nextTrayImageProfile,
      });
      try {
        localStorage.setItem('filemint_default_preset', defaults[0].id);
        localStorage.setItem('filemint_tray_image_profile', nextTrayImageProfile);
      } catch {}
      persistConfigToDisk();
      get().refreshPreview();
    },

    importCustomProfiles: (profiles: CustomProfile[]) => {
      if (!profiles || profiles.length === 0) return false;
      const validated = validateAndSanitizeProfiles(profiles);
      if (!validated || validated.length === 0) return false;

      const existingNone = validated.find((p) => p.id === 'preset_none');
      const noneItem: CustomProfile = {
        id: 'preset_none',
        name: get().t.presetNone || 'Aucun',
        options: existingNone ? existingNone.options : getPresetOptions('none'),
        createdAt: existingNone ? existingNone.createdAt : 0,
      };
      const nonNone = validated.filter((p) => p.id !== 'preset_none').slice(0, MAX_CUSTOM_PROFILES);
      const sanitized = [noneItem, ...nonNone];
      saveCustomProfilesToStorage(sanitized);
      const firstProfile = sanitized[0];
      const newDefaultId = firstProfile ? firstProfile.id : '';
      const nextTrayImageProfile = sanitized.some((p) => p.id === get().trayImageProfile)
        ? get().trayImageProfile
        : 'preset_web';
      try {
        localStorage.setItem('filemint_default_preset', newDefaultId);
        localStorage.setItem('filemint_tray_image_profile', nextTrayImageProfile);
      } catch {}
      set({
        customProfiles: sanitized,
        activeCustomProfileId: newDefaultId || null,
        selectedImagePreset: newDefaultId || 'preset_none',
        defaultImagePreset: newDefaultId,
        trayImageProfile: nextTrayImageProfile,
        imageOptions: firstProfile
          ? structuredClone(firstProfile.options)
          : getPresetOptions('none'),
      });
      persistConfigToDisk();
      get().refreshPreview();
      return true;
    },
  };
};
