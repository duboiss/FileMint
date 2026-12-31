// @vitest-environment jsdom
import { describe, it, expect, vi, afterEach, beforeEach } from 'vitest';
import { render, screen, cleanup, fireEvent, act } from '@testing-library/react';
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
import { filterQuickDropBatch } from '../store/slices/quickDropSlice';
import { useFileMintStore } from '../store/useFileMintStore';
import { translations } from '../i18n/translations';
import type { FileItem } from '../types';

const makeFile = (path: string, fileType: FileItem['fileType']): FileItem => ({
  path,
  name: path.split('/').pop() || path,
  fileType,
  format: fileType === 'pdf' ? 'PDF' : fileType === 'image' ? 'JPEG' : 'TXT',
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

    fireEvent.click(
      screen.getByRole('button', { name: new RegExp(translations.fr.quickDropPdfMetadataAction) })
    );
    expect(useFileMintStore.getState().quickDropPdfAction).toBe('metadata_strip');

    const ok = await useFileMintStore.getState().executeQuickDrop();
    expect(ok).toBe(true);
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

    render(<QuickDropScreen />);
    expect(screen.getByText(translations.fr.quickDropDetectedVideos)).toBeInTheDocument();
    fireEvent.click(screen.getByRole('button', { name: translations.fr.videoProfileCompact }));
    expect(useFileMintStore.getState().quickDropVideoProfile).toBe('compact');
  });
});
