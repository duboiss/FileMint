import type { StateCreator } from 'zustand';
import {
  FileItem,
  ColorFilter,
  ImageConfigTab,
  ImageTransformOptions,
  CustomProfile,
  PdfCompressionOptions,
  PdfCustomProfile,
  DestinationConfig,
  PreviewResult,
  ProgressEventPayload,
  BatchSummary,
  UpdateInfo,
  ContextMenuMode,
  ThemeMode,
  WatchFolderConfig,
  WatchFolderRule,
  WatchProcessedEvent,
  AppToast,
  PdfToolMode,
  PdfSplitAction,
  PdfToImageOptions,
  WatermarkOptions,
  ImagesToPdfOptions,
  PdfSecurityOptions,
  PdfSecurityTabMode,
  PdfMetadataStripOptions,
  PdfOrganizePageItem,
  QuickDropFileType,
  QuickDropPdfAction,
  FfmpegStatus,
  VideoCompressionOptions,
  VideoProfile,
} from '../types';
import type { Language, TranslationDictionary } from '../i18n/translations';

export type BatchType = Exclude<FileItem['fileType'], 'unknown'>;

export interface FileMintState {
  screen: 'home' | 'config' | 'results' | 'quick_drop';
  files: FileItem[];
  activePreviewIndex: number;
  preview: PreviewResult | null;
  previewLoading: boolean;

  defaultImageTab: ImageConfigTab;
  defaultImagePreset: string;

  imageOptions: ImageTransformOptions;
  selectedImagePreset: string;
  customProfiles: CustomProfile[];
  activeCustomProfileId: string | null;

  pdfOptions: PdfCompressionOptions;
  customPdfProfiles: PdfCustomProfile[];
  activeCustomPdfProfileId: string | null;
  destinationConfig: DestinationConfig;

  batchRunning: boolean;
  runningBatchTypes: Partial<Record<BatchType, boolean>>;
  batchProgress: ProgressEventPayload | null;
  fileProgressMap: Record<string, ProgressEventPayload>;
  batchSummary: BatchSummary | null;

  lifetimeSavedBytes: number;
  lifetimeFilesCount: number;
  recordBatchCompletion: (summary: BatchSummary) => void;
  resetLifetimeStats: () => void;

  watchFolders: WatchFolderRule[];
  watchFolderConfig: WatchFolderConfig;
  lastWatchEvent: WatchProcessedEvent | null;
  watchToastVisible: boolean;
  setWatchFolders: (rules: WatchFolderRule[]) => Promise<void>;
  addWatchFolder: (rule?: Partial<WatchFolderRule>) => Promise<string>;
  updateWatchFolder: (id: string, update: Partial<WatchFolderRule>) => Promise<void>;
  removeWatchFolder: (id: string) => Promise<void>;
  toggleWatchFolder: (id: string, enabled?: boolean) => Promise<void>;
  setWatchFolderConfig: (config: Partial<WatchFolderConfig>) => Promise<void>;
  recordWatchProcessed: (event: WatchProcessedEvent) => void;
  dismissWatchToast: () => void;

  appToast: AppToast | null;
  showAppToast: (title: string, description?: string, type?: 'success' | 'info' | 'warning' | 'error') => void;
  dismissAppToast: () => void;

  language: Language;
  showWelcomeModal: boolean;
  t: TranslationDictionary;

  settingsOpen: boolean;
  updateCheckEnabled: boolean;
  autoSwitchToFile: boolean;
  trayEnabled: boolean;
  trayAutoStart: boolean;
  minimizeToTrayOnClose: boolean;
  trayShortcut: string;
  trayImageProfile: string;
  trayPdfProfile: string;
  trayVideoProfile: VideoProfile;
  updateInfo: UpdateInfo | null;
  updateDownloading: boolean;
  updateDownloaded: boolean;
  updateInstalling: boolean;
  updateProgress: number;
  updateError: string | null;
  contextMenuEnabled: boolean;
  contextMenuMode: ContextMenuMode;
  contextMenuLoading: boolean;
  theme: ThemeMode;

  setLanguage: (lang: Language) => void;
  setWelcomeModalOpen: (open: boolean) => void;
  setScreen: (screen: 'home' | 'config' | 'results' | 'quick_drop') => void;
  setSettingsOpen: (open: boolean) => void;
  setUpdateCheckEnabled: (enabled: boolean) => void;
  setAutoSwitchToFile: (enabled: boolean) => void;
  setTrayEnabled: (enabled: boolean) => void;
  setTrayAutoStart: (enabled: boolean) => void;
  setMinimizeToTrayOnClose: (enabled: boolean) => void;
  setTrayImageProfile: (profile: string) => void;
  setTrayPdfProfile: (profile: string) => void;
  setTrayVideoProfile: (profile: VideoProfile) => void;
  setTrayShortcut: (shortcut: string) => Promise<string | null>;
  setTheme: (theme: ThemeMode) => void;
  setDefaultImageTab: (tab: ImageConfigTab) => void;
  setDefaultImagePreset: (presetId: string) => void;
  setContextMenuMode: (mode: ContextMenuMode) => Promise<void>;
  addFiles: (paths: string[]) => Promise<void>;
  removeFile: (index: number) => void;
  clearFiles: () => void;
  setActivePreviewIndex: (index: number) => void;
  setImageOptions: (options: Partial<ImageTransformOptions>) => void;
  setRotation: (rotation: number) => void;
  rotateClockwise: () => void;
  toggleFlipHorizontal: () => void;
  toggleFlipVertical: () => void;
  toggleGrayscale: () => void;
  setColorFilter: (filter: ColorFilter) => void;
  resetManipulations: () => void;
  applyImagePreset: (presetId: string) => void;
  saveCustomProfile: (name: string) => boolean;
  applyCustomProfile: (id: string) => void;
  deleteCustomProfile: (id: string) => void;
  renameCustomProfile: (id: string, newName: string) => boolean;
  updateCustomProfileOptions: (id: string) => boolean;
  restoreDefaultProfiles: () => void;
  importCustomProfiles: (profiles: CustomProfile[]) => boolean;
  setPdfOptions: (options: Partial<PdfCompressionOptions>) => void;
  saveCustomPdfProfile: (name: string) => boolean;
  applyCustomPdfProfile: (id: string) => void;
  deleteCustomPdfProfile: (id: string) => void;
  renameCustomPdfProfile: (id: string, newName: string) => boolean;
  updateCustomPdfProfileOptions: (id: string) => boolean;
  restoreDefaultPdfProfiles: () => void;
  pdfToolMode: PdfToolMode;
  pdfMergeOrder: string[];
  pdfMergeOutputName: string;
  pdfSplitAction: PdfSplitAction;
  pdfToImageOptions: PdfToImageOptions;
  activePdfPageSizePt: { width: number; height: number } | null;
  selectedPdfPages: number[];
  pdfPageRangeInput: string;
  activePdfTotalPages: number;
  setPdfToolMode: (mode: PdfToolMode) => void;
  setPdfMergeOrder: (order: string[]) => void;
  reorderPdfMerge: (fromIdx: number, toIdx: number) => void;
  setPdfMergeOutputName: (name: string) => void;
  setPdfSplitAction: (action: PdfSplitAction) => void;
  setPdfToImageOptions: (options: Partial<PdfToImageOptions>) => void;
  setActivePdfPageSizePt: (size: { width: number; height: number } | null) => void;
  setSelectedPdfPages: (pages: number[]) => void;
  togglePdfPageSelection: (pageNum: number) => void;
  selectAllPdfPages: () => void;
  deselectAllPdfPages: () => void;
  invertPdfPageSelection: () => void;
  setPdfPageRangeInput: (input: string) => void;
  setActivePdfTotalPages: (total: number) => void;
  executePdfMerge: () => Promise<boolean>;
  executePdfSplit: () => Promise<boolean>;
  executePdfToImage: () => Promise<boolean>;
  activeImageTab: ImageConfigTab;
  setActiveImageTab: (tab: ImageConfigTab) => void;
  watermarkOptions: WatermarkOptions;
  setWatermarkOptions: (options: Partial<WatermarkOptions>) => void;
  defaultWatermarkText: string;
  setDefaultWatermarkText: (text: string) => void;
  executePdfWatermark: () => Promise<boolean>;
  imagesToPdfOptions: ImagesToPdfOptions;
  setImagesToPdfOptions: (options: Partial<ImagesToPdfOptions>) => void;
  imagesToPdfScope: 'all' | 'current';
  setImagesToPdfScope: (scope: 'all' | 'current') => void;
  imagesToPdfExcluded: string[];
  toggleImagesToPdfInclude: (path: string) => void;
  setImagesToPdfIncludeAll: (includeAll: boolean) => void;
  imagesToPdfOrder: string[];
  reorderImagesToPdf: (fromIdx: number, toIdx: number) => void;
  executeImagesToPdf: () => Promise<boolean>;
  pdfSecurityTabMode: PdfSecurityTabMode;
  setPdfSecurityTabMode: (mode: PdfSecurityTabMode) => void;
  pdfSecurityOptions: PdfSecurityOptions;
  setPdfSecurityOptions: (options: Partial<PdfSecurityOptions>) => void;
  executePdfSecurity: () => Promise<boolean>;
  pdfMetadataStripOptions: PdfMetadataStripOptions;
  setPdfMetadataStripOptions: (options: Partial<PdfMetadataStripOptions>) => void;
  executePdfMetadataStrip: () => Promise<boolean>;
  pdfOrganizePages: PdfOrganizePageItem[];
  pdfOutputNames: Partial<Record<PdfToolMode, string>>;
  setPdfOutputName: (mode: PdfToolMode, name: string | undefined) => void;
  initPdfOrganizePages: (totalPages: number) => void;
  insertPdfOrganizePages: (sourcePath: string, sourceName: string, pageCount: number) => void;
  resetPdfOrganizePages: () => void;
  rotatePdfOrganizePage: (id: string, deltaDeg: number) => void;
  toggleDeletePdfOrganizePage: (id: string) => void;
  movePdfOrganizePage: (fromIdx: number, toIdx: number) => void;
  executePdfOrganize: () => Promise<boolean>;
  quickDropFiles: FileItem[];
  quickDropType: QuickDropFileType | null;
  quickDropAutoStart: boolean;
  quickDropImageProfileId: string;
  quickDropPdfAction: QuickDropPdfAction;
  quickDropRunning: boolean;
  quickDropLastSummary: BatchSummary | null;
  quickDropReturnScreen: 'home' | 'config' | 'results';
  openQuickDropMode: () => void;
  closeQuickDropMode: () => void;
  setQuickDropAutoStart: (enabled: boolean) => void;
  setQuickDropImageProfileId: (profileId: string) => void;
  setQuickDropPdfAction: (action: QuickDropPdfAction) => void;
  addQuickDropFiles: (paths: string[]) => Promise<void>;
  removeQuickDropFile: (path: string) => void;
  clearQuickDropFiles: () => void;
  executeQuickDrop: () => Promise<boolean>;
  ffmpegPath: string;
  ffmpegStatus: FfmpegStatus | null;
  ffmpegChecking: boolean;
  videoOptions: VideoCompressionOptions;
  quickDropVideoProfile: VideoProfile;
  setVideoOptions: (options: Partial<VideoCompressionOptions>) => void;
  setQuickDropVideoProfile: (profile: VideoProfile) => void;
  setFfmpegPath: (path: string) => Promise<void>;
  checkFfmpegAvailability: (customPath?: string) => Promise<void>;
  setDestinationConfig: (config: Partial<DestinationConfig>) => void;
  refreshPreview: () => Promise<void>;
  startBatch: (options?: { overwrite: boolean }) => Promise<void>;
  cancelBatch: (batchType?: BatchType) => Promise<void>;
  resetToHome: () => void;
  checkUpdates: () => Promise<void>;
  downloadUpdate: () => Promise<void>;
  installAndRestart: () => Promise<void>;
  toggleContextMenu: (enable: boolean, mode?: ContextMenuMode) => Promise<void>;
  initSettings: () => Promise<void>;
}

export type StoreSet = Parameters<StateCreator<FileMintState>>[0];
export type StoreGet = Parameters<StateCreator<FileMintState>>[1];
