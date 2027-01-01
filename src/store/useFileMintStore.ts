import { create } from 'zustand';
import { translations } from '../i18n/translations';
import type { FileMintState } from './types';
import {
  applyThemeToDom,
  getInitialLanguageData,
  getInitialPresetId,
  getInitialTab,
  getInitialTheme,
  getInitialWatchFolders,
  loadCustomPdfProfilesFromStorage,
  loadCustomProfilesFromStorage,
} from './helpers';
import { registerStoreGetter, persistConfigToDisk } from './runtime';
import { createPreviewSlice } from './slices/previewSlice';
import { createFilesSlice } from './slices/filesSlice';
import { createBatchSlice } from './slices/batchSlice';
import { createImageSlice } from './slices/imageSlice';
import { createPdfSlice } from './slices/pdfSlice';
import { createSettingsSlice } from './slices/settingsSlice';
import { createUpdaterSlice } from './slices/updaterSlice';
import { createWatermarkSlice } from './slices/watermarkSlice';
import { createImagesToPdfSlice } from './slices/imagesToPdfSlice';
import { createPdfToolsSlice } from './slices/pdfToolsSlice';
import { createQuickDropSlice } from './slices/quickDropSlice';
import { createVideoSlice } from './slices/videoSlice';

export * from './helpers';
export type { FileMintState } from './types';
export { persistConfigToDisk };

export const useFileMintStore = create<FileMintState>((set, get) => {
  registerStoreGetter(get);

  const initialLangData = getInitialLanguageData();
  if (typeof document !== 'undefined') {
    document.documentElement.lang = initialLangData.language;
  }
  const initialProfiles = loadCustomProfilesFromStorage(translations[initialLangData.language]);
  const initialPdfProfiles = loadCustomPdfProfilesFromStorage(translations[initialLangData.language]);
  const initialPresetId = getInitialPresetId(initialProfiles);
  const initialActiveProfile =
    initialProfiles.find((p) => p.id === initialPresetId) || initialProfiles[0];
  const initialTab = getInitialTab();
  const initialTheme = getInitialTheme();
  applyThemeToDom(initialTheme);
  const initialWatchFolders = getInitialWatchFolders();

  return {
    ...createFilesSlice(set, get),
    ...createBatchSlice(set, get),
    ...createPreviewSlice(set, get),
    ...createSettingsSlice(set, get, {
      initialLangData,
      initialTab,
      initialPresetId,
      initialTheme,
      initialWatchFolders,
    }),
    ...createImageSlice(set, get, {
      initialProfiles,
      initialActiveProfile,
    }),
    ...createPdfSlice(set, get, initialPdfProfiles),
    ...createUpdaterSlice(set, get),
    ...createWatermarkSlice(set, get, translations[initialLangData.language].watermarkDefaultValue),
    ...createImagesToPdfSlice(set, get),
    ...createPdfToolsSlice(set, get),
    ...createQuickDropSlice(set, get),
    ...createVideoSlice(set, get),
  };
});

if (typeof window !== 'undefined' && window.matchMedia) {
  try {
    const mediaQuery = window.matchMedia('(prefers-color-scheme: dark)');
    const handleSystemThemeChange = () => {
      const currentTheme = useFileMintStore.getState().theme;
      if (currentTheme === 'system') {
        applyThemeToDom('system');
      }
    };
    if (typeof mediaQuery.addEventListener === 'function') {
      mediaQuery.addEventListener('change', handleSystemThemeChange);
    } else if (
      typeof (mediaQuery as unknown as { addListener?: (cb: () => void) => void }).addListener ===
      'function'
    ) {
      (mediaQuery as unknown as { addListener: (cb: () => void) => void }).addListener(
        handleSystemThemeChange
      );
    }
  } catch (err) {
    console.warn('Erreur écoute prefers-color-scheme :', err);
  }
}
