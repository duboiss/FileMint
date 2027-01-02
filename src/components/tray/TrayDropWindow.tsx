import { useCallback, useEffect, useRef, useState } from 'react';
import { invoke } from '@tauri-apps/api/core';
import { listen } from '@tauri-apps/api/event';
import { open } from '@tauri-apps/plugin-dialog';
import {
  isPermissionGranted,
  requestPermission,
  sendNotification,
} from '@tauri-apps/plugin-notification';
import {
  formatFileSize,
  getPdfProfileDisplayName,
  getProfileDisplayName,
  isTauriEnv,
  normalizeTrayPdfProfileId,
  useFileMintStore,
} from '../../store/useFileMintStore';
import type { BatchSummary, ProgressEventPayload, VideoProfile } from '../../types';
import {
  CheckCircle2,
  Clock,
  ExternalLink,
  FolderOpen,
  Loader2,
  StopCircle,
  Upload,
  X,
} from '../icons';
import { BrandMark } from '../shell/Brand';
import { TrayHistoryView } from './TrayHistoryView';
import {
  appendTrayHistory,
  clearTrayHistoryStorage,
  loadTrayHistory,
  saveTrayHistory,
  type TrayHistoryEntry,
} from './trayHistory';
import './tray.css';

async function notifyDone(title: string, body: string) {
  if (!isTauriEnv()) return;
  try {
    let granted = await isPermissionGranted();
    if (!granted) {
      granted = (await requestPermission()) === 'granted';
    }
    if (granted) {
      sendNotification({ title, body });
    }
  } catch {
    // Ignore notification permission / OS errors silently.
  }
}

export function TrayDropWindow() {
  const {
    t,
    language,
    customProfiles,
    customPdfProfiles,
    trayAutoStart,
    trayImageProfile,
    setTrayImageProfile,
    trayPdfProfile,
    setTrayPdfProfile,
    trayVideoProfile,
    setTrayVideoProfile,
    quickDropFiles,
    quickDropType,
    quickDropRunning,
    quickDropLastSummary,
    quickDropImageProfileId,
    setQuickDropImageProfileId,
    quickDropPdfAction,
    setQuickDropPdfAction,
    quickDropVideoProfile,
    setQuickDropVideoProfile,
    batchProgress,
    addQuickDropFiles,
    executeQuickDrop,
    clearQuickDropFiles,
    cancelBatch,
    initSettings,
    checkFfmpegAvailability,
  } = useFileMintStore();

  const [dragging, setDragging] = useState(false);
  const [view, setView] = useState<'drop' | 'history'>('drop');
  const [history, setHistory] = useState<TrayHistoryEntry[]>(() => loadTrayHistory());
  const lastNotifiedRef = useRef<BatchSummary | null>(null);

  const syncTrayProfiles = useCallback(() => {
    const state = useFileMintStore.getState();
    if (state.quickDropRunning) return;
    const validImageProfiles = state.customProfiles.filter((p) => p.id !== 'preset_none');
    const resolvedImageId = validImageProfiles.some((p) => p.id === state.trayImageProfile)
      ? state.trayImageProfile
      : (validImageProfiles[0]?.id ?? 'preset_web');
    const normalizedPdf = normalizeTrayPdfProfileId(state.trayPdfProfile);
    const resolvedPdfId = state.customPdfProfiles.some((p) => p.id === normalizedPdf)
      ? normalizedPdf
      : (state.customPdfProfiles[1]?.id ?? 'pdf_preset_balanced');
    useFileMintStore.setState({
      quickDropImageProfileId: resolvedImageId,
      quickDropPdfAction: resolvedPdfId,
      quickDropVideoProfile: state.trayVideoProfile,
    });
  }, []);

  const handleIncomingPaths = useCallback(
    async (paths: string[]) => {
      if (!paths.length || useFileMintStore.getState().quickDropRunning) return;
      syncTrayProfiles();
      await addQuickDropFiles(paths);
      const state = useFileMintStore.getState();
      if (state.trayAutoStart && state.quickDropFiles.length > 0 && !state.quickDropRunning) {
        void state.executeQuickDrop();
      }
    },
    [addQuickDropFiles, syncTrayProfiles]
  );

  // Sync settings, theme, language, and FFmpeg status on mount & live updates.
  useEffect(() => {
    void initSettings().then(syncTrayProfiles);
    void checkFfmpegAvailability();

    if (!isTauriEnv()) return;

    const unlisten = [
      listen<ProgressEventPayload>('filemint://batch-progress', ({ payload }) => {
        useFileMintStore.setState({ batchProgress: payload });
      }),
      listen('filemint://config-updated', () => {
        void useFileMintStore.getState().initSettings().then(syncTrayProfiles);
      }),
      listen('filemint://tray-shown', () => {
        setHistory(loadTrayHistory());
        void useFileMintStore.getState().initSettings().then(syncTrayProfiles);
      }),
      listen('tauri://drag-enter', () => {
        setDragging(true);
        setView('drop');
      }),
      listen('tauri://drag-leave', () => setDragging(false)),
      listen<{ paths: string[] }>('tauri://drag-drop', ({ payload }) => {
        setDragging(false);
        setView('drop');
        void handleIncomingPaths(payload.paths || []);
      }),
    ];

    return () => {
      for (const promise of unlisten) {
        void promise.then((stop) => stop());
      }
    };
  }, [initSettings, checkFfmpegAvailability, handleIncomingPaths, syncTrayProfiles]);

  // Escape returns from history to dropzone, or hides the popover quickly.
  useEffect(() => {
    function onKey(event: KeyboardEvent) {
      if (event.key !== 'Escape') return;
      if (view === 'history') {
        setView('drop');
      } else if (isTauriEnv()) {
        void invoke('hide_tray_window').catch(() => {});
      }
    }
    window.addEventListener('keydown', onKey);
    return () => window.removeEventListener('keydown', onKey);
  }, [view]);

  // Persist processed files in bounded recent history, notify OS, and refresh stats.
  useEffect(() => {
    if (!quickDropLastSummary || quickDropLastSummary === lastNotifiedRef.current) return;
    lastNotifiedRef.current = quickDropLastSummary;
    if (quickDropLastSummary.cancelled) return;

    setHistory((current) => {
      const next = appendTrayHistory(current, quickDropLastSummary);
      saveTrayHistory(next);
      return next;
    });

    const savedPct =
      quickDropLastSummary.total_original_bytes > 0 && quickDropLastSummary.total_saved_bytes > 0
        ? ` (−${Math.round(
            (quickDropLastSummary.total_saved_bytes / quickDropLastSummary.total_original_bytes) * 100
          )}%)`
        : '';
    const count = quickDropLastSummary.success_count;
    const body = `${count} ${count === 1 ? t.fileCountSingle : t.fileCountPlural}${savedPct}`;
    void notifyDone(t.trayDoneTitle, body);
    if (isTauriEnv()) {
      void invoke('notify_stats_updated').catch(() => {});
    }
  }, [quickDropLastSummary, t]);

  async function handleBrowse() {
    if (quickDropRunning) return;
    if (isTauriEnv()) {
      await invoke('set_tray_dialog_open', { open: true }).catch(() => {});
    }
    try {
      const selected = await open({
        multiple: true,
        filters: [
          {
            name: 'FileMint',
            extensions: [
              'jpg', 'jpeg', 'png', 'webp', 'avif', 'heic', 'heif', 'bmp', 'gif', 'tiff',
              'pdf',
              'mp4', 'mov', 'mkv', 'webm', 'avi', 'm4v',
            ],
          },
        ],
      });
      if (Array.isArray(selected)) {
        await handleIncomingPaths(selected);
      } else if (typeof selected === 'string') {
        await handleIncomingPaths([selected]);
      }
    } finally {
      if (isTauriEnv()) {
        await invoke('set_tray_dialog_open', { open: false }).catch(() => {});
      }
    }
  }

  function openFolderPath(path: string) {
    if (path && isTauriEnv()) {
      void invoke('open_path_in_explorer', { path }).catch(() => {});
    }
  }

  function openFolder() {
    const output = quickDropLastSummary?.items.find((item) => item.output_path)?.output_path;
    if (output) openFolderPath(output);
  }

  function clearHistory() {
    clearTrayHistoryStorage();
    setHistory([]);
  }

  const pct =
    batchProgress && batchProgress.total_items > 0
      ? Math.min(100, Math.round(((batchProgress.current_index + (batchProgress.file_progress ?? 0)) / batchProgress.total_items) * 100))
      : 0;

  const savedBytes = quickDropLastSummary?.total_saved_bytes ?? 0;
  const savedPct =
    quickDropLastSummary && quickDropLastSummary.total_original_bytes > 0 && savedBytes > 0
      ? Math.round((savedBytes / quickDropLastSummary.total_original_bytes) * 100)
      : 0;

  const profileOptions: Array<{ id: string; label: string; active: boolean; select: () => void }> =
    quickDropType === 'pdf'
      ? customPdfProfiles.map((profile) => {
          const label = getPdfProfileDisplayName(profile, t);
          const currentPdfId = normalizeTrayPdfProfileId(
            quickDropPdfAction === 'metadata_strip' || quickDropPdfAction === 'watermark'
              ? trayPdfProfile
              : quickDropPdfAction,
          );
          return {
            id: profile.id,
            label,
            active: currentPdfId === profile.id,
            select: () => {
              setQuickDropPdfAction(profile.id);
              setTrayPdfProfile(profile.id);
            },
          };
        })
      : quickDropType === 'video'
      ? ([
          ['high', t.videoProfileHigh],
          ['balanced', t.videoProfileBalanced],
          ['compact', t.videoProfileCompact],
        ] as Array<[VideoProfile, string]>).map(([id, label]) => ({
          id,
          label,
          active: (quickDropVideoProfile || trayVideoProfile) === id,
          select: () => {
            setQuickDropVideoProfile(id);
            setTrayVideoProfile(id);
          },
        }))
      : customProfiles
          .filter((profile) => profile.id !== 'preset_none')
          .map((profile) => {
            const label = getProfileDisplayName(profile, t);
            return {
              id: profile.id,
              label,
              active: (quickDropImageProfileId || trayImageProfile) === profile.id,
              select: () => {
                setQuickDropImageProfileId(profile.id);
                setTrayImageProfile(profile.id);
              },
            };
          });

  return (
    <div className="fm-tray">
      <header className="fm-tray-header">
        <div className="fm-tray-brand">
          <BrandMark size={20} />
          <span>FileMint</span>
        </div>
        <button
          type="button"
          className="fm-tray-link fm-tray-history-toggle"
          aria-pressed={view === 'history'}
          aria-label={t.trayHistoryTitle}
          title={t.trayHistoryTitle}
          onClick={() => setView((prev) => (prev === 'history' ? 'drop' : 'history'))}
        >
          <Clock size={13} aria-hidden="true" />
          {history.length > 0 && <span className="fm-tray-badge">{history.length}</span>}
        </button>
        <button
          type="button"
          className="fm-tray-link"
          onClick={() => isTauriEnv() && void invoke('open_main_window', { openQuickDrop: false })}
        >
          <ExternalLink size={13} aria-hidden="true" />
          {t.trayOpenApp}
        </button>
        <button
          type="button"
          className="fm-icon-button"
          aria-label={t.close}
          onClick={() => isTauriEnv() && void invoke('hide_tray_window')}
        >
          <X size={15} aria-hidden="true" />
        </button>
      </header>

      {view === 'history' ? (
        <TrayHistoryView
          entries={history}
          language={language}
          t={t}
          onBack={() => setView('drop')}
          onClear={clearHistory}
          onOpenFolder={openFolderPath}
        />
      ) : (
        <>
          <div className="fm-tray-drop" data-dragging={dragging}>
        {quickDropRunning ? (
          <div className="flex w-full flex-col items-center gap-2.5">
            <Loader2 size={24} className="animate-spin text-(--fm-accent)" aria-hidden="true" />
            <div className="text-xs font-semibold">
              {t.processingTitle} <span className="font-mono text-(--fm-accent)">{pct}%</span>
            </div>
            <div
              className="fm-tray-progress"
              role="progressbar"
              aria-valuemin={0}
              aria-valuemax={100}
              aria-valuenow={pct}
            >
              <div style={{ width: `${pct}%` }} />
            </div>
            <button
              type="button"
              className="fm-tray-link"
              onClick={() => void cancelBatch()}
            >
              <StopCircle size={14} aria-hidden="true" />
              {t.cancelBatch}
            </button>
          </div>
        ) : quickDropFiles.length > 0 && !trayAutoStart ? (
          <div className="flex w-full flex-col items-center gap-2.5">
            <div className="text-sm font-semibold">
              {quickDropFiles.length}{' '}
              {quickDropFiles.length === 1 ? t.fileCountSingle : t.fileCountPlural}
            </div>
            <div className="flex w-full items-center gap-2">
              <button
                type="button"
                className="fm-primary h-9 flex-1 justify-center text-xs"
                onClick={() => void executeQuickDrop()}
              >
                {t.trayLaunchButton}
              </button>
              <button
                type="button"
                className="fm-icon-button"
                aria-label={t.clearAll}
                onClick={clearQuickDropFiles}
              >
                <X size={15} aria-hidden="true" />
              </button>
            </div>
          </div>
        ) : quickDropLastSummary && !quickDropLastSummary.cancelled ? (
          <div className="flex w-full flex-col items-center gap-2">
            <CheckCircle2 size={26} className="text-(--fm-accent)" aria-hidden="true" />
            <div className="text-sm font-semibold">{t.trayDoneTitle}</div>
            {savedBytes > 0 && (
              <div className="font-mono text-xs text-(--fm-accent)">
                −{formatFileSize(savedBytes, language)} ({savedPct}%)
              </div>
            )}
            <div className="mt-1 flex items-center gap-2">
              <button
                type="button"
                className="fm-primary h-8 px-3 text-xs"
                onClick={openFolder}
              >
                <FolderOpen size={14} aria-hidden="true" />
                {t.openDestination}
              </button>
              <button
                type="button"
                className="fm-tray-link"
                onClick={() => useFileMintStore.setState({ quickDropLastSummary: null })}
              >
                +
              </button>
            </div>
          </div>
        ) : (
          <button
            type="button"
            className="fm-tray-drop-button"
            onClick={() => void handleBrowse()}
          >
            <span className="fm-tray-icon-ring">
              <Upload size={22} aria-hidden="true" />
            </span>
            <span className="fm-tray-title">{t.trayDropTitle}</span>
            <span className="fm-tray-hint">{t.trayDropHint}</span>
          </button>
        )}
      </div>

          {quickDropType && !quickDropRunning && !quickDropLastSummary && (
            <div className="fm-tray-profiles" role="group" aria-label={t.tabPresets}>
              {profileOptions.map((option) => (
                <button
                  key={option.id}
                  type="button"
                  aria-pressed={option.active}
                  onClick={option.select}
                >
                  {option.label}
                </button>
              ))}
            </div>
          )}

          {!quickDropType && !quickDropRunning && !quickDropLastSummary && history.length > 0 && (() => {
            const latest = history[0];
            const latestPct =
              latest.originalSize > 0 && latest.savedBytes > 0
                ? Math.round((latest.savedBytes / latest.originalSize) * 100)
                : 0;
            return (
              <div className="fm-tray-recent-strip">
                <button
                  type="button"
                  className="fm-tray-recent-main"
                  title={t.trayHistoryTitle}
                  onClick={() => setView('history')}
                >
                  <Clock size={13} className="shrink-0 text-(--fm-muted)" aria-hidden="true" />
                  <span className="truncate font-medium">{latest.fileName}</span>
                  {latestPct > 0 && <strong className="fm-tray-saving">−{latestPct}%</strong>}
                </button>
                <button
                  type="button"
                  className="fm-icon-button shrink-0"
                  aria-label={`${t.trayHistoryOpenFolder} · ${latest.fileName}`}
                  title={t.trayHistoryOpenFolder}
                  onClick={() => openFolderPath(latest.outputPath)}
                >
                  <FolderOpen size={14} aria-hidden="true" />
                </button>
              </div>
            );
          })()}
        </>
      )}
    </div>
  );
}

export default TrayDropWindow;
