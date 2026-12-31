import React, { useEffect, useRef, useState } from 'react';
import {
  useFileMintStore,
  formatFileSize,
  getProfileDisplayName,
  isTauriEnv,
} from '../store/useFileMintStore';
import { open } from '@tauri-apps/plugin-dialog';
import { invoke } from '@tauri-apps/api/core';
import type { QuickDropPdfAction } from '../types';
import {
  ArrowLeft,
  FileUp,
  Image as ImageIcon,
  FileText,
  Zap,
  Trash2,
  X,
  FolderOpen,
  CheckCircle2,
  Loader2,
  Eraser,
  Stamp,
  Folder,
  Play,
  Film,
} from 'lucide-react';

export const QuickDropScreen: React.FC = () => {
  const {
    quickDropFiles,
    quickDropType,
    quickDropAutoStart,
    quickDropImageProfileId,
    quickDropPdfAction,
    quickDropVideoProfile,
    videoOptions,
    setVideoOptions,
    ffmpegStatus,
    quickDropRunning,
    quickDropLastSummary,
    batchProgress,
    settingsOpen,
    customProfiles,
    destinationConfig,
    watermarkOptions,
    defaultWatermarkText,
    closeQuickDropMode,
    setQuickDropAutoStart,
    setQuickDropImageProfileId,
    setQuickDropPdfAction,
    setQuickDropVideoProfile,
    addQuickDropFiles,
    removeQuickDropFile,
    clearQuickDropFiles,
    executeQuickDrop,
    setDestinationConfig,
    language,
    t,
  } = useFileMintStore();

  const [isDragOver, setIsDragOver] = useState(false);
  const dragCounterRef = useRef(0);

  useEffect(() => {
    const handleKeyDown = (e: KeyboardEvent) => {
      if (e.key === 'Escape' && !quickDropRunning && !settingsOpen) {
        e.preventDefault();
        closeQuickDropMode();
      }
    };
    window.addEventListener('keydown', handleKeyDown);
    return () => window.removeEventListener('keydown', handleKeyDown);
  }, [quickDropRunning, settingsOpen, closeQuickDropMode]);

  const selectableImageProfiles = customProfiles.filter((p) => p.id !== 'preset_none');
  const effectiveWatermarkText = watermarkOptions.text.trim() || defaultWatermarkText || 'Confidentiel';

  const handlePickFiles = async () => {
    const filters =
      quickDropType === 'image'
        ? [
            {
              name: 'Images',
              extensions: ['jpg', 'jpeg', 'png', 'webp', 'avif', 'heic', 'heif', 'bmp', 'gif', 'tiff'],
            },
          ]
        : quickDropType === 'pdf'
        ? [{ name: 'Documents PDF', extensions: ['pdf'] }]
        : quickDropType === 'video'
        ? [{ name: 'Vidéos', extensions: ['mp4', 'mov', 'mkv', 'webm', 'avi', 'm4v'] }]
        : [
            {
              name: 'Images / PDF / Vidéos',
              extensions: [
                'jpg', 'jpeg', 'png', 'webp', 'avif', 'heic', 'heif', 'bmp', 'gif', 'tiff', 'pdf',
                ...(ffmpegStatus?.available ? ['mp4', 'mov', 'mkv', 'webm', 'avi', 'm4v'] : []),
              ],
            },
          ];

    try {
      const selected = await open({ multiple: true, filters });
      if (selected && Array.isArray(selected)) {
        await addQuickDropFiles(selected);
      } else if (selected && typeof selected === 'string') {
        await addQuickDropFiles([selected]);
      }
    } catch {
      if (!isTauriEnv()) {
        await addQuickDropFiles(
          quickDropType === 'pdf'
            ? ['/demo/Facture-1.pdf', '/demo/Facture-2.pdf']
            : ['/demo/Photo-1.jpg', '/demo/Photo-2.jpg']
        );
      }
    }
  };

  const handleChooseCustomFolder = async () => {
    try {
      const dir = await open({ directory: true, multiple: false });
      if (typeof dir === 'string' && dir.length > 0) {
        setDestinationConfig({ mode: { Custom: dir } });
      }
    } catch {
      // cancelled or web mode
    }
  };

  const handleOpenOutputFolder = () => {
    const first = quickDropLastSummary?.items.find((i) => i.output_path);
    if (first?.output_path && isTauriEnv()) {
      invoke('open_path_in_explorer', { path: first.output_path }).catch(() => {});
    }
  };

  const isCustomDest = typeof destinationConfig.mode === 'object' && 'Custom' in destinationConfig.mode;
  const pdfActions: Array<{
    id: QuickDropPdfAction;
    label: string;
    icon: typeof FileText;
    iconClass: string;
  }> = [
    { id: 'Readable', label: t.profileReadable, icon: FileText, iconClass: 'text-blue-500' },
    { id: 'Balanced', label: t.profileBalanced, icon: Zap, iconClass: 'text-mint-500' },
    { id: 'Compact', label: t.profileCompact, icon: FileText, iconClass: 'text-amber-500' },
    {
      id: 'metadata_strip',
      label: t.quickDropPdfMetadataAction,
      icon: Eraser,
      iconClass: 'text-indigo-500',
    },
    {
      id: 'watermark',
      label: t.quickDropPdfWatermarkAction,
      icon: Stamp,
      iconClass: 'text-rose-500',
    },
  ];

  const progressPct =
    batchProgress && batchProgress.total_items > 0
      ? Math.min(100, Math.round((batchProgress.current_index / batchProgress.total_items) * 100))
      : 0;

  return (
    <div className="flex-1 flex flex-col max-w-4xl mx-auto w-full p-5 sm:p-7 overflow-y-auto scrollbar-stable gap-5">
      {/* Top bar */}
      <div className="flex items-center justify-between gap-3">
        <div className="flex items-center gap-3 min-w-0">
          <button
            type="button"
            onClick={closeQuickDropMode}
            className="inline-flex items-center gap-1.5 px-3 py-1.5 rounded-xl border border-slate-200 dark:border-slate-800 bg-white/70 dark:bg-slate-900/60 hover:bg-slate-100 dark:hover:bg-slate-800 text-xs font-semibold text-slate-700 dark:text-slate-200 transition-colors cursor-pointer shrink-0"
          >
            <ArrowLeft className="w-3.5 h-3.5" aria-hidden="true" />
            <span>{t.quickDropBack}</span>
          </button>
          <div className="min-w-0">
            <h2 className="text-lg font-extrabold text-slate-800 dark:text-slate-100 flex items-center gap-2 truncate">
              <Zap className="w-4 h-4 text-mint-500 shrink-0" aria-hidden="true" />
              <span>{t.quickDropTitle}</span>
            </h2>
            <p className="text-xs text-slate-500 dark:text-slate-400 truncate">
              {t.quickDropSubtitle}
            </p>
          </div>
        </div>

        {quickDropType && (
          <span
            className={`px-3 py-1 rounded-full text-[11px] font-bold flex items-center gap-1.5 shrink-0 border ${
              quickDropType === 'image'
                ? 'bg-blue-500/10 border-blue-500/30 text-blue-600 dark:text-blue-400'
                : quickDropType === 'video'
                ? 'bg-mint-500/10 border-mint-500/30 text-mint-700 dark:text-mint-300'
                : 'bg-red-500/10 border-red-500/30 text-red-600 dark:text-red-400'
            }`}
          >
            {quickDropType === 'image' ? (
              <ImageIcon className="w-3.5 h-3.5" aria-hidden="true" />
            ) : quickDropType === 'video' ? (
              <Film className="w-3.5 h-3.5" aria-hidden="true" />
            ) : (
              <FileText className="w-3.5 h-3.5" aria-hidden="true" />
            )}
            <span>
              {quickDropType === 'image'
                ? t.quickDropDetectedImages
                : quickDropType === 'video'
                ? t.quickDropDetectedVideos
                : t.quickDropDetectedPdfs}
            </span>
          </span>
        )}
      </div>

      {/* Dropzone + Auto-start option */}
      <div className="space-y-3">
        <div
          onDragEnter={(e) => {
            e.preventDefault();
            dragCounterRef.current += 1;
            setIsDragOver(true);
          }}
          onDragOver={(e) => e.preventDefault()}
          onDragLeave={(e) => {
            e.preventDefault();
            dragCounterRef.current -= 1;
            if (dragCounterRef.current <= 0) {
              setIsDragOver(false);
              dragCounterRef.current = 0;
            }
          }}
          onDrop={(e) => {
            e.preventDefault();
            dragCounterRef.current = 0;
            setIsDragOver(false);
            // Handled via native Tauri drag-drop listener in App.tsx
          }}
          className={`w-full border-2 border-dashed rounded-3xl p-8 flex flex-col items-center justify-center text-center transition-all duration-200 ${
            isDragOver
              ? 'border-mint-500 bg-mint-500/10 scale-[1.01]'
              : 'border-slate-300 dark:border-slate-700 bg-white/60 dark:bg-slate-900/40 hover:border-mint-500/60'
          }`}
        >
          <div className="h-12 w-12 rounded-2xl bg-mint-500/15 flex items-center justify-center mb-3">
            <FileUp className="w-6 h-6 text-mint-500" aria-hidden="true" />
          </div>
          <h3 className="text-base font-bold text-slate-800 dark:text-slate-100 mb-1">
            {t.quickDropZoneTitle}
          </h3>
          <p className="text-xs text-slate-500 dark:text-slate-400 max-w-md mb-4">
            {t.quickDropZoneSubtitle}
          </p>
          <button
            type="button"
            disabled={quickDropRunning}
            onClick={handlePickFiles}
            className="px-5 py-2.5 rounded-xl bg-mint-500 hover:bg-mint-600 disabled:opacity-50 text-slate-950 font-semibold text-xs shadow-md shadow-mint-500/20 transition-colors flex items-center gap-2 cursor-pointer"
          >
            <FileUp className="w-3.5 h-3.5" aria-hidden="true" />
            <span>{t.quickDropAddFiles}</span>
          </button>
        </div>

        {/* Auto-start toggle checkbox right next to the dropzone */}
        <label className="flex items-start gap-2.5 px-4 py-2.5 rounded-2xl border border-slate-200 dark:border-slate-800 bg-white/70 dark:bg-slate-900/50 cursor-pointer select-none">
          <input
            type="checkbox"
            checked={quickDropAutoStart}
            onChange={(e) => setQuickDropAutoStart(e.target.checked)}
            className="mt-0.5 rounded accent-mint-500 cursor-pointer"
          />
          <div className="min-w-0">
            <span className="text-xs font-bold text-slate-800 dark:text-slate-100 block">
              {t.quickDropAutoStartLabel}
            </span>
            <span className="text-[11px] text-slate-500 dark:text-slate-400 block">
              {t.quickDropAutoStartHint}
            </span>
          </div>
        </label>
      </div>

      {/* Profile / Action selector + Compact destination */}
      <div className="grid grid-cols-1 md:grid-cols-2 gap-4">
        {/* Image Profile card (shown when null or 'image') */}
        {quickDropType !== 'pdf' && quickDropType !== 'video' && (
          <div
            className={`p-4 rounded-2xl border border-slate-200 dark:border-slate-800 bg-white/70 dark:bg-slate-900/50 space-y-2.5 ${
              quickDropType === 'image' ? 'md:col-span-2' : ''
            }`}
          >
            <span className="text-[10px] uppercase font-bold tracking-wider text-slate-500 dark:text-slate-400 flex items-center gap-1.5">
              <ImageIcon className="w-3.5 h-3.5 text-blue-500" aria-hidden="true" />
              <span>{t.quickDropProfileLabel}</span>
            </span>
            <div className="flex flex-wrap gap-1.5">
              {selectableImageProfiles.map((profile) => {
                const selected = quickDropImageProfileId === profile.id;
                return (
                  <button
                    key={profile.id}
                    type="button"
                    onClick={() => setQuickDropImageProfileId(profile.id)}
                    className={`px-3 py-1.5 rounded-xl border text-xs font-semibold transition-all cursor-pointer ${
                      selected
                        ? 'border-mint-500 bg-mint-500/15 text-mint-700 dark:text-mint-300 shadow-sm'
                        : 'border-slate-200 dark:border-slate-700 bg-white/60 dark:bg-slate-800/60 text-slate-700 dark:text-slate-300 hover:border-slate-300'
                    }`}
                  >
                    {getProfileDisplayName(profile, t)}
                  </button>
                );
              })}
            </div>
          </div>
        )}

        {/* PDF Action card (shown when null or 'pdf') */}
        {quickDropType !== 'image' && quickDropType !== 'video' && (
          <div
            className={`p-4 rounded-2xl border border-slate-200 dark:border-slate-800 bg-white/70 dark:bg-slate-900/50 space-y-2.5 ${
              quickDropType === 'pdf' ? 'md:col-span-2' : ''
            }`}
          >
            <span className="text-[10px] uppercase font-bold tracking-wider text-slate-500 dark:text-slate-400 flex items-center gap-1.5">
              <FileText className="w-3.5 h-3.5 text-red-500" aria-hidden="true" />
              <span>{t.quickDropPdfActionLabel}</span>
            </span>
            <div className="flex flex-wrap gap-1.5">
              {pdfActions.map((act) => {
                const Icon = act.icon;
                const selected = quickDropPdfAction === act.id;
                return (
                  <button
                    key={act.id}
                    type="button"
                    onClick={() => setQuickDropPdfAction(act.id)}
                    className={`px-3 py-1.5 rounded-xl border text-xs font-semibold transition-all flex items-center gap-1.5 cursor-pointer ${
                      selected
                        ? 'border-mint-500 bg-mint-500/15 text-mint-700 dark:text-mint-300 shadow-sm'
                        : 'border-slate-200 dark:border-slate-700 bg-white/60 dark:bg-slate-800/60 text-slate-700 dark:text-slate-300 hover:border-slate-300'
                    }`}
                  >
                    <Icon className={`w-3.5 h-3.5 ${act.iconClass}`} aria-hidden="true" />
                    <span>{act.label}</span>
                  </button>
                );
              })}
            </div>
            {quickDropPdfAction === 'watermark' && (
              <p className="text-[11px] text-slate-500 dark:text-slate-400">
                {t.watermarkTextLabel}: <strong className="text-slate-700 dark:text-slate-200">{effectiveWatermarkText}</strong>
              </p>
            )}
          </div>
        )}

        {/* Video format & profile card (shown when 'video') */}
        {quickDropType === 'video' && (
          <div className="p-4 rounded-2xl border border-slate-200 dark:border-slate-800 bg-white/70 dark:bg-slate-900/50 space-y-2.5 md:col-span-2">
            <span className="text-[10px] uppercase font-bold tracking-wider text-slate-500 dark:text-slate-400 flex items-center gap-1.5">
              <Film className="w-3.5 h-3.5 text-mint-500" aria-hidden="true" />
              <span>{t.videoOutputFormatLabel}</span>
            </span>
            <div className="flex flex-wrap gap-1.5">
              {([
                { id: 'mp4_h264', label: 'MP4 (H.264)', encoder: 'libx264' },
                { id: 'mp4_h265', label: 'MP4 (H.265)', encoder: 'libx265' },
                { id: 'webm_vp9', label: 'WebM (VP9)', encoder: 'libvpx-vp9' },
                { id: 'mp4_av1', label: 'MP4 (AV1)', encoder: 'libsvtav1' },
              ] as const).map((vf) => {
                const selected = videoOptions.output_format === vf.id;
                const available =
                  !ffmpegStatus?.encoders ||
                  ffmpegStatus.encoders.length === 0 ||
                  ffmpegStatus.encoders.includes(vf.encoder);
                return (
                  <button
                    key={vf.id}
                    type="button"
                    disabled={!available}
                    title={available ? vf.label : t.videoEncoderUnavailable}
                    onClick={() => setVideoOptions({ output_format: vf.id })}
                    className={`px-3 py-1.5 rounded-xl border text-xs font-semibold transition-all ${
                      !available
                        ? 'border-slate-200/60 dark:border-slate-800/60 text-slate-400 opacity-45 cursor-not-allowed'
                        : selected
                        ? 'border-mint-500 bg-mint-500/15 text-mint-700 dark:text-mint-300 shadow-sm cursor-pointer'
                        : 'border-slate-200 dark:border-slate-700 bg-white/60 dark:bg-slate-800/60 text-slate-700 dark:text-slate-300 hover:border-slate-300 cursor-pointer'
                    }`}
                  >
                    {vf.label}
                  </button>
                );
              })}
            </div>
            <span className="text-[10px] uppercase font-bold tracking-wider text-slate-500 dark:text-slate-400 flex items-center gap-1.5 pt-1">
              <span>{t.quickDropVideoProfileLabel}</span>
            </span>
            <div className="flex flex-wrap gap-1.5">
              {([
                { id: 'high', label: t.videoProfileHigh },
                { id: 'balanced', label: t.videoProfileBalanced },
                { id: 'compact', label: t.videoProfileCompact },
              ] as const).map((vp) => {
                const selected = quickDropVideoProfile === vp.id;
                return (
                  <button
                    key={vp.id}
                    type="button"
                    onClick={() => setQuickDropVideoProfile(vp.id)}
                    className={`px-3 py-1.5 rounded-xl border text-xs font-semibold transition-all cursor-pointer ${
                      selected
                        ? 'border-mint-500 bg-mint-500/15 text-mint-700 dark:text-mint-300 shadow-sm'
                        : 'border-slate-200 dark:border-slate-700 bg-white/60 dark:bg-slate-800/60 text-slate-700 dark:text-slate-300 hover:border-slate-300'
                    }`}
                  >
                    {vp.label}
                  </button>
                );
              })}
            </div>
          </div>
        )}
      </div>

      {/* Compact destination bar */}
      <div className="flex flex-wrap items-center justify-between gap-2 px-4 py-3 rounded-2xl border border-slate-200 dark:border-slate-800 bg-white/70 dark:bg-slate-900/50 text-xs">
        <span className="font-bold text-slate-600 dark:text-slate-300 flex items-center gap-1.5">
          <Folder className="w-3.5 h-3.5 text-mint-500" aria-hidden="true" />
          <span>{t.quickDropDestinationLabel}</span>
        </span>
        <div className="flex items-center gap-1.5 flex-wrap">
          <button
            type="button"
            onClick={() => setDestinationConfig({ mode: 'FileMintSubfolder' })}
            className={`px-2.5 py-1 rounded-lg border text-[11px] font-semibold cursor-pointer ${
              destinationConfig.mode === 'FileMintSubfolder'
                ? 'border-mint-500 bg-mint-500/15 text-mint-700 dark:text-mint-300'
                : 'border-slate-200 dark:border-slate-700 text-slate-600 dark:text-slate-400'
            }`}
          >
            {t.quickDropDestSubfolder}
          </button>
          <button
            type="button"
            onClick={() => setDestinationConfig({ mode: 'SameAsOriginal' })}
            className={`px-2.5 py-1 rounded-lg border text-[11px] font-semibold cursor-pointer ${
              destinationConfig.mode === 'SameAsOriginal'
                ? 'border-mint-500 bg-mint-500/15 text-mint-700 dark:text-mint-300'
                : 'border-slate-200 dark:border-slate-700 text-slate-600 dark:text-slate-400'
            }`}
          >
            {t.quickDropDestSameFolder}
          </button>
          <button
            type="button"
            onClick={handleChooseCustomFolder}
            className={`px-2.5 py-1 rounded-lg border text-[11px] font-semibold cursor-pointer ${
              isCustomDest
                ? 'border-mint-500 bg-mint-500/15 text-mint-700 dark:text-mint-300'
                : 'border-slate-200 dark:border-slate-700 text-slate-600 dark:text-slate-400'
            }`}
          >
            {t.quickDropDestCustom}
          </button>
        </div>
      </div>

      {/* Running progress bar */}
      {quickDropRunning && (
        <div className="p-4 rounded-2xl border border-mint-500/30 bg-mint-500/5 space-y-2">
          <div className="flex items-center justify-between text-xs font-semibold">
            <span className="flex items-center gap-2 text-slate-800 dark:text-slate-100">
              <Loader2 className="w-4 h-4 animate-spin text-mint-500" aria-hidden="true" />
              <span>{t.quickDropRunningLabel}</span>
            </span>
            <span className="font-mono text-mint-600 dark:text-mint-400">
              {batchProgress?.current_index ?? 0} / {batchProgress?.total_items ?? quickDropFiles.length}
            </span>
          </div>
          <div className="h-2 rounded-full bg-slate-200 dark:bg-slate-800 overflow-hidden">
            <div
              className="h-full bg-mint-500 transition-all duration-200"
              style={{ width: `${progressPct}%` }}
            />
          </div>
        </div>
      )}

      {/* Inline completion summary */}
      {!quickDropRunning && quickDropLastSummary && (
        <div className="p-4 rounded-2xl border border-emerald-500/30 bg-emerald-500/10 flex flex-wrap items-center justify-between gap-3">
          <div className="flex items-center gap-2.5 text-xs">
            <CheckCircle2 className="w-5 h-5 text-emerald-500 shrink-0" aria-hidden="true" />
            <div>
              <span className="font-bold text-slate-800 dark:text-slate-100 block">
                {t.quickDropCompletedTitle}
              </span>
              <span className="text-[11px] text-slate-600 dark:text-slate-300 font-mono">
                {quickDropLastSummary.success_count} / {quickDropLastSummary.total_items}
                {quickDropLastSummary.total_saved_bytes > 0 &&
                  ` • -${formatFileSize(quickDropLastSummary.total_saved_bytes, language)}`}
              </span>
            </div>
          </div>
          <button
            type="button"
            onClick={handleOpenOutputFolder}
            className="inline-flex items-center gap-1.5 px-3 py-1.5 rounded-xl bg-emerald-500 hover:bg-emerald-600 text-slate-950 font-semibold text-xs cursor-pointer"
          >
            <FolderOpen className="w-3.5 h-3.5" aria-hidden="true" />
            <span>{t.quickDropOpenFolder}</span>
          </button>
        </div>
      )}

      {/* Queued files + Launch button */}
      {quickDropFiles.length > 0 ? (
        <div className="rounded-2xl border border-slate-200 dark:border-slate-800 bg-white/70 dark:bg-slate-900/50 overflow-hidden">
          <div className="flex items-center justify-between px-4 py-2.5 border-b border-slate-200 dark:border-slate-800 text-xs">
            <span className="font-bold text-slate-700 dark:text-slate-200">
              {quickDropFiles.length}{' '}
              {quickDropFiles.length > 1 ? t.fileCountPlural : t.fileCountSingle}
            </span>
            <button
              type="button"
              onClick={clearQuickDropFiles}
              className="inline-flex items-center gap-1 text-[11px] font-semibold text-slate-500 hover:text-rose-500 cursor-pointer"
            >
              <Trash2 className="w-3.5 h-3.5" aria-hidden="true" />
              <span>{t.quickDropClearList}</span>
            </button>
          </div>
          <ul className="max-h-52 overflow-y-auto divide-y divide-slate-100 dark:divide-slate-800/80">
            {quickDropFiles.map((file) => (
              <li
                key={file.path}
                className="flex items-center justify-between gap-3 px-4 py-2 text-xs"
              >
                <div className="flex items-center gap-2 min-w-0">
                  {file.fileType === 'image' ? (
                    <ImageIcon className="w-3.5 h-3.5 text-blue-500 shrink-0" aria-hidden="true" />
                  ) : file.fileType === 'video' ? (
                    <Film className="w-3.5 h-3.5 text-mint-500 shrink-0" aria-hidden="true" />
                  ) : (
                    <FileText className="w-3.5 h-3.5 text-red-500 shrink-0" aria-hidden="true" />
                  )}
                  <span className="truncate font-medium text-slate-800 dark:text-slate-200">
                    {file.name}
                  </span>
                </div>
                <div className="flex items-center gap-2 shrink-0">
                  <span className="font-mono text-[11px] text-slate-500 dark:text-slate-400">
                    {formatFileSize(file.sizeBytes, language)}
                  </span>
                  <button
                    type="button"
                    onClick={() => removeQuickDropFile(file.path)}
                    aria-label={file.name}
                    className="p-1 rounded-lg text-slate-400 hover:text-rose-500 hover:bg-rose-500/10 cursor-pointer"
                  >
                    <X className="w-3.5 h-3.5" aria-hidden="true" />
                  </button>
                </div>
              </li>
            ))}
          </ul>
          {!quickDropAutoStart && (
            <div className="p-3 border-t border-slate-200 dark:border-slate-800">
              <button
                type="button"
                disabled={quickDropRunning}
                onClick={executeQuickDrop}
                className="w-full py-2.5 px-4 rounded-xl bg-mint-500 hover:bg-mint-600 disabled:opacity-50 text-slate-950 font-bold text-xs shadow-md shadow-mint-500/20 flex items-center justify-center gap-2 cursor-pointer"
              >
                <Play className="w-4 h-4 fill-slate-950" aria-hidden="true" />
                <span>
                  {t.quickDropLaunchButton} {quickDropFiles.length}{' '}
                  {quickDropFiles.length > 1 ? t.fileCountPlural : t.fileCountSingle}
                </span>
              </button>
            </div>
          )}
        </div>
      ) : (
        !quickDropLastSummary && (
          <p className="text-center text-xs text-slate-500 dark:text-slate-400 py-2">
            {t.quickDropEmptyQueueHint}
          </p>
        )
      )}
    </div>
  );
};
