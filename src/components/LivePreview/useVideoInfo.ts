import { useEffect, useState } from 'react';
import { invoke } from '@tauri-apps/api/core';
import { isTauriEnv, useFileMintStore } from '../../store/useFileMintStore';
import type { FfmpegStatus, VideoInfo } from '../../types';

interface Probe {
  path: string;
  status: FfmpegStatus;
  info: VideoInfo | null;
}

export function useVideoInfo(path: string | undefined) {
  const status = useFileMintStore((state) => state.ffmpegStatus);
  const native = isTauriEnv();
  const [probe, setProbe] = useState<Probe | null>(null);

  useEffect(() => {
    if (!path || !native || !status?.available) return;
    let cancelled = false;
    invoke<VideoInfo>('get_video_info', { path })
      .catch(() => null)
      .then((info) => {
        if (!cancelled) setProbe({ path, status, info });
      });
    return () => { cancelled = true; };
  }, [path, native, status]);

  if (__FILEMINT_DEMO__ && !native && path?.startsWith('/demo/')) {
    return {
      info: {
        path,
        duration_secs: 42,
        width: 1920,
        height: 1080,
        codec: 'H.264',
        fps: 29.97,
        has_audio: true,
        file_size_bytes: 42_600_000,
        thumbnail_data_url: '/illustrations/road.webp',
      },
      loading: false,
      missing: false,
    };
  }

  // Never show the previous file's poster while the next probe is pending.
  const current = probe && probe.path === path && probe.status === status ? probe : null;
  return {
    info: current?.info ?? null,
    loading: Boolean(path && native && status?.available !== false && !current),
    missing: status?.available === false,
  };
}
