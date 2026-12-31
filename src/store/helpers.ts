import {
  FileItem,
  ColorFilter,
  ImageConfigTab,
  ImageTransformOptions,
  CustomProfile,
  DestinationConfig,
  PreviewResult,
  ProgressEventPayload,
  ThemeMode,
  ContextMenuMode,
  WatchFolderConfig,
  WatchFolderRule,
} from '../types';
import { Language, TranslationDictionary, getSystemLanguage } from '../i18n/translations';
import packageJson from '../../package.json';

export const APP_VERSION = packageJson.version;

export const formatFileSize = (bytes: number, language: string = 'fr'): string => {
  const isFr = language === 'fr';
  if (!bytes || bytes <= 0) {
    return isFr ? '0 octet' : '0 B';
  }
  if (bytes < 1024) {
    return isFr ? `${bytes} ${bytes > 1 ? 'octets' : 'octet'}` : `${bytes} B`;
  }
  if (bytes < 1024 * 1024) {
    return `${(bytes / 1024).toFixed(1)} ${isFr ? 'Ko' : 'KB'}`;
  }
  if (bytes < 1024 * 1024 * 1024) {
    return `${(bytes / (1024 * 1024)).toFixed(2)} ${isFr ? 'Mo' : 'MB'}`;
  }
  return `${(bytes / (1024 * 1024 * 1024)).toFixed(2)} ${isFr ? 'Go' : 'GB'}`;
};

export const isTauriEnv = (): boolean => {
  if (typeof window === 'undefined') return false;
  const w = window as unknown as {
    __TAURI_INTERNALS__?: { ipc?: unknown };
    __TAURI_IPC__?: unknown;
  };
  return typeof w.__TAURI_INTERNALS__?.ipc === 'function' || typeof w.__TAURI_IPC__ === 'function';
};

export const getActiveFileProgress = (
  file: Pick<FileItem, 'name' | 'fileType'> | undefined,
  batchRunning: boolean,
  runningBatchTypes: Partial<Record<'image' | 'pdf' | 'video', boolean>>,
  batchProgress: ProgressEventPayload | null,
  fileProgressMap: Record<string, ProgressEventPayload>
): ProgressEventPayload | null => {
  if (!file) return null;
  const hasPerTypeState = Object.keys(runningBatchTypes).length > 0;
  const typeIsRunning =
    file.fileType !== 'unknown' && hasPerTypeState
      ? Boolean(runningBatchTypes[file.fileType])
      : batchRunning;
  if (!typeIsRunning) return null;
  if (fileProgressMap[file.name]) return fileProgressMap[file.name];
  if (batchProgress && batchProgress.current_file === file.name) return batchProgress;
  return null;
};

export const getPresetOptions = (
  preset: 'none' | 'web' | 'quality' | 'light' | string
): ImageTransformOptions => {
  if (preset === 'none' || preset === 'preset_none') {
    return {
      resize_mode: { None: null },
      maintain_aspect_ratio: true,
      do_not_upscale: true,
      format: 'Original',
      quality: 100,
      lossless: true,
      rotation: 0,
      flip_horizontal: false,
      flip_vertical: false,
      grayscale: false,
      color_filter: 'none',
      metadata_policy: 'KeepAll',
      compress: false,
    };
  } else if (preset === 'quality' || preset === 'preset_quality') {
    return {
      resize_mode: { None: null },
      maintain_aspect_ratio: true,
      do_not_upscale: true,
      format: 'Original',
      quality: 92,
      lossless: false,
      rotation: 0,
      flip_horizontal: false,
      flip_vertical: false,
      grayscale: false,
      color_filter: 'none',
      metadata_policy: 'RemoveGps',
      compress: true,
    };
  } else if (preset === 'light' || preset === 'preset_light') {
    return {
      resize_mode: { Percentage: { percent: 75 } },
      maintain_aspect_ratio: true,
      do_not_upscale: true,
      format: 'Webp',
      quality: 60,
      lossless: false,
      rotation: 0,
      flip_horizontal: false,
      flip_vertical: false,
      grayscale: false,
      color_filter: 'none',
      metadata_policy: 'RemoveAll',
      compress: true,
    };
  } else {
    return {
      resize_mode: { MaxBounds: { max_width: 1920, max_height: 1080 } },
      maintain_aspect_ratio: true,
      do_not_upscale: true,
      format: 'Webp',
      quality: 75,
      lossless: false,
      rotation: 0,
      flip_horizontal: false,
      flip_vertical: false,
      grayscale: false,
      color_filter: 'none',
      metadata_policy: 'RemoveAll',
      compress: true,
    };
  }
};

export const getDefaultProfiles = (dict?: TranslationDictionary): CustomProfile[] => [
  {
    id: 'preset_none',
    name: dict?.presetNone || 'Aucun',
    options: getPresetOptions('none'),
    createdAt: 0,
  },
  {
    id: 'preset_web',
    name: dict?.presetWeb || 'Web',
    options: getPresetOptions('web'),
    createdAt: 1,
  },
  {
    id: 'preset_quality',
    name: dict?.presetQuality || 'Qualité',
    options: getPresetOptions('quality'),
    createdAt: 2,
  },
  {
    id: 'preset_light',
    name: dict?.presetLight || 'Léger',
    options: getPresetOptions('light'),
    createdAt: 3,
  },
];

export const BUILTIN_QUALITY_NAMES = ['Quality', 'Qualité', 'Calidad', 'Qualität'];
export const BUILTIN_LIGHT_NAMES = ['Light', 'Léger', 'Ligero', 'Leicht'];

export const getProfileDisplayName = (
  profile: CustomProfile,
  t: TranslationDictionary
): string => {
  if (profile.id === 'preset_none') return t.presetNone;
  if (profile.id === 'preset_web' && (profile.name === 'Web' || !profile.name)) return t.presetWeb;
  if (profile.id === 'preset_quality' && (BUILTIN_QUALITY_NAMES.includes(profile.name) || !profile.name)) return t.presetQuality;
  if (profile.id === 'preset_light' && (BUILTIN_LIGHT_NAMES.includes(profile.name) || !profile.name)) return t.presetLight;
  return profile.name;
};

export const hasActiveImageChanges = (
  options: ImageTransformOptions,
  fileOrFiles?: FileItem | FileItem[]
): boolean => {
  let isResizeActive = false;
  const resizeKey = Object.keys(options.resize_mode)[0];

  if (resizeKey === 'Percentage') {
    isResizeActive = options.resize_mode.Percentage?.percent !== 100;
  } else if (resizeKey === 'Exact') {
    const exact = options.resize_mode.Exact;
    if (fileOrFiles) {
      const files = Array.isArray(fileOrFiles) ? fileOrFiles : [fileOrFiles];
      const imageFiles = files.filter((f) => f.fileType !== 'pdf' && f.width && f.height);
      if (imageFiles.length > 0) {
        // Active if any image's dimensions actually differ from exact target
        isResizeActive = imageFiles.some(
          (f) =>
            (exact?.width && exact.width !== f.width) ||
            (exact?.height && exact.height !== f.height)
        );
      } else {
        isResizeActive = Boolean(exact?.width || exact?.height);
      }
    } else {
      isResizeActive = Boolean(exact?.width || exact?.height);
    }
  } else if (resizeKey === 'MaxBounds') {
    const maxBounds = options.resize_mode.MaxBounds;
    if (fileOrFiles) {
      const files = Array.isArray(fileOrFiles) ? fileOrFiles : [fileOrFiles];
      const imageFiles = files.filter((f) => f.fileType !== 'pdf' && f.width && f.height);
      if (imageFiles.length > 0) {
        // Active if any image actually exceeds the max bounds
        isResizeActive = imageFiles.some((f) => {
          const mw = maxBounds?.max_width || 0;
          const mh = maxBounds?.max_height || 0;
          return (mw > 0 && f.width! > mw) || (mh > 0 && f.height! > mh);
        });
      } else {
        isResizeActive = Boolean(maxBounds?.max_width || maxBounds?.max_height);
      }
    } else {
      isResizeActive = Boolean(maxBounds?.max_width || maxBounds?.max_height);
    }
  }

  const isFormatActive = options.format !== 'Original';
  const isCompressionActive = options.compress !== false;
  const isManipulationsActive =
    (options.rotation || 0) % 360 !== 0 ||
    Boolean(options.flip_horizontal) ||
    Boolean(options.flip_vertical) ||
    Boolean(options.grayscale) ||
    Boolean(options.color_filter && options.color_filter !== 'none');
  const isMetadataActive = options.metadata_policy !== 'KeepAll';
  const isTargetSizeActive = Boolean(
    options.target_size_kb && options.target_size_kb > 0 && options.compress !== false
  );
  const isWatermarkActive = Boolean(options.watermark?.text?.trim());

  return (
    isResizeActive ||
    isFormatActive ||
    isCompressionActive ||
    isManipulationsActive ||
    isMetadataActive ||
    isTargetSizeActive ||
    isWatermarkActive
  );
};

export const formatResizeSummary = (options: ImageTransformOptions): string => {
  if (options.resize_mode.Percentage?.percent) {
    return `${options.resize_mode.Percentage.percent}%`;
  }
  if (options.resize_mode.MaxBounds) {
    return `Max ${options.resize_mode.MaxBounds.max_width}×${options.resize_mode.MaxBounds.max_height}`;
  }
  if (options.resize_mode.Exact) {
    return `${options.resize_mode.Exact.width || 'auto'}×${options.resize_mode.Exact.height || 'auto'}`;
  }
  return '100%';
};

export const createProfilesExportJson = (profiles: CustomProfile[]): string => {
  const payload = {
    version: 1,
    app: 'FileMint',
    exportedAt: new Date().toISOString(),
    profiles,
  };
  return JSON.stringify(payload, null, 2);
};

export const validateAndSanitizeProfiles = (data: unknown): CustomProfile[] | null => {
  let list: unknown[];
  if (Array.isArray(data)) {
    list = data;
  } else if (data && typeof data === 'object' && Array.isArray((data as Record<string, unknown>).profiles)) {
    list = (data as Record<string, unknown>).profiles as unknown[];
  } else {
    return null;
  }

  const validProfiles: CustomProfile[] = [];
  for (let i = 0; i < list.length; i++) {
    const item = list[i] as Record<string, unknown> | null;
    if (!item || typeof item !== 'object') continue;
    const name =
      typeof item.name === 'string' && item.name.trim()
        ? item.name.trim().slice(0, 50)
        : `Profil ${i + 1}`;
    const id =
      typeof item.id === 'string' && item.id.trim()
        ? item.id.trim()
        : `profile_${Date.now()}_${i}`;
    const createdAt = typeof item.createdAt === 'number' ? item.createdAt : Date.now();

    const rawOpt = (item.options || {}) as Record<string, unknown>;
    const sanitizedOptions: ImageTransformOptions = {
      resize_mode:
        rawOpt.resize_mode && typeof rawOpt.resize_mode === 'object'
          ? (rawOpt.resize_mode as ImageTransformOptions['resize_mode'])
          : { None: null },
      maintain_aspect_ratio: rawOpt.maintain_aspect_ratio !== false,
      do_not_upscale: rawOpt.do_not_upscale !== false,
      format: ['Original', 'Jpeg', 'Png', 'Webp', 'Avif'].includes(rawOpt.format as string)
        ? (rawOpt.format as ImageTransformOptions['format'])
        : 'Webp',
      quality:
        typeof rawOpt.quality === 'number' && rawOpt.quality >= 1 && rawOpt.quality <= 100
          ? Math.round(rawOpt.quality)
          : 80,
      lossless: Boolean(rawOpt.lossless),
      rotation:
        typeof rawOpt.rotation === 'number'
          ? ((Math.round(rawOpt.rotation) % 360) + 360) % 360
          : 0,
      flip_horizontal: Boolean(rawOpt.flip_horizontal),
      flip_vertical: Boolean(rawOpt.flip_vertical),
      grayscale: Boolean(rawOpt.grayscale),
      color_filter:
        rawOpt.color_filter && ['none', 'grayscale', 'sepia', 'invert', 'binarize'].includes(rawOpt.color_filter as string)
          ? (rawOpt.color_filter as ColorFilter)
          : rawOpt.grayscale
          ? 'grayscale'
          : 'none',
      metadata_policy: ['KeepAll', 'RemoveGps', 'RemoveAll'].includes(
        rawOpt.metadata_policy as string
      )
        ? (rawOpt.metadata_policy as ImageTransformOptions['metadata_policy'])
        : 'RemoveGps',
      compress: rawOpt.compress !== false,
    };

    const nonNoneCount = validProfiles.filter((p) => p.id !== 'preset_none').length;
    if (id !== 'preset_none' && nonNoneCount >= MAX_CUSTOM_PROFILES) continue;

    validProfiles.push({
      id,
      name,
      options: sanitizedOptions,
      createdAt,
    });
  }

  return validProfiles.length > 0 ? validProfiles : null;
};

export const getInitialTab = (): ImageConfigTab => {
  try {
    return (localStorage.getItem('filemint_default_tab') as ImageConfigTab) || 'presets';
  } catch {
    return 'presets';
  }
};

export const getInitialPresetId = (profiles: CustomProfile[]): string => {
  try {
    const migrated = localStorage.getItem('filemint_default_preset_v2');
    if (!migrated) {
      localStorage.setItem('filemint_default_preset_v2', 'true');
      const saved = localStorage.getItem('filemint_default_preset');
      if (!saved || saved === 'web' || saved === 'preset_web') {
        localStorage.setItem('filemint_default_preset', 'preset_none');
        return 'preset_none';
      }
    }

    const saved = localStorage.getItem('filemint_default_preset');
    if (saved) {
      // Map legacy names if present
      const mapped =
        saved === 'none'
          ? 'preset_none'
          : saved === 'web'
          ? 'preset_web'
          : saved === 'quality'
          ? 'preset_quality'
          : saved === 'light'
          ? 'preset_light'
          : saved;
      if (profiles.some((p) => p.id === mapped)) {
        return mapped;
      }
    }
  } catch {}
  return profiles.find((p) => p.id === 'preset_none')?.id || profiles[0]?.id || 'preset_none';
};

export const getInitialContextMenuMode = (): ContextMenuMode => {
  try {
    const saved = localStorage.getItem('filemint_context_menu_mode') as ContextMenuMode;
    if (saved === 'disabled' || saved === 'classic' || saved === 'modern') {
      return saved;
    }
  } catch {}
  return 'modern';
};

export const getInitialNamingPattern = (): string => {
  try {
    return localStorage.getItem('filemint_naming_pattern') || '{nom}';
  } catch {
    return '{nom}';
  }
};

export const getInitialSubfolderName = (): string => {
  try {
    return localStorage.getItem('filemint_subfolder_name') || 'FileMint';
  } catch {
    return 'FileMint';
  }
};

export const getInitialDestMode = (): DestinationConfig['mode'] => {
  try {
    const stored = localStorage.getItem('filemint_default_dest_mode');
    if (stored === 'SameAsOriginal') return 'SameAsOriginal';
    if (stored === 'Custom') {
      const customPath = localStorage.getItem('filemint_custom_folder');
      if (customPath) return { Custom: customPath };
    }
    return 'FileMintSubfolder';
  } catch {
    return 'FileMintSubfolder';
  }
};

export const getSystemTheme = (): 'dark' | 'light' => {
  if (
    typeof window !== 'undefined' &&
    window.matchMedia &&
    window.matchMedia('(prefers-color-scheme: dark)').matches
  ) {
    return 'dark';
  }
  return 'light';
};

export const applyThemeToDom = (theme: ThemeMode) => {
  if (typeof document === 'undefined') return;
  const isDark = theme === 'system' ? getSystemTheme() === 'dark' : theme === 'dark';
  if (isDark) {
    document.documentElement.classList.add('dark');
  } else {
    document.documentElement.classList.remove('dark');
  }
};

export const getInitialTheme = (): ThemeMode => {
  try {
    const saved = localStorage.getItem('filemint_theme');
    if (saved === 'system' || saved === 'light' || saved === 'dark') {
      return saved as ThemeMode;
    }
  } catch {
    // Fallback if storage access is restricted
  }
  return 'system';
};

export const getInitialUpdateCheckEnabled = (): boolean => {
  try {
    const saved = localStorage.getItem('filemint_update_check');
    if (saved !== null) {
      return saved === 'true';
    }
  } catch {}
  return true;
};

export const getInitialAutoSwitchToFile = (): boolean => {
  try {
    const saved = localStorage.getItem('filemint_auto_switch_to_file');
    if (saved !== null) {
      return saved === 'true';
    }
  } catch {}
  return true;
};

export const createPdfPlaceholderSvg = (title: string, subtitle: string) => {
  const safeTitle = title.replace(/[<>&"]/g, '');
  const safeSubtitle = subtitle.replace(/[<>&"]/g, '');
  const svg = `<svg xmlns="http://www.w3.org/2000/svg" width="600" height="850" viewBox="0 0 600 850">
    <rect width="600" height="850" fill="#ffffff" rx="16"/>
    <rect x="60" y="70" width="480" height="40" rx="8" fill="#f1f5f9"/>
    <rect x="60" y="140" width="360" height="20" rx="6" fill="#e2e8f0"/>
    <rect x="60" y="180" width="480" height="14" rx="4" fill="#f8fafc"/>
    <rect x="60" y="210" width="480" height="14" rx="4" fill="#f8fafc"/>
    <rect x="60" y="240" width="440" height="14" rx="4" fill="#f8fafc"/>
    <rect x="60" y="270" width="480" height="14" rx="4" fill="#f8fafc"/>
    <rect x="60" y="320" width="480" height="240" rx="12" fill="#e2e8f0"/>
    <text x="300" y="440" font-family="system-ui, sans-serif" font-size="20" font-weight="bold" fill="#64748b" text-anchor="middle">${safeTitle}</text>
    <text x="300" y="475" font-family="system-ui, sans-serif" font-size="14" fill="#94a3b8" text-anchor="middle">${safeSubtitle}</text>
    <rect x="60" y="600" width="480" height="14" rx="4" fill="#f8fafc"/>
    <rect x="60" y="630" width="400" height="14" rx="4" fill="#f8fafc"/>
    <rect x="60" y="660" width="450" height="14" rx="4" fill="#f8fafc"/>
  </svg>`;
  return `data:image/svg+xml;utf8,${encodeURIComponent(svg)}`;
};

export const getInitialLanguageData = (): { language: Language; showWelcome: boolean } => {
  try {
    const saved = localStorage.getItem('filemint_language');
    if (saved === 'fr' || saved === 'en' || saved === 'es' || saved === 'de') {
      return { language: saved as Language, showWelcome: false };
    }
  } catch {
    // Fallback if storage access is restricted
  }
  return { language: getSystemLanguage(), showWelcome: true };
};

export const CUSTOM_PROFILES_STORAGE_KEY = 'filemint_custom_presets';
export const MAX_CUSTOM_PROFILES = 20;

export const LIFETIME_SAVED_BYTES_KEY = 'filemint_lifetime_bytes_saved';
export const LIFETIME_FILES_COUNT_KEY = 'filemint_lifetime_files_count';

export const getInitialLifetimeSavedBytes = (): number => {
  try {
    const raw = localStorage.getItem(LIFETIME_SAVED_BYTES_KEY);
    return raw ? Math.max(0, parseInt(raw, 10) || 0) : 0;
  } catch {
    return 0;
  }
};

export const getInitialLifetimeFilesCount = (): number => {
  try {
    const raw = localStorage.getItem(LIFETIME_FILES_COUNT_KEY);
    return raw ? Math.max(0, parseInt(raw, 10) || 0) : 0;
  } catch {
    return 0;
  }
};

export const saveLifetimeStatsToStorage = (bytesSaved: number, filesCount: number) => {
  try {
    localStorage.setItem(LIFETIME_SAVED_BYTES_KEY, String(Math.max(0, bytesSaved)));
    localStorage.setItem(LIFETIME_FILES_COUNT_KEY, String(Math.max(0, filesCount)));
  } catch {}
};

export const WATCH_FOLDERS_STORAGE_KEY = 'filemint_watch_folders';
const LEGACY_WATCH_FOLDER_KEY = 'filemint_watch_folder_config';

export const validateAndSanitizeWatchFolders = (data: unknown): WatchFolderRule[] => {
  if (!Array.isArray(data)) return [];
  const sanitized: WatchFolderRule[] = [];
  for (const item of data) {
    if (!item || typeof item !== 'object') continue;
    const obj = item as Record<string, unknown>;
    if (typeof obj.id !== 'string' || !obj.id.trim()) continue;
    if (typeof obj.watch_path !== 'string') continue;

    sanitized.push({
      id: obj.id.trim(),
      name: typeof obj.name === 'string' ? obj.name.trim() : '',
      enabled: Boolean(obj.enabled),
      watch_path: obj.watch_path.trim(),
      output_path: typeof obj.output_path === 'string' && obj.output_path.trim() ? obj.output_path.trim() : null,
      delete_source: Boolean(obj.delete_source),
      profile_id: typeof obj.profile_id === 'string' && obj.profile_id.trim() ? obj.profile_id.trim() : null,
      image_options: obj.image_options && typeof obj.image_options === 'object' ? (obj.image_options as any) : null,
      pdf_options: obj.pdf_options && typeof obj.pdf_options === 'object' ? (obj.pdf_options as any) : null,
    });
  }
  return sanitized;
};

export const getInitialWatchFolders = (): WatchFolderRule[] => {
  try {
    const raw = localStorage.getItem(WATCH_FOLDERS_STORAGE_KEY);
    if (raw) {
      const parsed = JSON.parse(raw);
      const validated = validateAndSanitizeWatchFolders(parsed);
      if (validated.length > 0) {
        return validated;
      }
    }
    // Check legacy single watch folder configuration
    const legacyRaw = localStorage.getItem(LEGACY_WATCH_FOLDER_KEY);
    if (legacyRaw) {
      const legacy = JSON.parse(legacyRaw);
      if (legacy && (legacy.watch_path || legacy.enabled)) {
        const migrated: WatchFolderRule = {
          id: 'watch_default',
          name: '',
          enabled: Boolean(legacy.enabled),
          watch_path: legacy.watch_path || '',
          output_path: legacy.output_path || null,
          delete_source: Boolean(legacy.delete_source),
          profile_id: legacy.profile_id || null,
          image_options: legacy.image_options || null,
          pdf_options: legacy.pdf_options || null,
        };
        saveWatchFoldersToStorage([migrated]);
        return [migrated];
      }
    }
  } catch {}
  return [];
};

export const saveWatchFoldersToStorage = (folders: WatchFolderRule[]) => {
  try {
    localStorage.setItem(WATCH_FOLDERS_STORAGE_KEY, JSON.stringify(folders));
  } catch {}
};

export const getInitialWatchFolderConfig = (rules: WatchFolderRule[]): WatchFolderConfig => {
  const first = rules[0];
  if (first) {
    return {
      rules,
      enabled: first.enabled,
      watch_path: first.watch_path,
      output_path: first.output_path,
      delete_source: first.delete_source,
      profile_id: first.profile_id,
      image_options: first.image_options,
      pdf_options: first.pdf_options,
    };
  }
  return {
    rules: [],
    enabled: false,
    watch_path: '',
    output_path: null,
    delete_source: false,
  };
};

export const loadCustomProfilesFromStorage = (dict?: TranslationDictionary): CustomProfile[] => {
  try {
    const raw = localStorage.getItem(CUSTOM_PROFILES_STORAGE_KEY);
    if (raw) {
      const parsed = JSON.parse(raw);
      const validated = validateAndSanitizeProfiles(parsed);
      if (validated && validated.length > 0) {
        // Ensure preset_none is available and localized
        const existingNone = validated.find((p: CustomProfile) => p.id === 'preset_none');
        const noneProfile: CustomProfile = {
          id: 'preset_none',
          name: dict?.presetNone || 'Aucun',
          options: existingNone ? existingNone.options : getPresetOptions('none'),
          createdAt: existingNone ? existingNone.createdAt : 0,
        };
        const nonNone = validated
          .filter((p: CustomProfile) => p.id !== 'preset_none')
          .slice(0, MAX_CUSTOM_PROFILES)
          .map((p: CustomProfile) => {
            if (p.id === 'preset_web' && (p.name === 'Web' || !p.name)) {
              return { ...p, name: dict?.presetWeb || 'Web' };
            }
            if (p.id === 'preset_quality' && (BUILTIN_QUALITY_NAMES.includes(p.name) || !p.name)) {
              return { ...p, name: dict?.presetQuality || 'Qualité' };
            }
            if (p.id === 'preset_light' && (BUILTIN_LIGHT_NAMES.includes(p.name) || !p.name)) {
              return { ...p, name: dict?.presetLight || 'Léger' };
            }
            return p;
          });
        const merged = [noneProfile, ...nonNone];
        saveCustomProfilesToStorage(merged);
        return merged;
      }
    }
  } catch (err) {
    console.warn('Error loading custom profiles from storage:', err);
  }
  const defaults = getDefaultProfiles(dict);
  saveCustomProfilesToStorage(defaults);
  return defaults;
};

export const saveCustomProfilesToStorage = (profiles: CustomProfile[]) => {
  try {
    const noneItem = profiles.find((p) => p.id === 'preset_none');
    const nonNone = profiles.filter((p) => p.id !== 'preset_none').slice(0, MAX_CUSTOM_PROFILES);
    const toSave = noneItem ? [noneItem, ...nonNone] : nonNone;
    localStorage.setItem(CUSTOM_PROFILES_STORAGE_KEY, JSON.stringify(toSave));
  } catch (err) {
    console.warn('Error saving custom profiles to storage:', err);
  }
};

export const generateLocalBrowserPreview = (
  activeFile: FileItem,
  imageOptions: ImageTransformOptions
): PreviewResult => {
  const isRotated = (imageOptions.rotation || 0) % 180 !== 0;
  const rawW = activeFile.width || 1920;
  const rawH = activeFile.height || 1080;
  const origW = isRotated ? rawH : rawW;
  const origH = isRotated ? rawW : rawH;

  let targetW = origW;
  let targetH = origH;

  if (imageOptions.resize_mode.Percentage?.percent) {
    const p = imageOptions.resize_mode.Percentage.percent / 100;
    targetW = Math.max(1, Math.round(origW * p));
    targetH = Math.max(1, Math.round(origH * p));
  } else if (imageOptions.resize_mode.MaxBounds) {
    const maxW = Math.min(16384, Math.max(1, imageOptions.resize_mode.MaxBounds.max_width || 1920));
    const maxH = Math.min(16384, Math.max(1, imageOptions.resize_mode.MaxBounds.max_height || 1080));
    const factorW = maxW / origW;
    const factorH = maxH / origH;
    const factor = Math.min(factorW, factorH);
    if (!imageOptions.do_not_upscale || factor < 1.0) {
      targetW = Math.min(16384, Math.max(1, Math.round(origW * factor)));
      targetH = Math.min(16384, Math.max(1, Math.round(origH * factor)));
    }
  } else if (imageOptions.resize_mode.Exact) {
    targetW = Math.min(16384, Math.max(1, imageOptions.resize_mode.Exact.width || origW));
    targetH = Math.min(16384, Math.max(1, imageOptions.resize_mode.Exact.height || origH));
  }

  const isCompressionDisabled = imageOptions.compress === false;

  let estimatedBytes: number;
  let savedPercentage: number;

  if (imageOptions.target_size_kb && imageOptions.target_size_kb > 0 && !isCompressionDisabled) {
    const targetBytes = imageOptions.target_size_kb * 1024;
    estimatedBytes = Math.min(activeFile.sizeBytes, targetBytes);
    savedPercentage = activeFile.sizeBytes > 0
      ? Math.max(0, Math.round(((activeFile.sizeBytes - estimatedBytes) / activeFile.sizeBytes) * 100))
      : 0;
  } else {
    estimatedBytes = activeFile.sizeBytes;
    savedPercentage = 0;
  }
  const isJpegWithAlpha = imageOptions.format === 'Jpeg' && activeFile.format === 'PNG';

  const isLogo = activeFile.name.toLowerCase().includes('logo');
  const bgFill = isJpegWithAlpha ? '#ffffff' : '#0f172a';

  const activeColorFilter =
    imageOptions.color_filter || (imageOptions.grayscale ? 'grayscale' : 'none');

  let filterStyle = '';
  if (activeColorFilter === 'grayscale') {
    filterStyle = 'filter: grayscale(100%);';
  } else if (activeColorFilter === 'sepia') {
    filterStyle = 'filter: sepia(100%);';
  } else if (activeColorFilter === 'invert') {
    filterStyle = 'filter: invert(100%);';
  } else if (activeColorFilter === 'binarize') {
    filterStyle = 'filter: grayscale(100%) contrast(5000%);';
  }

  const transformStyle = `transform-origin: center; ${
    imageOptions.flip_horizontal ? 'scaleX(-1) ' : ''
  }${imageOptions.flip_vertical ? 'scaleY(-1) ' : ''}${
    imageOptions.rotation ? `rotate(${imageOptions.rotation}deg)` : ''
  }`;

  let graphicContent: string;
  if (isLogo) {
    graphicContent = `
      <rect width="100%" height="100%" fill="${bgFill}"/>
      ${
        !isJpegWithAlpha
          ? `
      <pattern id="checkers" width="20" height="20" patternUnits="userSpaceOnUse">
        <rect width="10" height="10" fill="#1e293b"/>
        <rect x="10" width="10" height="10" fill="#0f172a"/>
        <rect y="10" width="10" height="10" fill="#0f172a"/>
        <rect x="10" y="10" width="10" height="10" fill="#1e293b"/>
      </pattern>
      <rect width="100%" height="100%" fill="url(#checkers)" opacity="0.6"/>
      `
          : ''
      }
      <g style="${filterStyle} ${transformStyle}">
        <g transform="translate(144, 40) scale(0.65)">
          <rect x="32" y="32" width="448" height="448" rx="104" fill="#22c55e"/>
          <path d="M168 112 H304 L376 184 V384 C376 397.25 365.25 408 352 408 H168 C154.75 408 144 397.25 144 384 V136 C144 122.75 154.75 112 168 112 Z" fill="#ffffff" opacity="0.95"/>
          <path d="M304 112 V184 H376 Z" fill="#dcfce7"/>
          <path d="M216 268 L248 300 L320 220" stroke="#16a34a" stroke-width="28" stroke-linecap="round" stroke-linejoin="round" fill="none"/>
        </g>
      </g>
    `;
  } else {
    graphicContent = `
      <defs>
        <linearGradient id="skyGrad" x1="0" y1="0" x2="0" y2="1">
          <stop offset="0%" stop-color="#0284c7"/>
          <stop offset="60%" stop-color="#38bdf8"/>
          <stop offset="100%" stop-color="#bae6fd"/>
        </linearGradient>
        <linearGradient id="mntGrad" x1="0" y1="0" x2="0" y2="1">
          <stop offset="0%" stop-color="#334155"/>
          <stop offset="100%" stop-color="#0f172a"/>
        </linearGradient>
      </defs>
      <g style="${filterStyle} ${transformStyle}">
        <rect width="100%" height="100%" fill="url(#skyGrad)"/>
        <circle cx="620" cy="120" r="45" fill="#fef08a" opacity="0.9"/>
        <polygon points="100,500 360,180 620,500" fill="url(#mntGrad)"/>
        <polygon points="360,180 430,270 380,260 360,275 340,260 290,270" fill="#ffffff" opacity="0.95"/>
        <polygon points="400,500 580,250 760,500" fill="#1e293b"/>
        <polygon points="580,250 630,320 595,310 580,325 565,310 530,320" fill="#ffffff" opacity="0.95"/>
        <polygon points="0,500 200,310 400,500" fill="#475569"/>
      </g>
    `;
  }

  const filterBadge =
    activeColorFilter === 'grayscale'
      ? ' • N&B'
      : activeColorFilter === 'sepia'
      ? ' • Sépia'
      : activeColorFilter === 'invert'
      ? ' • Négatif'
      : activeColorFilter === 'binarize'
      ? ' • N&B Pur'
      : '';

  const svg = `<svg xmlns="http://www.w3.org/2000/svg" width="800" height="500" viewBox="0 0 800 500">
    ${graphicContent}
    <rect x="20" y="20" width="300" height="42" rx="12" fill="rgba(15,23,42,0.75)" stroke="rgba(255,255,255,0.1)"/>
    <text x="35" y="47" fill="#ffffff" font-family="sans-serif" font-size="13" font-weight="600">${targetW} × ${targetH} px • ${
    imageOptions.format === 'Original' ? activeFile.format : imageOptions.format
  }${filterBadge}${imageOptions.rotation ? ` • ${imageOptions.rotation}°` : ''}</text>
  </svg>`;

  const origSvgGraphic = isLogo
    ? `<rect width="100%" height="100%" fill="#0f172a"/>
      <pattern id="origCheckers" width="20" height="20" patternUnits="userSpaceOnUse">
        <rect width="10" height="10" fill="#1e293b"/>
        <rect x="10" width="10" height="10" fill="#0f172a"/>
        <rect y="10" width="10" height="10" fill="#0f172a"/>
        <rect x="10" y="10" width="10" height="10" fill="#1e293b"/>
      </pattern>
      <rect width="100%" height="100%" fill="url(#origCheckers)" opacity="0.6"/>
      <g>
        <g transform="translate(144, 40) scale(0.65)">
          <rect x="32" y="32" width="448" height="448" rx="104" fill="#22c55e"/>
          <path d="M168 112 H304 L376 184 V384 C376 397.25 365.25 408 352 408 H168 C154.75 408 144 397.25 144 384 V136 C144 122.75 154.75 112 168 112 Z" fill="#ffffff" opacity="0.95"/>
          <path d="M304 112 V184 H376 Z" fill="#dcfce7"/>
          <path d="M216 268 L248 300 L320 220" stroke="#16a34a" stroke-width="28" stroke-linecap="round" stroke-linejoin="round" fill="none"/>
        </g>
      </g>`
    : `<defs>
        <linearGradient id="origSkyGrad" x1="0" y1="0" x2="0" y2="1">
          <stop offset="0%" stop-color="#0284c7"/>
          <stop offset="60%" stop-color="#38bdf8"/>
          <stop offset="100%" stop-color="#bae6fd"/>
        </linearGradient>
        <linearGradient id="origMntGrad" x1="0" y1="0" x2="0" y2="1">
          <stop offset="0%" stop-color="#334155"/>
          <stop offset="100%" stop-color="#0f172a"/>
        </linearGradient>
      </defs>
      <g>
        <rect width="100%" height="100%" fill="url(#origSkyGrad)"/>
        <circle cx="620" cy="120" r="45" fill="#fef08a" opacity="0.9"/>
        <polygon points="100,500 360,180 620,500" fill="url(#origMntGrad)"/>
        <polygon points="360,180 430,270 380,260 360,275 340,260 290,270" fill="#ffffff" opacity="0.95"/>
        <polygon points="400,500 580,250 760,500" fill="#1e293b"/>
        <polygon points="580,250 630,320 595,310 580,325 565,310 530,320" fill="#ffffff" opacity="0.95"/>
        <polygon points="0,500 200,310 400,500" fill="#475569"/>
      </g>`;

  const origSvg = `<svg xmlns="http://www.w3.org/2000/svg" width="800" height="500" viewBox="0 0 800 500">
    ${origSvgGraphic}
    <rect x="20" y="20" width="220" height="42" rx="12" fill="rgba(15,23,42,0.75)" stroke="rgba(255,255,255,0.1)"/>
    <text x="35" y="47" fill="#ffffff" font-family="sans-serif" font-size="13" font-weight="600">${origW} × ${origH} px • Original</text>
  </svg>`;

  const dataUrl = `data:image/svg+xml;utf8,${encodeURIComponent(svg)}`;
  const originalDataUrl = `data:image/svg+xml;utf8,${encodeURIComponent(origSvg)}`;

  return {
    data_url: dataUrl,
    original_data_url: originalDataUrl,
    original_width: origW,
    original_height: origH,
    new_width: targetW,
    new_height: targetH,
    original_bytes: activeFile.sizeBytes,
    estimated_bytes: estimatedBytes,
    saved_percentage: savedPercentage,
    transparency_loss_warning: isJpegWithAlpha,
  };
};

export const resolveDestinationDir = (
  firstFilePath: string,
  destConfig: DestinationConfig
): string => {
  if (typeof destConfig.mode === 'object' && 'Custom' in destConfig.mode) {
    return destConfig.mode.Custom;
  }
  const lastSlash = Math.max(firstFilePath.lastIndexOf('/'), firstFilePath.lastIndexOf('\\'));
  const parentDir = lastSlash >= 0 ? firstFilePath.substring(0, lastSlash) : '.';
  if (destConfig.mode === 'SameAsOriginal') {
    return parentDir;
  }
  const subfolderName = localStorage.getItem('filemint_subfolder_name') || 'FileMint';
  const sep = firstFilePath.includes('\\') ? '\\' : '/';
  return `${parentDir}${sep}${subfolderName}`;
};
