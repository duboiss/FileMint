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

  // Never show the previous file's poster while the next probe is pending.
  const current = probe && probe.path === path && probe.status === status ? probe : null;
  return {
    info: current?.info ?? null,
    loading: Boolean(path && native && status?.available !== false && !current),
    missing: status?.available === false,
  };
}
