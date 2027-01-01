// @vitest-environment jsdom
import { act, cleanup, fireEvent, render, screen } from '@testing-library/react';
import '@testing-library/jest-dom/vitest';
import { invoke } from '@tauri-apps/api/core';
import { afterEach, beforeEach, describe, expect, it, vi } from 'vitest';
import { translations } from '../../i18n/translations';
import { useFileMintStore as store } from '../../store/useFileMintStore';
import type { FileItem, VideoInfo } from '../../types';
import { VideoPreview } from './VideoPreview';

vi.mock('@tauri-apps/api/core', () => ({ invoke: vi.fn() }));

const file: FileItem = {
  path: '/video/Alps.mp4', name: 'Alps.mp4', fileType: 'video', format: 'MP4', sizeBytes: 40 * 1024 ** 2,
};
const info: VideoInfo = {
  path: file.path, duration_secs: 3723, width: 1920, height: 1080, codec: 'H264', fps: 29.97,
  has_audio: true, file_size_bytes: file.sizeBytes, thumbnail_data_url: '/Alps.jpg',
};
const status = {
  available: true, ffmpeg_path: '/usr/bin/ffmpeg', ffprobe_path: '/usr/bin/ffprobe', version: '7.1', source: 'path',
};
const t = translations.fr;

beforeEach(() => {
  vi.stubGlobal('__TAURI_INTERNALS__', { ipc: vi.fn() });
  store.setState({
    ...store.getInitialState(), language: 'fr', t, files: [file], activePreviewIndex: 0, ffmpegStatus: status,
  });
});

afterEach(() => {
  cleanup();
  vi.unstubAllGlobals();
  vi.resetAllMocks();
});

describe('Studio video preview', () => {
  it('shows the source poster and metadata independently of the output codec', async () => {
    vi.mocked(invoke).mockResolvedValueOnce(info);
    render(<VideoPreview />);
    expect(screen.getByText(t.videoLoadingInfo)).toBeInTheDocument();
    expect(invoke).toHaveBeenCalledWith('get_video_info', { path: file.path });
    expect(await screen.findByAltText(file.name)).toHaveAttribute('src', info.thumbnail_data_url);
    expect(screen.getByText('40,00 Mo')).toBeVisible();
    expect(screen.getByText('1:02:03')).toBeVisible();
    expect(screen.getByText('1920 × 1080')).toBeVisible();
    expect(screen.getByText('H264 · 29,97 fps')).toBeVisible();
    expect(screen.getByText(t.videoAudioYes)).toBeVisible();
    act(() => store.getState().setVideoOptions({ output_format: 'webm_vp9' }));
    expect(screen.getByText('WebM · VP9')).toBeVisible();
    expect(invoke).toHaveBeenCalledTimes(1);
  });

  it('ignores a late result after selecting another video', async () => {
    let finish!: (info: VideoInfo) => void;
    const first = new Promise<VideoInfo>((resolve) => { finish = resolve; });
    const next = { ...file, path: '/video/MountainPass.mp4', name: 'MountainPass.mp4' };
    vi.mocked(invoke).mockReturnValueOnce(first).mockResolvedValueOnce({
      ...info, path: next.path, has_audio: false, thumbnail_data_url: '/MountainPass.jpg',
    });
    store.setState({ files: [file, next] });
    render(<VideoPreview />);
    act(() => store.setState({ activePreviewIndex: 1 }));
    expect(await screen.findByAltText(next.name)).toHaveAttribute('src', '/MountainPass.jpg');
    await act(async () => { finish(info); await first; });
    expect(screen.getByAltText(next.name)).toHaveAttribute('src', '/MountainPass.jpg');
    expect(screen.getByText(t.videoAudioNo)).toBeVisible();
  });

  it('skips probing when FFmpeg is unavailable and handles failure after a recheck', async () => {
    store.setState({ ffmpegStatus: { ...status, available: false } });
    render(<VideoPreview />);
    expect(invoke).not.toHaveBeenCalled();
    expect(screen.getByRole('link', { name: t.videoFfmpegInstallLink }))
      .toHaveAttribute('href', 'https://ffmpeg.org/download.html');
    vi.mocked(invoke).mockRejectedValueOnce(new Error('Unreadable file'));
    act(() => store.setState({ ffmpegStatus: status }));
    expect(await screen.findByText(t.previewUnavailable)).toBeVisible();
    expect(screen.queryByText(t.videoLoadingInfo)).toBeNull();
    expect(screen.queryByRole('link')).toBeNull();
  });

  it('isolates concurrent progress and cancels only the video batch', () => {
    const cancelBatch = vi.fn();
    const progress = {
      current_index: 0, total_items: 1, current_file: file.name, success: true,
      error_message: null, saved_bytes: 0, file_progress: 0.42,
    };
    store.setState({
      batchRunning: true, runningBatchTypes: { image: true, video: true }, cancelBatch,
      batchProgress: { ...progress, current_file: 'Alps.jpg', file_progress: 0.8 },
      fileProgressMap: { [file.name]: progress }, ffmpegStatus: null,
    });
    render(<VideoPreview />);
    const bar = screen.getByRole('progressbar', { name: t.progressLabel });
    expect(bar).toHaveAttribute('aria-valuenow', '42');
    act(() => store.setState({ fileProgressMap: { [file.name]: { ...progress, file_progress: 1 } } }));
    expect(bar).toHaveAttribute('aria-valuenow', '99');
    fireEvent.click(screen.getByRole('button', { name: t.cancelBatch }));
    expect(cancelBatch).toHaveBeenCalledWith('video');
    act(() => store.setState({ runningBatchTypes: { image: true } }));
    expect(screen.queryByRole('progressbar')).toBeNull();
  });
});
