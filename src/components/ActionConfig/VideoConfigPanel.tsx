import React, { useEffect } from 'react';
import { useFileMintStore } from '../../store/useFileMintStore';
import type { VideoMaxResolution, VideoProfile } from '../../types';
import { Film, VolumeX, Eraser, Info, ExternalLink, AlertTriangle } from 'lucide-react';

export const VideoConfigPanel: React.FC = () => {
  const {
    videoOptions,
    setVideoOptions,
    ffmpegStatus,
    checkFfmpegAvailability,
    setSettingsOpen,
    t,
  } = useFileMintStore();

  useEffect(() => {
    if (!ffmpegStatus) {
      checkFfmpegAvailability();
    }
  }, [ffmpegStatus, checkFfmpegAvailability]);

  const profiles: Array<{ id: VideoProfile; title: string; desc: string }> = [
    { id: 'high', title: t.videoProfileHigh, desc: t.videoProfileHighDesc },
    { id: 'balanced', title: t.videoProfileBalanced, desc: t.videoProfileBalancedDesc },
    { id: 'compact', title: t.videoProfileCompact, desc: t.videoProfileCompactDesc },
  ];

  const resolutions: Array<{ id: VideoMaxResolution; label: string }> = [
    { id: 'original', label: t.videoResOriginal },
    { id: 'p1080', label: '1080p' },
    { id: 'p720', label: '720p' },
    { id: 'p480', label: '480p' },
  ];

  const isMissing = ffmpegStatus !== null && !ffmpegStatus.available;

  return (
    <div className="flex flex-col h-full bg-white/50 dark:bg-slate-900/40 p-5 overflow-y-auto scrollbar-stable select-none space-y-4 text-xs">
      {/* Header */}
      <div className="flex items-start gap-2.5 p-3 rounded-2xl bg-mint-500/5 dark:bg-mint-500/10 border border-mint-500/20">
        <Film className="w-4 h-4 text-mint-500 shrink-0 mt-0.5" aria-hidden="true" />
        <div>
          <h3 className="font-bold text-slate-800 dark:text-slate-100">{t.videoTitle}</h3>
          <p className="text-[11px] text-slate-500 dark:text-slate-400 mt-0.5 leading-snug">
            {t.videoSubtitle}
          </p>
        </div>
      </div>

      {/* FFmpeg missing banner */}
      {isMissing && (
        <div className="p-3.5 rounded-2xl border border-amber-500/30 bg-amber-500/10 space-y-2">
          <div className="flex items-center gap-2 font-bold text-amber-700 dark:text-amber-300">
            <AlertTriangle className="w-4 h-4 shrink-0" aria-hidden="true" />
            <span>{t.videoFfmpegMissingTitle}</span>
          </div>
          <p className="text-[11px] text-amber-800/80 dark:text-amber-200/80 leading-snug">
            {t.videoFfmpegMissingDesc}
          </p>
          <div className="flex items-center gap-2 pt-1">
            <a
              href="https://ffmpeg.org/download.html"
              target="_blank"
              rel="noreferrer"
              className="inline-flex items-center gap-1 px-2.5 py-1 rounded-lg bg-amber-500/20 hover:bg-amber-500/30 text-amber-800 dark:text-amber-200 font-semibold text-[11px]"
            >
              <ExternalLink className="w-3 h-3" aria-hidden="true" />
              <span>{t.videoFfmpegInstallLink}</span>
            </a>
            <button
              type="button"
              onClick={() => setSettingsOpen(true)}
              className="px-2.5 py-1 rounded-lg border border-amber-500/30 hover:bg-amber-500/15 text-amber-800 dark:text-amber-200 font-semibold text-[11px] cursor-pointer"
            >
              {t.settingsTooltip}
            </button>
          </div>
        </div>
      )}

      {/* Quality profiles */}
      <div className="space-y-2">
        <span className="text-[10px] uppercase font-bold tracking-wider text-slate-500 dark:text-slate-400 block px-0.5">
          {t.videoProfileLabel}
        </span>
        {profiles.map((p) => {
          const active = videoOptions.profile === p.id;
          return (
            <button
              key={p.id}
              type="button"
              onClick={() => setVideoOptions({ profile: p.id })}
              className={`w-full p-3 rounded-2xl border text-left transition-all cursor-pointer ${
                active
                  ? 'border-mint-500 bg-mint-500/10 ring-1 ring-mint-500/30'
                  : 'border-slate-200 dark:border-slate-800 bg-white/70 dark:bg-slate-800/40 hover:bg-slate-100 dark:hover:bg-slate-800'
              }`}
            >
              <span className="font-bold text-slate-800 dark:text-slate-100 block">{p.title}</span>
              <span className="text-[11px] text-slate-500 dark:text-slate-400 block mt-0.5">
                {p.desc}
              </span>
            </button>
          );
        })}
      </div>

      {/* Max resolution */}
      <div className="p-3.5 rounded-2xl bg-white/70 dark:bg-slate-800/40 border border-slate-200 dark:border-slate-800 space-y-2">
        <span className="text-[10px] uppercase font-bold tracking-wider text-slate-500 dark:text-slate-400 block">
          {t.videoMaxResolutionLabel}
        </span>
        <div className="grid grid-cols-4 gap-1.5">
          {resolutions.map((r) => {
            const active = videoOptions.max_resolution === r.id;
            return (
              <button
                key={r.id}
                type="button"
                onClick={() => setVideoOptions({ max_resolution: r.id })}
                className={`py-1.5 px-1 rounded-xl border text-[11px] font-semibold transition-all cursor-pointer ${
                  active
                    ? 'border-mint-500 bg-mint-500/15 text-mint-700 dark:text-mint-300'
                    : 'border-slate-200 dark:border-slate-700 text-slate-600 dark:text-slate-400 hover:border-slate-300'
                }`}
              >
                {r.label}
              </button>
            );
          })}
        </div>
      </div>

      {/* Options */}
      <div className="p-3.5 rounded-2xl bg-white/70 dark:bg-slate-800/40 border border-slate-200 dark:border-slate-800 space-y-2.5">
        <label className="flex items-center gap-2.5 cursor-pointer">
          <input
            type="checkbox"
            checked={videoOptions.strip_audio}
            onChange={(e) => setVideoOptions({ strip_audio: e.target.checked })}
            className="rounded accent-mint-500"
          />
          <VolumeX className="w-3.5 h-3.5 text-slate-500 dark:text-slate-400 shrink-0" aria-hidden="true" />
          <span className="text-slate-700 dark:text-slate-200 font-medium">{t.videoStripAudio}</span>
        </label>
        <label className="flex items-center gap-2.5 cursor-pointer">
          <input
            type="checkbox"
            checked={videoOptions.strip_metadata}
            onChange={(e) => setVideoOptions({ strip_metadata: e.target.checked })}
            className="rounded accent-mint-500"
          />
          <Eraser className="w-3.5 h-3.5 text-slate-500 dark:text-slate-400 shrink-0" aria-hidden="true" />
          <span className="text-slate-700 dark:text-slate-200 font-medium">{t.videoStripMetadata}</span>
        </label>
      </div>

      {/* Format & honesty note */}
      <div className="p-3 rounded-xl bg-slate-100 dark:bg-slate-800/60 text-[11px] text-slate-600 dark:text-slate-300 flex items-start gap-2 leading-snug">
        <Info className="w-4 h-4 text-mint-500 shrink-0 mt-0.5" aria-hidden="true" />
        <div className="space-y-1">
          <span className="block font-semibold">{t.videoOutputFormatHint}</span>
          <span className="block text-slate-500 dark:text-slate-400">{t.videoNoEstimateNote}</span>
        </div>
      </div>
    </div>
  );
};
