import React, { useEffect, useState } from 'react';
import { useFileMintStore, formatFileSize, isTauriEnv } from '../../store/useFileMintStore';
import { invoke } from '@tauri-apps/api/core';
import type { VideoInfo } from '../../types';
import { Film, Loader2, ExternalLink } from 'lucide-react';

const formatDuration = (secs: number): string => {
  if (!secs || secs <= 0) return '—';
  const total = Math.round(secs);
  const h = Math.floor(total / 3600);
  const m = Math.floor((total % 3600) / 60);
  const s = total % 60;
  if (h > 0) return `${h}:${String(m).padStart(2, '0')}:${String(s).padStart(2, '0')}`;
  return `${m}:${String(s).padStart(2, '0')}`;
};

export const VideoPreview: React.FC = () => {
  const { files, activePreviewIndex, ffmpegStatus, language, t } = useFileMintStore();
  const activeFile = files[activePreviewIndex];
  const activeFilePath = activeFile?.path;
  const activeFileType = activeFile?.fileType;

  const [info, setInfo] = useState<VideoInfo | null>(null);
  const [loading, setLoading] = useState(false);

  useEffect(() => {
    let cancelled = false;
    setInfo(null);
    if (!activeFilePath || activeFileType !== 'video' || !isTauriEnv()) return;
    if (ffmpegStatus && !ffmpegStatus.available) return;

    setLoading(true);
    invoke<VideoInfo>('get_video_info', { path: activeFilePath })
      .then((res) => {
        if (!cancelled) {
          setInfo(res);
          setLoading(false);
        }
      })
      .catch(() => {
        if (!cancelled) {
          setInfo(null);
          setLoading(false);
        }
      });

    return () => {
      cancelled = true;
    };
  }, [activeFilePath, activeFileType, ffmpegStatus]);

  if (!activeFile) return null;

  return (
    <div className="flex-1 flex flex-col bg-slate-100/50 dark:bg-slate-950/40 overflow-hidden select-none">
      {/* Toolbar */}
      <div className="min-h-12 py-1.5 px-4 sm:px-5 border-b border-slate-200 dark:border-slate-800 bg-white/70 dark:bg-slate-900/70 flex items-center justify-between gap-3 text-xs backdrop-blur-sm shrink-0">
        <div className="flex items-center gap-2 min-w-0">
          <Film className="w-4 h-4 text-mint-500 shrink-0" aria-hidden="true" />
          <span className="font-semibold text-slate-800 dark:text-slate-100 truncate">
            {activeFile.name}
          </span>
          <span className="font-mono text-[11px] text-slate-500 dark:text-slate-400 shrink-0">
            {formatFileSize(activeFile.sizeBytes, language)}
          </span>
        </div>
        <span className="px-2 py-0.5 rounded-md bg-mint-500/15 text-mint-600 dark:text-mint-400 font-mono font-bold text-[10px] shrink-0">
          MP4 · H.264
        </span>
      </div>

      {/* Body */}
      <div className="flex-1 flex flex-col items-center justify-center p-6 gap-5 overflow-y-auto">
        {loading ? (
          <div className="flex items-center gap-2 text-xs text-slate-500 dark:text-slate-400">
            <Loader2 className="w-4 h-4 animate-spin text-mint-500" aria-hidden="true" />
            <span>{t.videoLoadingInfo}</span>
          </div>
        ) : info?.thumbnail_data_url ? (
          <div className="max-w-xl w-full rounded-2xl overflow-hidden border border-slate-200 dark:border-slate-800 shadow-lg bg-slate-900">
            <img
              src={info.thumbnail_data_url}
              alt={activeFile.name}
              className="w-full h-auto max-h-[360px] object-contain mx-auto"
            />
          </div>
        ) : (
          <div className="w-32 h-32 rounded-3xl bg-slate-200/70 dark:bg-slate-800/70 flex items-center justify-center">
            <Film className="w-12 h-12 text-slate-400 dark:text-slate-500" aria-hidden="true" />
          </div>
        )}

        {/* Real probed metadata */}
        {info && (
          <div className="grid grid-cols-2 sm:grid-cols-4 gap-3 max-w-xl w-full text-xs">
            <div className="p-3 rounded-xl border border-slate-200 dark:border-slate-800 bg-white/70 dark:bg-slate-900/60">
              <span className="text-[10px] uppercase font-bold text-slate-500 dark:text-slate-400 block">
                {t.videoDurationLabel}
              </span>
              <span className="font-mono font-bold text-slate-800 dark:text-slate-100 mt-0.5 block">
                {formatDuration(info.duration_secs)}
              </span>
            </div>
            <div className="p-3 rounded-xl border border-slate-200 dark:border-slate-800 bg-white/70 dark:bg-slate-900/60">
              <span className="text-[10px] uppercase font-bold text-slate-500 dark:text-slate-400 block">
                {t.videoResolutionLabel}
              </span>
              <span className="font-mono font-bold text-slate-800 dark:text-slate-100 mt-0.5 block">
                {info.width > 0 && info.height > 0 ? `${info.width}×${info.height}` : '—'}
              </span>
            </div>
            <div className="p-3 rounded-xl border border-slate-200 dark:border-slate-800 bg-white/70 dark:bg-slate-900/60">
              <span className="text-[10px] uppercase font-bold text-slate-500 dark:text-slate-400 block">
                {t.videoCodecLabel}
              </span>
              <span className="font-mono font-bold text-slate-800 dark:text-slate-100 mt-0.5 block">
                {info.codec}
                {info.fps ? ` · ${info.fps} fps` : ''}
              </span>
            </div>
            <div className="p-3 rounded-xl border border-slate-200 dark:border-slate-800 bg-white/70 dark:bg-slate-900/60">
              <span className="text-[10px] uppercase font-bold text-slate-500 dark:text-slate-400 block">
                {t.videoAudioLabel}
              </span>
              <span className="font-semibold text-slate-800 dark:text-slate-100 mt-0.5 block">
                {info.has_audio ? t.videoAudioYes : t.videoAudioNo}
              </span>
            </div>
          </div>
        )}

        {ffmpegStatus && !ffmpegStatus.available && (
          <a
            href="https://ffmpeg.org/download.html"
            target="_blank"
            rel="noreferrer"
            className="inline-flex items-center gap-1.5 text-xs font-semibold text-mint-600 dark:text-mint-400 hover:underline"
          >
            <ExternalLink className="w-3.5 h-3.5" aria-hidden="true" />
            <span>{t.videoFfmpegInstallLink}</span>
          </a>
        )}
      </div>
    </div>
  );
};
