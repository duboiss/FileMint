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
});
