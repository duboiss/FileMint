import type { FfmpegStatus, VideoOutputFormat } from '../types';

export const videoFormats = [
  { id: 'mp4_h264', label: 'MP4 (H.264)', encoder: 'libx264' },
  { id: 'mp4_h265', label: 'MP4 (H.265)', encoder: 'libx265' },
  { id: 'webm_vp9', label: 'WebM (VP9)', encoder: 'libvpx-vp9' },
  { id: 'mp4_av1', label: 'MP4 (AV1)', encoder: 'libsvtav1' },
] as const satisfies ReadonlyArray<{ id: VideoOutputFormat; label: string; encoder: string }>;

export function hasVideoEncoder(status: FfmpegStatus | null, format: VideoOutputFormat) {
  const encoders = status?.encoders;
  if (!encoders?.length) return true;
  return videoFormats.some(({ id, encoder }) => id === format && encoders.includes(encoder));
}
