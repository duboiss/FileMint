import { getActiveFileProgress, useFileMintStore } from '../../store/useFileMintStore';
import type { VideoInfo, VideoOutputFormat } from '../../types';
import { ExternalLink, Loader2, StopCircle, Video } from '../icons';
import { fileSize } from '../results/fileSize';
import { useVideoInfo } from './useVideoInfo';
import './preview.css';
import './stage.css';

const formatBadge: Record<VideoOutputFormat, string> = {
  mp4_h264: 'MP4 · H.264',
  mp4_h265: 'MP4 · H.265',
  webm_vp9: 'WebM · VP9',
  mp4_av1: 'MP4 · AV1',
};

function formatDuration(seconds: number) {
  if (!seconds || seconds <= 0) return '—';
  const total = Math.round(seconds);
  const hours = Math.floor(total / 3600);
  const minutes = Math.floor(total % 3600 / 60);
  const prefix = hours ? `${hours}:${String(minutes).padStart(2, '0')}` : minutes;
  return `${prefix}:${String(total % 60).padStart(2, '0')}`;
}

function VideoMetadata({ info }: { info: VideoInfo }) {
  const t = useFileMintStore((state) => state.t);
  const language = useFileMintStore((state) => state.language);
  const fps = info.fps?.toLocaleString(language, { maximumFractionDigits: 2 });
  const details = [
    [t.videoDurationLabel, formatDuration(info.duration_secs)],
    [t.videoResolutionLabel, info.width > 0 && info.height > 0 ? `${info.width} × ${info.height}` : '—'],
    [t.videoCodecLabel, info.codec + (fps ? ` · ${fps} fps` : '')],
    [t.videoAudioLabel, info.has_audio ? t.videoAudioYes : t.videoAudioNo],
  ];

  return (
    <dl className="grid shrink-0 grid-cols-2 gap-3 px-6 py-4 tabular-nums @min-[540px]:grid-cols-[1fr_1.2fr_1.6fr_1fr]">
      {details.map(([label, value]) => (
        <div key={label} className="min-w-0">
          <dt className="truncate text-(--fm-muted)">{label}</dt>
          <dd className="mt-0.5 truncate text-[13px] font-semibold" title={value}>{value}</dd>
        </div>
      ))}
    </dl>
  );
}

function VideoProgress({ fraction }: { fraction: number }) {
  const t = useFileMintStore((state) => state.t);
  const cancelBatch = useFileMintStore((state) => state.cancelBatch);
  const percent = Math.min(99, Math.max(0, Math.round(fraction * 100)));

  return (
    <div className="mx-6 mb-4 shrink-0 rounded-xl border border-(--fm-line) bg-(--fm-panel) px-4 py-3">
      <div className="mb-2 flex items-center gap-2 font-semibold">
        <Loader2 className="size-4 shrink-0 animate-spin text-(--fm-accent)" aria-hidden="true" />
        <span className="truncate">{t.processingTitle}</span>
        <strong className="text-(--fm-accent) tabular-nums">{percent}%</strong>
        <button
          type="button" onClick={() => void cancelBatch('video')}
          className="ml-auto flex shrink-0 items-center gap-1.5 rounded-lg px-2 py-1 text-(--fm-sub) hover:bg-(--fm-hover) hover:text-(--fm-text)"
        >
          <StopCircle size={15} aria-hidden="true" />{t.cancelBatch}
        </button>
      </div>
      <div
        role="progressbar" aria-label={t.progressLabel} aria-valuenow={percent} aria-valuemin={0} aria-valuemax={100}
        className="h-2 overflow-hidden rounded-full bg-(--fm-line)"
      >
        <div className="h-full rounded-full bg-(--fm-accent) transition-[width] duration-200" style={{ width: `${percent}%` }} />
      </div>
    </div>
  );
}

export function VideoPreview() {
  const {
    files, activePreviewIndex, videoOptions, batchRunning, runningBatchTypes,
    batchProgress, fileProgressMap, language, t,
  } = useFileMintStore();
  const file = files[activePreviewIndex];
  const { info, loading, missing } = useVideoInfo(file?.fileType === 'video' ? file.path : undefined);
  if (file?.fileType !== 'video') return null;

  const progress = getActiveFileProgress(file, batchRunning, runningBatchTypes, batchProgress, fileProgressMap);

  return (
    <div className="fm-preview flex-1">
      <div className="fm-preview-toolbar">
        <div className="fm-preview-heading">
          <h3 title={file.path}>{file.name}</h3>
          <span className="text-(--fm-muted) tabular-nums">{fileSize(file.sizeBytes, language)}</span>
        </div>
        <span className="fm-preview-tag" title={t.videoOutputFormatLabel}>
          <Video size={15} aria-hidden="true" />{formatBadge[videoOptions.output_format]}
        </span>
      </div>
      <div className="fm-preview-stage" aria-busy={loading}>
        {loading ? (
          <div role="status" className="flex items-center gap-2 text-(--fm-sub)">
            <Loader2 className="size-4 animate-spin text-(--fm-accent)" aria-hidden="true" />{t.videoLoadingInfo}
          </div>
        ) : info?.thumbnail_data_url ? (
          <img src={info.thumbnail_data_url} alt={file.name} draggable={false}
            className="max-h-full max-w-full rounded-xl object-contain ring-1 ring-(--fm-line)" />
        ) : (
          <div className="flex flex-col items-center gap-3 text-(--fm-muted)">
            <Video className="size-16" aria-hidden="true" />
            {missing ? (
              <a href="https://ffmpeg.org/download.html" target="_blank" rel="noreferrer"
                className="inline-flex items-center gap-1 font-semibold text-(--fm-accent) hover:underline">
                {t.videoFfmpegInstallLink}<ExternalLink size={14} aria-hidden="true" />
              </a>
            ) : t.previewUnavailable}
          </div>
        )}
      </div>
      {info && <VideoMetadata info={info} />}
      {progress && <VideoProgress fraction={progress.file_progress ?? 0} />}
    </div>
  );
}
