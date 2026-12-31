// @vitest-environment jsdom
import { describe, it, expect, vi, afterEach, beforeEach } from 'vitest';
import { render, screen, cleanup, fireEvent } from '@testing-library/react';
import '@testing-library/jest-dom/vitest';

vi.mock('pdfjs-dist', () => ({
  GlobalWorkerOptions: { workerSrc: '' },
  getDocument: vi.fn(),
}));

vi.mock('pdfjs-dist/build/pdf.worker.mjs?url', () => ({
  default: '',
}));

vi.mock('@tauri-apps/api/core', () => ({
  invoke: vi.fn(),
}));

import { VideoConfigPanel } from './VideoConfigPanel';
import { useFileMintStore } from '../../store/useFileMintStore';
import { translations } from '../../i18n/translations';

describe('VideoConfigPanel UI & store flows', () => {
  beforeEach(() => {
    useFileMintStore.setState({
      language: 'fr',
      t: translations.fr,
      ffmpegStatus: {
        available: true,
        ffmpeg_path: '/usr/bin/ffmpeg',
        ffprobe_path: '/usr/bin/ffprobe',
        version: '7.1.1',
        source: 'path',
      },
      videoOptions: {
        output_format: 'mp4_h264',
        profile: 'balanced',
        max_resolution: 'original',
        strip_audio: false,
        strip_metadata: true,
      },
    });
  });

  afterEach(() => {
    cleanup();
  });

  it('switches MP4 profile, resolution, and audio/metadata checkboxes', () => {
    render(<VideoConfigPanel />);

    fireEvent.click(screen.getByRole('button', { name: /MP4 \(H\.265\)/i }));
    expect(useFileMintStore.getState().videoOptions.output_format).toBe('mp4_h265');

    fireEvent.click(screen.getByRole('button', { name: /WebM \(VP9\)/i }));
    expect(useFileMintStore.getState().videoOptions.output_format).toBe('webm_vp9');

    fireEvent.click(screen.getByRole('button', { name: new RegExp(translations.fr.videoProfileCompact) }));
    expect(useFileMintStore.getState().videoOptions.profile).toBe('compact');

    fireEvent.click(screen.getByRole('button', { name: '720p' }));
    expect(useFileMintStore.getState().videoOptions.max_resolution).toBe('p720');

    fireEvent.click(screen.getByLabelText(translations.fr.videoStripAudio));
    expect(useFileMintStore.getState().videoOptions.strip_audio).toBe(true);

    fireEvent.click(screen.getByLabelText(translations.fr.videoStripMetadata));
    expect(useFileMintStore.getState().videoOptions.strip_metadata).toBe(false);
  });

  it('displays FFmpeg missing notice and install link when unavailable', () => {
    useFileMintStore.setState({
      ffmpegStatus: {
        available: false,
        ffmpeg_path: null,
        ffprobe_path: null,
        version: null,
        source: null,
      },
    });

    render(<VideoConfigPanel />);
    expect(screen.getByText(translations.fr.videoFfmpegMissingTitle)).toBeInTheDocument();
    expect(
      screen.getByRole('link', { name: new RegExp(translations.fr.videoFfmpegInstallLink) })
    ).toHaveAttribute('href', 'https://ffmpeg.org/download.html');
  });

  it('disables output formats whose encoder is absent from FFmpeg', () => {
    useFileMintStore.setState({
      ffmpegStatus: {
        available: true,
        ffmpeg_path: '/usr/bin/ffmpeg',
        ffprobe_path: '/usr/bin/ffprobe',
        version: '7.1.1',
        source: 'path',
        encoders: ['libx264', 'libx265'],
      },
    });

    render(<VideoConfigPanel />);
    expect(screen.getByRole('button', { name: /MP4 \(H\.264\)/i })).toBeEnabled();
    expect(screen.getByRole('button', { name: /MP4 \(H\.265\)/i })).toBeEnabled();
    expect(screen.getByRole('button', { name: /WebM \(VP9\)/i })).toBeDisabled();
    expect(screen.getByRole('button', { name: /MP4 \(AV1\)/i })).toBeDisabled();
  });

  it('disables the settings sidebar while the active video is being processed', () => {
    useFileMintStore.setState({
      files: [
        {
          path: '/tmp/holiday.mp4',
          name: 'holiday.mp4',
          sizeBytes: 40_000_000,
          fileType: 'video',
          format: 'MP4',
        },
      ],
      activePreviewIndex: 0,
      batchRunning: true,
      batchProgress: {
        current_index: 0,
        total_items: 1,
        current_file: 'holiday.mp4',
        success: true,
        error_message: null,
        saved_bytes: 0,
        file_progress: 0.42,
      },
    });

    render(<VideoConfigPanel />);
    expect(screen.getByRole('button', { name: /MP4 \(H\.264\)/i })).toBeDisabled();
    expect(screen.getByLabelText(translations.fr.videoStripAudio)).toBeDisabled();
    expect(screen.getByRole('button', { name: '720p' })).toBeDisabled();
  });
});
