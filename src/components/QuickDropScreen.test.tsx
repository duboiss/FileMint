// @vitest-environment jsdom
import { describe, it, expect, vi, afterEach, beforeEach } from 'vitest';
import { render, screen, cleanup, fireEvent, act, waitFor } from '@testing-library/react';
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

vi.mock('@tauri-apps/plugin-dialog', () => ({
  open: vi.fn(),
}));

import { QuickDropScreen } from './QuickDropScreen';
import { open } from '@tauri-apps/plugin-dialog';
import { invoke } from '@tauri-apps/api/core';
import { filterQuickDropBatch } from '../store/slices/quickDropSlice';
import { useFileMintStore } from '../store/useFileMintStore';
import { translations } from '../i18n/translations';
import type { FileItem } from '../types';

const makeFile = (path: string, fileType: FileItem['fileType']): FileItem => ({
  path,
  name: path.split('/').pop() || path,
  fileType,
  format: { image: 'JPEG', pdf: 'PDF', video: 'MP4', unknown: 'TXT' }[fileType],
  sizeBytes: 100_000,
});

describe('filterQuickDropBatch', () => {
  it('auto-detects image type from first file and ignores PDFs and duplicates', () => {
    const incoming: FileItem[] = [
      makeFile('/a/photo1.jpg', 'image'),
      makeFile('/a/doc.pdf', 'pdf'),
      makeFile('/a/photo1.jpg', 'image'),
      makeFile('/a/notes.txt', 'unknown'),
      makeFile('/a/photo2.png', 'image'),
    ];
    const res = filterQuickDropBatch(incoming, [], null);
    expect(res.nextType).toBe('image');
    expect(res.accepted.map((f) => f.path)).toEqual(['/a/photo1.jpg', '/a/photo2.png']);
    expect(res.ignoredWrongTypeCount).toBe(1);
    expect(res.ignoredUnsupportedCount).toBe(1);
  });

  it('keeps locked PDF type across drops and ignores images', () => {
    const current = [makeFile('/a/first.pdf', 'pdf')];
    const incoming = [makeFile('/a/pic.jpg', 'image'), makeFile('/a/second.pdf', 'pdf')];
    const res = filterQuickDropBatch(incoming, current, 'pdf');
    expect(res.nextType).toBe('pdf');
    expect(res.accepted.map((f) => f.path)).toEqual(['/a/second.pdf']);
    expect(res.ignoredWrongTypeCount).toBe(1);
  });
});

describe('QuickDropScreen UI & store flows', () => {
  beforeEach(() => {
    useFileMintStore.setState(useFileMintStore.getInitialState());
    useFileMintStore.setState({
      screen: 'quick_drop',
      language: 'fr',
      t: translations.fr,
      quickDropFiles: [],
      quickDropType: null,
      quickDropAutoStart: false,
      quickDropImageProfileId: 'preset_web',
      quickDropPdfAction: 'Balanced',
      quickDropRunning: false,
      quickDropLastSummary: null,
      quickDropReturnScreen: 'home',
      appToast: null,
    });
  });

  afterEach(() => {
    cleanup();
    vi.clearAllMocks();
    vi.unstubAllGlobals();
  });

  it('keeps the native picker restricted to PDFs for an existing PDF queue', () => {
    vi.stubGlobal('__TAURI_INTERNALS__', { ipc: vi.fn() });
    vi.mocked(open).mockResolvedValueOnce(null);
    useFileMintStore.setState({
      quickDropType: 'pdf', quickDropFiles: [makeFile('/demo/Alps.pdf', 'pdf')],
    });
    render(<QuickDropScreen />);
    fireEvent.click(screen.getByRole('button', { name: translations.fr.quickDropAddFiles }));
    expect(open).toHaveBeenCalledWith({
      multiple: true,
      filters: [expect.objectContaining({ extensions: ['pdf'] })],
    });
  });

  it('opens the first successful output after a native batch', () => {
    vi.stubGlobal('__TAURI_INTERNALS__', { ipc: vi.fn() });
    vi.mocked(invoke).mockResolvedValueOnce(undefined);
    useFileMintStore.setState({
      quickDropLastSummary: {
        total_items: 1, success_count: 1, failure_count: 0, cancelled: false,
        total_original_bytes: 2000, total_final_bytes: 1000, total_saved_bytes: 1000,
        items: [{
          file_name: 'Alps.pdf', original_size: 2000, final_size: 1000,
          success: true, error: null, output_path: '/output/Alps.pdf',
        }],
      },
    });
    render(<QuickDropScreen />);
    fireEvent.click(screen.getByRole('button', { name: translations.fr.quickDropOpenFolder }));
    expect(invoke).toHaveBeenCalledWith('open_path_in_explorer', { path: '/output/Alps.pdf' });
  });

  it.each(['fr', 'en', 'de', 'es'] as const)('offers both file types before a drop in %s', (language) => {
    const t = translations[language];
    useFileMintStore.setState({ t, language });
    render(<QuickDropScreen />);

    expect(screen.getByRole('heading', { name: t.expressDropTitle })).toBeVisible();
    expect(screen.getByRole('group', { name: t.quickDropProfileLabel })).toBeVisible();
    expect(screen.getByRole('group', { name: t.quickDropPdfActionLabel })).toBeVisible();
    expect(screen.getByRole('button', { name: t.quickDropAddFiles })).toBeVisible();
    expect(screen.queryByRole('button', { name: t.quickDropBack })).not.toBeInTheDocument();
  });

  it('keeps the selected image profile when the list is edited or cleared', async () => {
    const t = translations.fr;
    await useFileMintStore.getState().addQuickDropFiles(['/demo/one.jpg', '/demo/two.jpg']);
    render(<QuickDropScreen />);
    expect(screen.queryByRole('group', { name: t.quickDropPdfActionLabel })).not.toBeInTheDocument();
    fireEvent.click(screen.getByRole('button', { name: t.presetQuality }));
    expect(useFileMintStore.getState().quickDropImageProfileId).toBe('preset_quality');
    fireEvent.click(screen.getByRole('button', { name: /one\.jpg/ }));
    expect(screen.queryByText('one.jpg')).not.toBeInTheDocument();
    expect(screen.getByText('two.jpg')).toBeVisible();
    fireEvent.click(screen.getByRole('button', { name: t.quickDropClearList }));
    expect(screen.getByRole('group', { name: t.quickDropPdfActionLabel })).toBeVisible();
    expect(screen.getByRole('button', { name: t.presetQuality, pressed: true })).toBeVisible();
  });

  it('persists the chosen output folder and respects cancellation of the directory picker', async () => {
    const t = translations.fr;
    vi.mocked(open).mockResolvedValueOnce('/output/Alps').mockResolvedValueOnce(null);
    render(<QuickDropScreen />);
    const custom = screen.getByRole('button', { name: t.quickDropDestCustom });
    fireEvent.click(custom);
    expect(await screen.findByText('/output/Alps')).toBeVisible();
    expect(custom).toHaveAttribute('aria-pressed', 'true');
    fireEvent.click(custom);
    await waitFor(() => expect(open).toHaveBeenCalledTimes(2));
    expect(useFileMintStore.getState().destinationConfig.mode).toEqual({ Custom: '/output/Alps' });
    fireEvent.click(screen.getByRole('button', { name: t.quickDropDestSameFolder }));
    expect(useFileMintStore.getState().destinationConfig.mode).toBe('SameAsOriginal');
    fireEvent.click(screen.getByRole('button', { name: t.quickDropDestSubfolder }));
    expect(useFileMintStore.getState().destinationConfig.mode).toBe('FileMintSubfolder');
  });

  it('shows progress while running and prevents changes to the batch', () => {
    useFileMintStore.setState({
      quickDropRunning: true, quickDropType: 'pdf', quickDropFiles: [makeFile('/demo/out.pdf', 'pdf')],
      batchProgress: {
        current_index: 2, total_items: 5, current_file: 'out.pdf', saved_bytes: 500,
        success: true, error_message: null,
      },
    });
    render(<QuickDropScreen />);
    expect(screen.getByRole('progressbar')).toHaveAttribute('aria-valuenow', '40');
    expect(screen.getByRole('checkbox')).toBeDisabled();
    expect(screen.getByRole('button', { name: translations.fr.profileCompact })).toBeDisabled();
    expect(screen.getByRole('button', { name: translations.fr.quickDropDestCustom })).toBeDisabled();
    expect(screen.queryByRole('button', { name: translations.fr.quickDropClearList })).not.toBeInTheDocument();
  });

  it('shows failed file errors without offering an unavailable output folder', () => {
    useFileMintStore.setState({
      quickDropLastSummary: {
        total_items: 1, success_count: 0, failure_count: 1, cancelled: false,
        total_original_bytes: 2000, total_final_bytes: 0, total_saved_bytes: 2000,
        items: [{
          file_name: 'source.pdf', original_size: 2000, final_size: 0,
          success: false, error: 'Access denied', output_path: null,
        }],
      },
    });
    render(<QuickDropScreen />);
    expect(screen.getByText(translations.fr.batchFailed)).toBeVisible();
    expect(screen.getByText('Access denied')).toBeVisible();
    expect(screen.queryByRole('button', { name: translations.fr.quickDropOpenFolder })).not.toBeInTheDocument();
    expect(screen.getByRole('button', { name: translations.fr.quickDropAddFiles })).toBeVisible();
  });

  it('warns when mixed files are added and unlocks type when queue becomes empty', async () => {
    await useFileMintStore.getState().addQuickDropFiles(['/demo/a.jpg', '/demo/b.pdf']);
    expect(useFileMintStore.getState().quickDropType).toBe('image');
    expect(useFileMintStore.getState().quickDropFiles).toHaveLength(1);
    expect(useFileMintStore.getState().appToast?.title).toBe(
      translations.fr.quickDropMixedWarningTitle
    );

    useFileMintStore.getState().removeQuickDropFile('/demo/a.jpg');
    expect(useFileMintStore.getState().quickDropType).toBeNull();
    expect(useFileMintStore.getState().quickDropFiles).toHaveLength(0);
  });

  it('toggles auto-start checkbox and hides manual launch button when enabled', async () => {
    await useFileMintStore.getState().addQuickDropFiles(['/demo/doc1.pdf', '/demo/doc2.pdf']);
    render(<QuickDropScreen />);

    expect(screen.getByText(translations.fr.quickDropDetectedPdfs)).toBeInTheDocument();
    expect(
      screen.getByRole('button', { name: new RegExp(translations.fr.quickDropLaunchButton) })
    ).toBeInTheDocument();

    const checkbox = screen.getByLabelText(new RegExp(translations.fr.quickDropAutoStartLabel));
    fireEvent.click(checkbox);
    expect(useFileMintStore.getState().quickDropAutoStart).toBe(true);
    expect(
      screen.queryByRole('button', { name: new RegExp(translations.fr.quickDropLaunchButton) })
    ).not.toBeInTheDocument();
  });

  it('supports PDF metadata and watermark quick actions and stays on quick_drop after run', async () => {
    await useFileMintStore.getState().addQuickDropFiles(['/demo/c1.pdf']);
    render(<QuickDropScreen />);

    fireEvent.click(screen.getByRole('button', { name: translations.fr.quickDropPdfWatermarkAction }));
    expect(useFileMintStore.getState().quickDropPdfAction).toBe('watermark');
    expect(screen.getByText(new RegExp(translations.fr.watermarkTextLabel))).toBeVisible();
    fireEvent.click(
      screen.getByRole('button', { name: new RegExp(translations.fr.quickDropPdfMetadataAction) })
    );
    expect(useFileMintStore.getState().quickDropPdfAction).toBe('metadata_strip');

    fireEvent.click(screen.getByRole('button', { name: new RegExp(translations.fr.quickDropLaunchButton) }));
    expect(screen.getByRole('progressbar')).toBeVisible();
    expect(await screen.findByText(translations.fr.quickDropCompletedTitle)).toBeVisible();
    expect(useFileMintStore.getState().screen).toBe('quick_drop');
    expect(useFileMintStore.getState().quickDropFiles).toHaveLength(0);
    expect(useFileMintStore.getState().quickDropType).toBeNull();
    expect(useFileMintStore.getState().quickDropLastSummary?.operation).toBe('pdf_metadata');
  });

  it('returns to home on Escape key when idle, and ignores Escape while running', () => {
    useFileMintStore.setState({ screen: 'quick_drop', quickDropRunning: false, settingsOpen: false });
    render(<QuickDropScreen />);

    fireEvent.keyDown(window, { key: 'Escape' });
    expect(useFileMintStore.getState().screen).toBe('home');

    act(() => {
      useFileMintStore.setState({ screen: 'quick_drop', quickDropRunning: true, settingsOpen: false });
    });
    fireEvent.keyDown(window, { key: 'Escape' });
    expect(useFileMintStore.getState().screen).toBe('quick_drop');

    act(() => {
      useFileMintStore.setState({ screen: 'quick_drop', quickDropRunning: false, settingsOpen: true });
    });
    fireEvent.keyDown(window, { key: 'Escape' });
    expect(useFileMintStore.getState().screen).toBe('quick_drop');
  });

  it('preserves open config files and returns to config when opened from an active session', () => {
    const openFile = makeFile('/work/important.jpg', 'image');
    useFileMintStore.setState({
      screen: 'config',
      files: [openFile],
      activePreviewIndex: 0,
      quickDropReturnScreen: 'home',
      quickDropRunning: false,
      settingsOpen: false,
    });

    useFileMintStore.getState().openQuickDropMode();
    expect(useFileMintStore.getState().screen).toBe('quick_drop');
    expect(useFileMintStore.getState().quickDropReturnScreen).toBe('config');
    expect(useFileMintStore.getState().files).toEqual([openFile]);

    render(<QuickDropScreen />);
    fireEvent.keyDown(window, { key: 'Escape' });
    expect(useFileMintStore.getState().screen).toBe('config');
    expect(useFileMintStore.getState().files).toEqual([openFile]);
  });

  it('locks homogeneous video batch and ignores mixed non-video files', async () => {
    await useFileMintStore.getState().addQuickDropFiles(['/demo/clip1.mp4', '/demo/pic.jpg']);
    expect(useFileMintStore.getState().quickDropType).toBe('video');
    expect(useFileMintStore.getState().quickDropFiles).toHaveLength(1);
    expect(useFileMintStore.getState().appToast?.description).toBe(
      translations.fr.quickDropIgnoredNonVideos.replace('{n}', '1')
    );

    render(<QuickDropScreen />);
    expect(screen.getByText(translations.fr.quickDropDetectedVideos)).toBeInTheDocument();
    expect(screen.queryByRole('group', { name: translations.fr.quickDropProfileLabel })).not.toBeInTheDocument();
    expect(screen.queryByRole('group', { name: translations.fr.quickDropPdfActionLabel })).not.toBeInTheDocument();
    fireEvent.click(screen.getByRole('button', { name: translations.fr.videoProfileCompact }));
    expect(useFileMintStore.getState().quickDropVideoProfile).toBe('compact');
  });

  it('keeps the picker on videos and sends the available encoder and Express profile to Tauri', async () => {
    vi.stubGlobal('__TAURI_INTERNALS__', { ipc: vi.fn() });
    vi.mocked(open).mockResolvedValueOnce(null);
    const file = makeFile('/demo/clip.mp4', 'video');
    const t = translations.fr;
    useFileMintStore.setState({
      quickDropType: 'video', quickDropFiles: [file], recordBatchCompletion: vi.fn(),
      ffmpegStatus: {
        available: true, ffmpeg_path: '/usr/bin/ffmpeg', ffprobe_path: '/usr/bin/ffprobe',
        source: 'path', version: '7', encoders: ['libvpx-vp9'],
      },
    });
    render(<QuickDropScreen />);
    fireEvent.click(screen.getByRole('button', { name: t.quickDropAddFiles }));
    expect(open).toHaveBeenCalledWith({
      multiple: true,
      filters: [expect.objectContaining({ extensions: ['mp4', 'mov', 'mkv', 'webm', 'avi', 'm4v'] })],
    });
    const launch = screen.getByRole('button', { name: new RegExp(t.quickDropLaunchButton) });
    expect(launch).toBeDisabled();
    expect(screen.getByRole('button', { name: 'MP4 (H.264)' })).toBeDisabled();
    expect(screen.getByRole('button', { name: 'MP4 (AV1)' })).toHaveAttribute('title', t.videoEncoderUnavailable);
    fireEvent.click(screen.getByRole('button', { name: 'WebM (VP9)' }));
    fireEvent.click(screen.getByRole('button', { name: t.videoProfileCompact }));
    expect(launch).toBeEnabled();

    const { videoOptions, destinationConfig } = useFileMintStore.getState();
    expect(videoOptions.profile).toBe('balanced');
    vi.mocked(invoke).mockResolvedValueOnce({
      total_items: 1, success_count: 1, failure_count: 0, cancelled: false,
      total_original_bytes: 100000, total_final_bytes: 65000, total_saved_bytes: 35000,
      items: [{
        file_name: file.name, original_size: 100000, final_size: 65000,
        success: true, error: null, output_path: '/out/clip.webm',
      }],
    });
    fireEvent.click(launch);
    expect(invoke).toHaveBeenCalledWith('start_batch_processing', {
      request: {
        items: [{
          input_path: file.path,
          action: { Video: { ...videoOptions, output_format: 'webm_vp9', profile: 'compact' } },
        }],
        destination: destinationConfig,
      },
    });
    expect(await screen.findByText(t.quickDropCompletedTitle)).toBeVisible();
    expect(useFileMintStore.getState().quickDropType).toBeNull();
  });

  it('reports ignored videos by type when the Express queue already contains images', async () => {
    await useFileMintStore.getState().addQuickDropFiles(['/demo/a.jpg', '/demo/clip.webm']);
    expect(useFileMintStore.getState().appToast?.description).toBe(
      translations.fr.quickDropIgnoredVideos.replace('{n}', '1')
    );
  });

  it('retains dropped videos without auto-starting when FFmpeg is missing', async () => {
    vi.stubGlobal('__TAURI_INTERNALS__', { ipc: vi.fn() });
    useFileMintStore.setState({
      quickDropAutoStart: true,
      ffmpegStatus: { available: false, ffmpeg_path: null, ffprobe_path: null, source: null, version: null },
    });
    vi.mocked(invoke).mockResolvedValueOnce([
      { path: '/demo/clip.mov', name: 'clip.mov', file_type: 'video', format: 'MOV', size_bytes: 5000 },
    ]);
    await useFileMintStore.getState().addQuickDropFiles(['/demo/clip.mov']);
    expect(invoke).toHaveBeenCalledExactlyOnceWith('get_files_metadata', { paths: ['/demo/clip.mov'] });
    expect(useFileMintStore.getState()).toMatchObject({
      quickDropRunning: false, quickDropType: 'video',
      appToast: { type: 'error', title: translations.fr.videoFfmpegMissingTitle },
    });
    render(<QuickDropScreen />);
    expect(screen.getByText(translations.fr.videoFfmpegMissingTitle)).toBeVisible();
    expect(screen.getByText('clip.mov')).toBeVisible();
  });
});
