import React, { Suspense, lazy, useEffect } from 'react';
import { useFileMintStore, isTauriEnv } from './store/useFileMintStore';
import { listen } from '@tauri-apps/api/event';
import { invoke } from '@tauri-apps/api/core';
import { open as openDialog } from '@tauri-apps/plugin-dialog';
import { Header } from './components/Header';
import { Dropzone } from './components/Dropzone';
import { FileList } from './components/FileList';
import { DestinationPicker } from './components/DestinationPicker';
import { ProgressEventPayload, WatchProcessedEvent, UpdateProgressPayload } from './types';
import { Sparkles, X, CheckCircle2 } from 'lucide-react';

const ImageConfigPanel = lazy(() =>
  import('./components/ActionConfig/ImageConfigPanel').then((m) => ({ default: m.ImageConfigPanel }))
);
const PdfConfigPanel = lazy(() =>
  import('./components/ActionConfig/PdfConfigPanel').then((m) => ({ default: m.PdfConfigPanel }))
);
const VideoConfigPanel = lazy(() =>
  import('./components/ActionConfig/VideoConfigPanel').then((m) => ({ default: m.VideoConfigPanel }))
);
const SideBySidePreview = lazy(() =>
  import('./components/LivePreview/SideBySidePreview').then((m) => ({ default: m.SideBySidePreview }))
);
const VideoPreview = lazy(() =>
  import('./components/LivePreview/VideoPreview').then((m) => ({ default: m.VideoPreview }))
);
const ResultsSummary = lazy(() =>
  import('./components/ResultsSummary').then((m) => ({ default: m.ResultsSummary }))
);
const SettingsModal = lazy(() =>
  import('./components/SettingsModal').then((m) => ({ default: m.SettingsModal }))
);
const WelcomeLanguageModal = lazy(() =>
  import('./components/WelcomeLanguageModal').then((m) => ({ default: m.WelcomeLanguageModal }))
);
const QuickDropScreen = lazy(() =>
  import('./components/QuickDropScreen').then((m) => ({ default: m.QuickDropScreen }))
);

export const App: React.FC = () => {
  const {
    screen,
    files,
    activePreviewIndex,
    settingsOpen,
    showWelcomeModal,
    watchToastVisible,
    lastWatchEvent,
    dismissWatchToast,
    appToast,
    dismissAppToast,
    t,
  } = useFileMintStore();

  const activeFile = files[activePreviewIndex];

  useEffect(() => {
    // Reveal window smoothly now that React DOM and initial theme are mounted
    if (isTauriEnv()) {
      import('@tauri-apps/api/window')
        .then(({ getCurrentWindow }) => {
          getCurrentWindow().show().catch(() => {});
        })
        .catch(() => {});
    }

    // Check for updates on startup and every 3 hours while the app remains open
    const UPDATE_CHECK_INTERVAL_MS = 3 * 60 * 60 * 1000;
    useFileMintStore.getState().checkUpdates();
    const updateIntervalId = window.setInterval(() => {
      useFileMintStore.getState().checkUpdates();
    }, UPDATE_CHECK_INTERVAL_MS);
    useFileMintStore.getState().initSettings();
    useFileMintStore.getState().checkFfmpegAvailability();

    // Retrieve files passed via initial CLI argument (Windows context menu / launch)
    if (isTauriEnv()) {
      invoke<string[]>('get_cli_files')
        .then((cliFiles) => {
          if (cliFiles && cliFiles.length > 0) {
            useFileMintStore.getState().addFiles(cliFiles);
          }
        })
        .catch((err) => console.warn('Error reading initial CLI files:', err));
    } else if (typeof window !== 'undefined') {
      const params = new URLSearchParams(window.location.search);
      const demo = params.get('demo');
      const langParam = params.get('lang');
      const themeParam = params.get('theme');

      if (langParam === 'en' || langParam === 'fr' || langParam === 'es' || langParam === 'de') {
        useFileMintStore.getState().setLanguage(langParam);
      }
      if (themeParam === 'dark' || themeParam === 'light') {
        useFileMintStore.getState().setTheme(themeParam);
      }

      if (demo) {
        useFileMintStore.setState({ showWelcomeModal: false });
      }

      if (demo === 'dropzone' || demo === 'home') {
        useFileMintStore.setState({ screen: 'home', files: [], showWelcomeModal: false });
      } else if (demo === 'image' || demo === 'config') {
        useFileMintStore.getState().addDemoFiles();
        useFileMintStore.setState({ showWelcomeModal: false, activePreviewIndex: 0 });
        useFileMintStore.getState().applyCustomProfile('preset_web');
      } else if (demo === 'pdf') {
        useFileMintStore.getState().addDemoFiles();
        useFileMintStore.setState({
          showWelcomeModal: false,
          activePreviewIndex: 1,
          pdfToolMode: 'compress',
        });
        useFileMintStore.getState().refreshPreview();
      } else if (demo === 'pdf-to-image') {
        useFileMintStore.getState().addDemoFiles();
        useFileMintStore.setState({
          showWelcomeModal: false,
          activePreviewIndex: 1,
          pdfToolMode: 'to_image',
          activePdfTotalPages: 3,
          selectedPdfPages: [1, 2, 3],
          pdfPageRangeInput: '1-3',
          activePdfPageSizePt: { width: 595, height: 842 },
        });
      } else if (demo === 'results') {
        useFileMintStore.getState().addDemoFiles();
        useFileMintStore.setState({
          screen: 'results',
          showWelcomeModal: false,
          batchSummary: {
            total_items: 3,
            success_count: 3,
            failure_count: 0,
            total_original_bytes: 14670000,
            total_final_bytes: 4700000,
            total_saved_bytes: 9970000,
            items: [
              {
                file_name: 'Montagne-2026.jpg',
                original_size: 4850000,
                final_size: 1420000,
                success: true,
                error: null,
                output_path: 'C:\\Photos\\FileMint\\Montagne-2026.webp',
              },
              {
                file_name: 'Facture-Scanee-2026.pdf',
                original_size: 8900000,
                final_size: 2900000,
                success: true,
                error: null,
                output_path: 'C:\\Documents\\FileMint\\Facture-Scanee-2026 (1).pdf',
              },
              {
                file_name: 'Logo-FileMint.png',
                original_size: 920000,
                final_size: 380000,
                success: true,
                error: null,
                output_path: 'C:\\Design\\FileMint\\Logo-FileMint.webp',
              },
            ],
            cancelled: false,
          },
        });
      }
    }

    // Listen to processing progress events
    const unlistenProgress = listen<ProgressEventPayload>(
      'filemint://batch-progress',
      (event) => {
        const payload = event.payload;
        useFileMintStore.setState((state) => ({
          batchProgress: payload,
          ...(payload.current_file
            ? {
                fileProgressMap: {
                  ...state.fileProgressMap,
                  [payload.current_file]: payload,
                },
              }
            : {}),
        }));
      }
    );

    // Listen to files received via CLI or context menu while running
    const unlistenCli = listen<string[]>('filemint://cli-files', (event) => {
      if (event.payload && event.payload.length > 0) {
        useFileMintStore.getState().addFiles(event.payload);
      }
    });

    // Listen to native window drag-and-drop events
    const unlistenDrop = listen<{ paths: string[] }>('tauri://drag-drop', (event) => {
      if (event.payload.paths && event.payload.paths.length > 0) {
        const state = useFileMintStore.getState();
        if (state.screen === 'quick_drop') {
          state.addQuickDropFiles(event.payload.paths);
        } else {
          state.addFiles(event.payload.paths);
        }
      }
    });

    // Listen to background watch folder processing events
    const unlistenWatch = listen<WatchProcessedEvent>('filemint://watch-file-processed', (event) => {
      if (event.payload && event.payload.success) {
        useFileMintStore.getState().recordWatchProcessed(event.payload);
      }
    });

    // Listen to in-app update download progress events
    const unlistenUpdate = listen<UpdateProgressPayload>(
      'filemint://update-download-progress',
      (event) => {
        if (event.payload) {
          useFileMintStore.setState({
            updateProgress: event.payload.percent,
          });
        }
      }
    );

    // Keyboard shortcuts: Ctrl+O (open files), Ctrl+Enter (start batch)
    const handleKeyDown = async (e: KeyboardEvent) => {
      if ((e.ctrlKey || e.metaKey) && e.key.toLowerCase() === 'o') {
        e.preventDefault();
        try {
          const selected = await openDialog({
            multiple: true,
            filters: [
              {
                name: 'Fichiers supportés',
                extensions: [
                  'jpg', 'jpeg', 'png', 'webp', 'avif', 'heic', 'heif', 'bmp', 'gif', 'tiff', 'pdf',
                  ...(useFileMintStore.getState().ffmpegStatus?.available
                    ? ['mp4', 'mov', 'mkv', 'webm', 'avi', 'm4v']
                    : []),
                ],
              },
            ],
          });
          if (selected && Array.isArray(selected)) {
            const state = useFileMintStore.getState();
            if (state.screen === 'quick_drop') state.addQuickDropFiles(selected);
            else state.addFiles(selected);
          } else if (selected && typeof selected === 'string') {
            const state = useFileMintStore.getState();
            if (state.screen === 'quick_drop') state.addQuickDropFiles([selected]);
            else state.addFiles([selected]);
          }
        } catch (err) {
          console.warn('Error opening file dialog via shortcut:', err);
        }
      }

      if ((e.ctrlKey || e.metaKey) && e.key === 'Enter') {
        const state = useFileMintStore.getState();
        if (state.screen === 'config' && state.files.length > 0 && !state.batchRunning) {
          e.preventDefault();
          state.startBatch();
        }
      }
    };

    window.addEventListener('keydown', handleKeyDown);

    return () => {
      window.clearInterval(updateIntervalId);
      window.removeEventListener('keydown', handleKeyDown);
      unlistenProgress.then((f) => f());
      unlistenCli.then((f) => f());
      unlistenDrop.then((f) => f());
      unlistenWatch.then((f) => f());
      unlistenUpdate.then((f) => f());
    };
  }, []);

  return (
    <div className="flex flex-col h-screen w-screen overflow-hidden bg-slate-50 dark:bg-slate-950 text-slate-900 dark:text-slate-100 font-sans">
      <Header />

      <main className="flex-1 flex flex-col overflow-hidden relative">
        {screen === 'home' && files.length === 0 && <Dropzone />}

        {screen === 'quick_drop' && (
          <Suspense fallback={null}>
            <QuickDropScreen />
          </Suspense>
        )}

        {(screen === 'config' || (screen === 'home' && files.length > 0)) && (
          <div className="flex-1 flex flex-col overflow-hidden">
            <FileList />

            <div className="flex-1 flex overflow-hidden">
              <div className="w-[360px] xl:w-[390px] shrink-0 border-r border-slate-200 dark:border-slate-800 flex flex-col overflow-hidden">
                <Suspense fallback={null}>
                  {activeFile?.fileType === 'pdf' ? (
                    <PdfConfigPanel />
                  ) : activeFile?.fileType === 'video' ? (
                    <VideoConfigPanel />
                  ) : (
                    <ImageConfigPanel />
                  )}
                </Suspense>
              </div>

              <Suspense fallback={null}>
                {activeFile?.fileType === 'video' ? (
                  <VideoPreview />
                ) : (
                  <SideBySidePreview />
                )}
              </Suspense>
            </div>

            <DestinationPicker />
          </div>
        )}

        {screen === 'results' && (
          <div className="flex-1 flex flex-col overflow-hidden">
            <Suspense fallback={null}>
              <ResultsSummary />
            </Suspense>
          </div>
        )}
      </main>

      {settingsOpen && (
        <Suspense fallback={null}>
          <SettingsModal />
        </Suspense>
      )}
      {showWelcomeModal && (
        <Suspense fallback={null}>
          <WelcomeLanguageModal />
        </Suspense>
      )}

      {/* Floating Notifications Container */}
      <div
        role="status"
        aria-live="polite"
        aria-atomic="false"
        className={`fixed right-6 z-50 flex flex-col gap-2.5 pointer-events-none ${
          screen === 'config' ? 'top-[10.5rem]' : 'bottom-6'
        }`}
      >
        {/* Watch Folder Toast */}
        {watchToastVisible && lastWatchEvent && (
          <div className="pointer-events-auto p-4 rounded-2xl bg-slate-900/95 dark:bg-slate-800/95 text-white shadow-2xl border border-slate-700/70 backdrop-blur-md flex items-center gap-3 animate-fadeIn">
            <div className="h-9 w-9 rounded-xl bg-mint-500/20 text-mint-400 flex items-center justify-center shrink-0">
              <Sparkles className="w-5 h-5 text-mint-400" />
            </div>
            <div className="min-w-0 pr-2">
              <div className="text-[11px] font-bold text-mint-400 uppercase tracking-wider">
                {t.watchFolderProcessedToast}
              </div>
              <div className="text-xs font-semibold text-slate-100 truncate max-w-xs">
                {lastWatchEvent.file_name}
              </div>
              <div className="text-[10px] text-emerald-400 font-mono mt-0.5">
                -{Math.max(0, Math.round(((lastWatchEvent.original_bytes - lastWatchEvent.final_bytes) / (lastWatchEvent.original_bytes || 1)) * 100))}%
              </div>
            </div>
            <button
              onClick={() => dismissWatchToast()}
              aria-label={t.close}
              className="p-1 rounded-lg text-slate-400 hover:text-white hover:bg-white/10 transition-colors cursor-pointer ml-1"
            >
              <X className="w-4 h-4" />
            </button>
          </div>
        )}

        {/* General App Toast */}
        {appToast && (
          <div className="pointer-events-auto p-4 rounded-2xl bg-slate-900/95 dark:bg-slate-800/95 text-white shadow-2xl border border-slate-700/70 backdrop-blur-md flex items-center gap-3 animate-fadeIn">
            <div className="h-9 w-9 rounded-xl bg-mint-500/20 text-mint-400 flex items-center justify-center shrink-0">
              <CheckCircle2 className="w-5 h-5 text-mint-400" />
            </div>
            <div className="min-w-0 pr-2">
              <div className="text-xs font-bold text-slate-100">
                {appToast.title}
              </div>
              {appToast.description && (
                <div className="text-[11px] text-slate-400 mt-0.5 max-w-xs">
                  {appToast.description}
                </div>
              )}
            </div>
            <button
              onClick={() => dismissAppToast()}
              aria-label={t.close}
              className="p-1 rounded-lg text-slate-400 hover:text-white hover:bg-white/10 transition-colors cursor-pointer ml-1"
            >
              <X className="w-4 h-4" />
            </button>
          </div>
        )}
      </div>
    </div>
  );
};

export default App;
