import { useEffect } from 'react';
import { getActiveFileProgress, useFileMintStore } from '../../store/useFileMintStore';
import { hasVideoEncoder, videoFormats } from '../../store/videoFormats';
import type { VideoMaxResolution, VideoOutputFormat, VideoProfile } from '../../types';
import { AlertTriangle, ExternalLink, Info } from '../icons';
import { ConfigPanel } from './ConfigPanel';
import { CheckOption, Segments } from './Controls';

// Keep the profile hints in sync with build_video_ffmpeg_args in video_processor.rs.
const codecs = {
  mp4_h264: { video: 'H.264', audio: 'AAC', crf: { high: 23, balanced: 26, compact: 30 } },
  mp4_h265: { video: 'HEVC / hvc1', audio: 'AAC', crf: { high: 26, balanced: 29, compact: 33 } },
  webm_vp9: { video: 'VP9', audio: 'Opus', crf: { high: 31, balanced: 35, compact: 40 } },
  mp4_av1: { video: 'SVT-AV1', audio: 'AAC', crf: { high: 30, balanced: 34, compact: 39 } },
} satisfies Record<VideoOutputFormat, { video: string; audio: string; crf: Record<VideoProfile, number> }>;

function FfmpegNotice() {
  const { ffmpegStatus, ffmpegChecking, checkFfmpegAvailability, setSettingsOpen, t } = useFileMintStore();

  useEffect(() => {
    if (!ffmpegStatus && !ffmpegChecking) void checkFfmpegAvailability();
  }, [ffmpegStatus, ffmpegChecking, checkFfmpegAvailability]);

  if (!ffmpegStatus || ffmpegStatus.available) return <p className="fm-note">{t.videoSubtitle}</p>;

  return (
    <div role="status" className="space-y-2 rounded-xl bg-amber-500/10 p-3 text-xs text-amber-800 dark:text-amber-200">
      <strong className="flex items-center gap-2">
        <AlertTriangle size={16} aria-hidden="true" />{t.videoFfmpegMissingTitle}
      </strong>
      <p>{t.videoFfmpegMissingDesc}</p>
      <div className="flex flex-wrap items-center gap-3 font-semibold">
        <a href="https://ffmpeg.org/download.html" target="_blank" rel="noreferrer"
          className="inline-flex items-center gap-1 hover:underline">
          {t.videoFfmpegInstallLink}<ExternalLink size={14} aria-hidden="true" />
        </a>
        <button type="button" className="hover:underline" onClick={() => setSettingsOpen(true)}>
          {t.settingsTooltip}
        </button>
      </div>
    </div>
  );
}

function VideoFormats() {
  const { videoOptions, setVideoOptions, ffmpegStatus, t } = useFileMintStore();
  const descriptions = {
    mp4_h264: t.videoFormatH264Desc, mp4_h265: t.videoFormatH265Desc,
    webm_vp9: t.videoFormatVp9Desc, mp4_av1: t.videoFormatAv1Desc,
  };

  return (
    <div className="fm-config-format space-y-2">
      <h3 className="fm-label">{t.videoOutputFormatLabel}</h3>
      <div role="group" aria-label={t.videoOutputFormatLabel} className="grid grid-cols-2 gap-1.5">
        {videoFormats.map(({ id, label }) => {
          const available = hasVideoEncoder(ffmpegStatus, id);
          const help = available ? descriptions[id] : t.videoEncoderUnavailable;
          return (
            <button
              key={id} type="button" className="fm-option text-left" title={help}
              disabled={!available} aria-pressed={id === videoOptions.output_format}
              onClick={() => setVideoOptions({ output_format: id })}
            >
              <span className="block px-1.5 py-1">
                {label}
                <span className="fm-note mt-0.5 block">{help}</span>
              </span>
            </button>
          );
        })}
      </div>
    </div>
  );
}

export function VideoConfigPanel() {
  const {
    files, activePreviewIndex, videoOptions, setVideoOptions, batchRunning,
    runningBatchTypes, batchProgress, fileProgressMap, t,
  } = useFileMintStore();
  const progress = getActiveFileProgress(
    files[activePreviewIndex], batchRunning, runningBatchTypes, batchProgress, fileProgressMap,
  );
  const { output_format: format, profile, max_resolution: resolution, strip_audio, strip_metadata } = videoOptions;
  const { crf, video, audio } = codecs[format];
  const profiles = [
    { value: 'high', label: t.videoProfileHigh, title: t.videoProfileHighDesc.replace('{crf}', String(crf.high)) },
    { value: 'balanced', label: t.videoProfileBalanced, title: t.videoProfileBalancedDesc.replace('{crf}', String(crf.balanced)) },
    { value: 'compact', label: t.videoProfileCompact, title: t.videoProfileCompactDesc.replace('{crf}', String(crf.compact)) },
  ] as const;

  return (
    <fieldset disabled={Boolean(progress)} className="flex min-h-0 min-w-0 flex-1 flex-col disabled:[&_label]:opacity-50">
      <ConfigPanel title={t.videoTitle} onReset={() => setVideoOptions(useFileMintStore.getInitialState().videoOptions)}>
        <FfmpegNotice />
        <VideoFormats />
        <div className="fm-config-quality space-y-2">
          <h3 className="fm-label">{t.videoProfileLabel}</h3>
          <Segments<VideoProfile> label={t.videoProfileLabel} options={profiles} value={profile}
            onChange={(profile) => setVideoOptions({ profile })} />
          <p className="fm-note" aria-live="polite">{profiles.find((item) => item.value === profile)?.title}</p>
        </div>
        <div className="fm-section space-y-2">
          <h3 className="fm-label">{t.videoMaxResolutionLabel}</h3>
          <Segments<VideoMaxResolution>
            label={t.videoMaxResolutionLabel} value={resolution}
            options={[
              { value: 'original', label: t.videoResOriginal },
              { value: 'p1080', label: '1080p' },
              { value: 'p720', label: '720p' },
              { value: 'p480', label: '480p' },
            ]}
            onChange={(max_resolution) => setVideoOptions({ max_resolution })}
          />
        </div>
        <div className="fm-section space-y-3">
          <CheckOption label={t.videoStripAudio} checked={strip_audio} onChange={(strip_audio) => setVideoOptions({ strip_audio })} />
          <CheckOption label={t.videoStripMetadata} checked={strip_metadata} onChange={(strip_metadata) => setVideoOptions({ strip_metadata })} />
        </div>
        <p className="fm-section fm-note flex gap-2">
          <Info size={16} className="text-(--fm-accent)" aria-hidden="true" />
          <span>
            <strong className="mb-1 block text-(--fm-text)">
              {format === 'webm_vp9' ? 'WebM' : 'MP4'} ({video}{!strip_audio && ' + ' + audio})
            </strong>
            {t.videoNoEstimateNote}
          </span>
        </p>
      </ConfigPanel>
    </fieldset>
  );
}
