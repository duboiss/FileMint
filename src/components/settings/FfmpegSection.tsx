import React, { useState } from 'react';
import { open as openDialog } from '@tauri-apps/plugin-dialog';
import {
  CheckCircle2,
  AlertCircle,
  FolderOpen,
  RefreshCw,
  ExternalLink,
  Film,
  X,
  Copy,
  Check,
} from 'lucide-react';
import { useFileMintStore, isTauriEnv } from '../../store/useFileMintStore';

export const FfmpegSection: React.FC = () => {
  const {
    ffmpegPath,
    ffmpegStatus,
    ffmpegChecking,
    setFfmpegPath,
    checkFfmpegAvailability,
    t,
  } = useFileMintStore();

  const [draftPath, setDraftPath] = useState(ffmpegPath);
  const [copiedCmd, setCopiedCmd] = useState<string | null>(null);

  const handleBrowse = async () => {
    if (!isTauriEnv()) return;
    try {
      const selected = await openDialog({
        multiple: false,
        directory: false,
      });
      if (selected && typeof selected === 'string') {
        setDraftPath(selected);
        await setFfmpegPath(selected);
      }
    } catch {
      // User cancelled or dialog error
    }
  };

  const handleApplyPath = async () => {
    await setFfmpegPath(draftPath);
  };

  const handleClearPath = async () => {
    setDraftPath('');
    await setFfmpegPath('');
  };

  const handleRecheck = async () => {
    await checkFfmpegAvailability(draftPath.trim() || undefined);
  };

  const handleCopyCommand = async (cmd: string) => {
    try {
      await navigator.clipboard.writeText(cmd);
      setCopiedCmd(cmd);
      setTimeout(() => setCopiedCmd(null), 2000);
    } catch {
      // Clipboard API unavailable
    }
  };

  const isAvailable = Boolean(ffmpegStatus?.available);
  const installCommands = [
    { label: 'Windows', cmd: 'winget install Gyan.FFmpeg' },
    { label: 'macOS', cmd: 'brew install ffmpeg' },
    { label: 'Linux', cmd: 'sudo apt install ffmpeg' },
  ];

  return (
    <div className="space-y-1.5">
      <div className="flex items-center justify-between px-1">
        <h4 className="font-bold uppercase tracking-wider text-[10px] text-slate-400 dark:text-slate-500 flex items-center gap-1.5">
          <Film className="w-3 h-3 text-mint-500" />
          <span>{t.videoFfmpegSectionTitle}</span>
        </h4>
        <div className="flex items-center gap-1.5">
          {isAvailable ? (
            <span className="inline-flex items-center gap-1 px-2 py-0.5 rounded-full bg-emerald-500/15 text-emerald-600 dark:text-emerald-400 text-[10px] font-bold">
              <CheckCircle2 className="w-3 h-3" />
              <span>
                {t.videoFfmpegDetected}
                {ffmpegStatus?.version ? ` v${ffmpegStatus.version}` : ''}
              </span>
            </span>
          ) : (
            <span className="inline-flex items-center gap-1 px-2 py-0.5 rounded-full bg-amber-500/15 text-amber-700 dark:text-amber-300 text-[10px] font-bold">
              <AlertCircle className="w-3 h-3" />
              <span>{t.videoFfmpegNotFound}</span>
            </span>
          )}
        </div>
      </div>

      <div className="p-3 rounded-2xl border border-slate-200 dark:border-slate-800 bg-slate-50 dark:bg-slate-800/40 space-y-2.5">
        {isAvailable && ffmpegStatus?.ffmpeg_path && (
          <div className="text-[11px] font-mono text-slate-600 dark:text-slate-300 truncate bg-white/70 dark:bg-slate-900/60 px-2.5 py-1.5 rounded-xl border border-slate-200/70 dark:border-slate-700/70">
            {ffmpegStatus.ffmpeg_path}
            {ffmpegStatus.source ? ` (${ffmpegStatus.source})` : ''}
          </div>
        )}

        <div className="space-y-1">
          <label
            htmlFor="ffmpeg-manual-path"
            className="text-[10px] font-bold uppercase tracking-wider text-slate-500 dark:text-slate-400 block"
          >
            {t.videoFfmpegPathLabel}
          </label>
          <div className="flex items-center gap-1.5">
            <input
              id="ffmpeg-manual-path"
              type="text"
              value={draftPath}
              onChange={(e) => setDraftPath(e.target.value)}
              onBlur={handleApplyPath}
              onKeyDown={(e) => {
                if (e.key === 'Enter') {
                  void handleApplyPath();
                }
              }}
              placeholder={t.videoFfmpegPathPlaceholder}
              className="flex-1 min-w-0 px-3 py-1.5 rounded-xl border border-slate-200 dark:border-slate-700 bg-white/70 dark:bg-slate-900/60 text-slate-800 dark:text-slate-100 font-mono text-xs focus:outline-none focus:border-mint-500"
            />
            {draftPath && (
              <button
                type="button"
                onClick={handleClearPath}
                aria-label={t.close}
                className="p-1.5 rounded-xl border border-slate-200 dark:border-slate-700 hover:bg-red-50 dark:hover:bg-red-950/30 hover:text-red-500 text-slate-500 dark:text-slate-400 cursor-pointer shrink-0"
              >
                <X className="w-3.5 h-3.5" />
              </button>
            )}
            <button
              type="button"
              onClick={handleBrowse}
              className="px-2.5 py-1.5 rounded-xl border border-slate-200 dark:border-slate-700 hover:bg-slate-100 dark:hover:bg-slate-800 text-slate-700 dark:text-slate-200 text-xs font-semibold transition-colors flex items-center gap-1 cursor-pointer shrink-0"
            >
              <FolderOpen className="w-3.5 h-3.5 text-mint-500" />
              <span>{t.videoFfmpegBrowse}</span>
            </button>
            <button
              type="button"
              onClick={handleRecheck}
              disabled={ffmpegChecking}
              aria-label={t.videoFfmpegRecheck}
              title={t.videoFfmpegRecheck}
              className="px-2.5 py-1.5 rounded-xl border border-slate-200 dark:border-slate-700 hover:bg-slate-100 dark:hover:bg-slate-800 text-slate-700 dark:text-slate-200 text-xs font-semibold transition-colors flex items-center gap-1 cursor-pointer shrink-0 disabled:opacity-50"
            >
              <RefreshCw className={`w-3.5 h-3.5 ${ffmpegChecking ? 'animate-spin' : ''}`} />
              <span>{t.videoFfmpegRecheck}</span>
            </button>
          </div>
        </div>

        {!isAvailable && (
          <div className="space-y-2 pt-1 border-t border-slate-200/70 dark:border-slate-700/70">
            <p className="text-[11px] text-slate-600 dark:text-slate-400 leading-snug">
              {t.videoFfmpegMissingDesc}
            </p>
            <div className="space-y-1">
              {installCommands.map(({ label, cmd }) => (
                <div
                  key={label}
                  className="flex items-center justify-between gap-2 px-2.5 py-1 rounded-lg bg-white/80 dark:bg-slate-900/60 border border-slate-200/70 dark:border-slate-700/60"
                >
                  <div className="flex items-center gap-2 min-w-0">
                    <span className="text-[10px] font-bold text-slate-500 dark:text-slate-400 w-14 shrink-0">
                      {label}
                    </span>
                    <code className="text-[11px] font-mono text-slate-800 dark:text-slate-200 truncate">
                      {cmd}
                    </code>
                  </div>
                  <button
                    type="button"
                    onClick={() => handleCopyCommand(cmd)}
                    aria-label={cmd}
                    className="p-1 rounded hover:bg-slate-200 dark:hover:bg-slate-700 text-slate-500 dark:text-slate-400 cursor-pointer shrink-0"
                  >
                    {copiedCmd === cmd ? (
                      <Check className="w-3 h-3 text-emerald-500" />
                    ) : (
                      <Copy className="w-3 h-3" />
                    )}
                  </button>
                </div>
              ))}
            </div>
            <a
              href="https://ffmpeg.org/download.html"
              target="_blank"
              rel="noreferrer"
              className="inline-flex items-center gap-1 text-[11px] font-semibold text-mint-600 dark:text-mint-400 hover:underline"
            >
              <span>{t.videoFfmpegInstallLink}</span>
              <ExternalLink className="w-3 h-3" />
            </a>
          </div>
        )}
      </div>
    </div>
  );
};
