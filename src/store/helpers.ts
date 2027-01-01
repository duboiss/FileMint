import {
  FileItem,
  ColorFilter,
  ImageConfigTab,
  ImageTransformOptions,
  CustomProfile,
  DestinationConfig,
  PdfCompressionOptions,
  PdfCustomProfile,
  PdfProfile,
  ProgressEventPayload,
  ThemeMode,
  VideoProfile,
  ContextMenuMode,
  WatchFolderConfig,
  WatchFolderRule,
} from '../types';
import { Language, TranslationDictionary, getSystemLanguage } from '../i18n/translations';
import type { BatchType } from './types';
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
  runningBatchTypes: Partial<Record<BatchType, boolean>>,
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

export const isLossyOutputFormat = (format: ImageTransformOptions['format']): boolean =>
  format === 'Webp' || format === 'Jpeg' || format === 'Avif';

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
      lossless: false,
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
  return 'dark';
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

export const getInitialTrayEnabled = (): boolean => {
  try {
    const saved = localStorage.getItem('filemint_tray_enabled');
    if (saved !== null) {
      return saved === 'true';
    }
  } catch {}
  return true;
};

export const getInitialTrayAutoStart = (): boolean => {
  try {
    const saved = localStorage.getItem('filemint_tray_auto_start');
    if (saved !== null) {
      return saved === 'true';
    }
  } catch {}
  return true;
};

export const DEFAULT_TRAY_SHORTCUT = 'CommandOrControl+Alt+M';

export const getInitialTrayShortcut = (): string => {
  try {
    const saved = localStorage.getItem('filemint_tray_shortcut');
    if (saved !== null) {
      return saved;
    }
  } catch {}
  return DEFAULT_TRAY_SHORTCUT;
};

export const getInitialMinimizeToTrayOnClose = (): boolean => {
  try {
    const saved = localStorage.getItem('filemint_minimize_to_tray_on_close');
    if (saved !== null) {
      return saved === 'true';
    }
  } catch {}
  return false;
};

export const getInitialTrayImageProfile = (): string => {
  try {
    const saved = localStorage.getItem('filemint_tray_image_profile')?.trim();
    if (saved) {
      return saved;
    }
  } catch {}
  return 'preset_web';
};

export const normalizeTrayPdfProfileId = (raw: string | null | undefined): string => {
  const trimmed = (raw || '').trim();
  if (trimmed === 'Readable') return 'pdf_preset_readable';
  if (trimmed === 'Balanced') return 'pdf_preset_balanced';
  if (trimmed === 'Compact') return 'pdf_preset_compact';
  return trimmed || 'pdf_preset_balanced';
};

export const getInitialTrayPdfProfile = (): string => {
  try {
    const saved = localStorage.getItem('filemint_tray_pdf_profile');
    if (saved && saved.trim()) {
      return normalizeTrayPdfProfileId(saved);
    }
  } catch {}
  return 'pdf_preset_balanced';
};

export const getInitialTrayVideoProfile = (): VideoProfile => {
  try {
    const saved = localStorage.getItem('filemint_tray_video_profile');
    if (saved === 'high' || saved === 'balanced' || saved === 'compact') {
      return saved;
    }
  } catch {}
  return 'balanced';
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
export const BUILTIN_PDF_PROFILE_IDS = [
  'pdf_preset_readable',
  'pdf_preset_balanced',
  'pdf_preset_compact',
] as const;
const CUSTOM_PDF_PROFILES_KEY = 'filemint_custom_pdf_profiles';

export const isBuiltinPdfProfile = (id: string): boolean =>
  (BUILTIN_PDF_PROFILE_IDS as readonly string[]).includes(id);

export const getDefaultPdfProfiles = (t: TranslationDictionary): PdfCustomProfile[] => [
  {
    id: 'pdf_preset_readable',
    name: t.profileReadable || 'Lisible',
    options: { profile: 'Readable', optimize_structure: true, recompress_images: true, target_size_kb: null },
    createdAt: 0,
  },
  {
    id: 'pdf_preset_balanced',
    name: t.profileBalanced || 'Équilibré',
    options: { profile: 'Balanced', optimize_structure: true, recompress_images: true, target_size_kb: null },
    createdAt: 0,
  },
  {
    id: 'pdf_preset_compact',
    name: t.profileCompact || 'Compact',
    options: { profile: 'Compact', optimize_structure: true, recompress_images: true, target_size_kb: null },
    createdAt: 0,
  },
];

export const getPdfProfileDisplayName = (
  profile: Pick<PdfCustomProfile, 'id' | 'name'>,
  t: TranslationDictionary,
): string => {
  if (profile.id === 'pdf_preset_readable') return t.profileReadable;
  if (profile.id === 'pdf_preset_balanced') return t.profileBalanced;
  if (profile.id === 'pdf_preset_compact') return t.profileCompact;
  return profile.name;
};

export const sanitizePdfCompressionOptions = (raw: unknown): PdfCompressionOptions => {
  const obj = raw && typeof raw === 'object' ? (raw as Record<string, unknown>) : {};
  const profile: PdfProfile =
    obj.profile === 'Readable' || obj.profile === 'Balanced' || obj.profile === 'Compact'
      ? obj.profile
      : 'Balanced';
  const target =
    typeof obj.target_size_kb === 'number' && Number.isFinite(obj.target_size_kb) && obj.target_size_kb > 0
      ? Math.round(obj.target_size_kb)
      : null;
  return {
    profile,
    optimize_structure: typeof obj.optimize_structure === 'boolean' ? obj.optimize_structure : true,
    recompress_images: typeof obj.recompress_images === 'boolean' ? obj.recompress_images : true,
    target_size_kb: target,
  };
};

export const validateAndSanitizePdfProfiles = (
  raw: unknown,
  t: TranslationDictionary,
): PdfCustomProfile[] => {
  const defaults = getDefaultPdfProfiles(t);
  if (!Array.isArray(raw)) return defaults;
  const custom: PdfCustomProfile[] = [];
  const seen = new Set<string>(BUILTIN_PDF_PROFILE_IDS);
  for (const item of raw) {
    if (custom.length >= MAX_CUSTOM_PROFILES) break;
    if (!item || typeof item !== 'object') continue;
    const rec = item as Record<string, unknown>;
    const id = typeof rec.id === 'string' ? rec.id.trim() : '';
    const name = typeof rec.name === 'string' ? rec.name.trim().slice(0, 40) : '';
    if (!id || !name || seen.has(id)) continue;
    seen.add(id);
    custom.push({
      id,
      name,
      options: sanitizePdfCompressionOptions(rec.options),
      createdAt: typeof rec.createdAt === 'number' ? rec.createdAt : Date.now(),
    });
  }
  return [...defaults, ...custom];
};

export const loadCustomPdfProfilesFromStorage = (t: TranslationDictionary): PdfCustomProfile[] => {
  try {
    const raw = localStorage.getItem(CUSTOM_PDF_PROFILES_KEY);
    if (raw) {
      return validateAndSanitizePdfProfiles(JSON.parse(raw), t);
    }
  } catch {}
  return getDefaultPdfProfiles(t);
};

export const saveCustomPdfProfilesToStorage = (profiles: PdfCustomProfile[]): void => {
  try {
    localStorage.setItem(CUSTOM_PDF_PROFILES_KEY, JSON.stringify(profiles));
  } catch {}
};

export const resolvePdfCompressionOptions = (
  idOrProfile: string,
  customPdfProfiles: PdfCustomProfile[],
): PdfCompressionOptions => {
  const normalized = normalizeTrayPdfProfileId(idOrProfile);
  const matched = customPdfProfiles.find((p) => p.id === normalized || p.id === idOrProfile);
  if (matched) return structuredClone(matched.options);
  const fallbackProfile: PdfProfile =
    normalized === 'pdf_preset_readable'
      ? 'Readable'
      : normalized === 'pdf_preset_compact'
      ? 'Compact'
      : 'Balanced';
  return {
    profile: fallbackProfile,
    optimize_structure: true,
    recompress_images: true,
    target_size_kb: null,
  };
};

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
