// @vitest-environment jsdom
import { describe, it, expect, vi, afterEach, beforeEach } from 'vitest';
import { render, screen, cleanup, fireEvent } from '@testing-library/react';
import '@testing-library/jest-dom/vitest';

const invokeMock = vi.fn().mockResolvedValue(undefined);

vi.mock('pdfjs-dist', () => ({
  GlobalWorkerOptions: { workerSrc: '' },
  getDocument: vi.fn(),
}));

vi.mock('pdfjs-dist/build/pdf.worker.mjs?url', () => ({
  default: '',
}));

vi.mock('@tauri-apps/api/core', () => ({
  invoke: (...args: unknown[]) => invokeMock(...args),
}));

import { ResultsSummary } from './ResultsSummary';
import { useFileMintStore } from '../store/useFileMintStore';
import { translations } from '../i18n/translations';
import type { BatchSummary } from '../types';

const sample: BatchSummary = {
  total_items: 1,
  success_count: 1,
  failure_count: 0,
  total_original_bytes: 2_097_152,
  total_final_bytes: 524_288,
  total_saved_bytes: 1_572_864,
  cancelled: false,
  items: [{
    file_name: 'Sunrise.jpg', original_size: 2_097_152, final_size: 524_288,
    success: true, error: null, output_path: '/out/Sunrise.webp',
  }],
};

describe('ResultsSummary UI flows', () => {
  beforeEach(() => {
    invokeMock.mockClear();
    useFileMintStore.setState(useFileMintStore.getInitialState());
    useFileMintStore.setState({
      language: 'fr',
      t: translations.fr,
      screen: 'results',
      batchSummary: null,
    });
  });

  afterEach(() => {
    cleanup();
  });

  it('renders nothing when batchSummary is null', () => {
    const { container } = render(<ResultsSummary />);
    expect(container.firstChild).toBeNull();
  });

  it('distinguishes format conversions from renamed outputs and keeps the lifetime totals', () => {
    const t = translations.fr;
    useFileMintStore.setState({ batchSummary: sample, lifetimeFilesCount: 1, lifetimeSavedBytes: 1_572_864 });
    render(<ResultsSummary />);
    expect(screen.getByRole('heading', { name: t.batchExported })).toBeVisible();
    expect(screen.getByText(t.spaceSaved)).toBeVisible();
    expect(screen.getByText(/−75\s*%/)).toBeVisible();
    expect(screen.getByText('Sunrise.webp')).toBeVisible();
    expect(screen.queryByTitle(t.renamedNotice)).not.toBeInTheDocument();
    expect(screen.getByText(t.lifetimeMilestone)).toBeVisible();
    expect(screen.getAllByText('1,50 Mo')).toHaveLength(2);
    fireEvent.click(screen.getByRole('button', { name: t.newBatch }));
    expect(useFileMintStore.getState().screen).toBe('home');
  });

  it('labels partial exports, preserves the source name, and shows the exact error', () => {
    const t = translations.fr;
    useFileMintStore.setState({
      batchSummary: {
        ...sample, total_items: 2, failure_count: 1,
        items: [
          { ...sample.items[0], output_path: '/out/Sunrise (2).webp' },
          { ...sample.items[0], file_name: 'Meadow.jpg', success: false, error: 'File busy', output_path: null },
        ],
      },
    });
    render(<ResultsSummary />);
    expect(screen.getByRole('heading', { name: t.batchPartial })).toBeVisible();
    expect(screen.getByTitle(t.renamedNotice)).toHaveTextContent('(2)');
    expect(screen.getByText(/Sunrise\.jpg/)).toBeVisible();
    expect(screen.getByText('File busy')).toBeVisible();
    expect(screen.getByRole('button', { name: t.openDestination })).toBeEnabled();
  });

  it('keeps results when settings consume Escape and shows no success message for a failed operation', () => {
    const t = translations.fr;
    useFileMintStore.setState({
      settingsOpen: true,
      batchSummary: {
        ...sample, operation: 'pdf_security', success_count: 0, failure_count: 1,
        items: [{ ...sample.items[0], file_name: 'Alps.pdf', success: false, error: 'Invalid file', output_path: null }],
      },
    });
    render(<ResultsSummary />);
    expect(screen.getByRole('heading', { name: t.batchFailed })).toBeVisible();
    expect(screen.queryByText(t.pdfSecurityResultProtected)).not.toBeInTheDocument();
    expect(screen.queryByText(t.spaceSaved)).not.toBeInTheDocument();
    expect(screen.getByRole('button', { name: t.openDestination })).toBeDisabled();
    fireEvent.keyDown(window, { key: 'Escape' });
    expect(useFileMintStore.getState().screen).toBe('results');
  });

  it('shows the cancellation state and lets users inspect files already produced', () => {
    useFileMintStore.setState({ batchSummary: { ...sample, total_items: 2, cancelled: true } });
    render(<ResultsSummary />);
    expect(screen.getByRole('heading', { name: translations.fr.batchCancelled })).toBeVisible();
    expect(screen.getByRole('button', { name: translations.fr.openDestination })).toBeEnabled();
    expect(screen.getByText('Sunrise.webp')).toBeVisible();
  });

  it('hides per-file folder icons for single-folder pdf_to_image batch and opens folder on click', () => {
    useFileMintStore.setState({
      batchSummary: {
        total_items: 2,
        success_count: 2,
        failure_count: 0,
        total_original_bytes: 500_000,
        total_final_bytes: 180_000,
        total_saved_bytes: 0,
        cancelled: false,
        operation: 'pdf_to_image',
        items: [
          {
            file_name: 'doc_page_01.jpg',
            original_size: 0,
            final_size: 90_000,
            success: true,
            error: null,
            output_path: 'C:\\Docs\\FileMint\\doc_page_01.jpg',
          },
          {
            file_name: 'doc_page_02.jpg',
            original_size: 0,
            final_size: 90_000,
            success: true,
            error: null,
            output_path: 'C:\\Docs\\FileMint\\doc_page_02.jpg',
          },
        ],
      },
    });

    render(<ResultsSummary />);
    expect(screen.getByText('doc_page_01.jpg')).toBeInTheDocument();
    expect(screen.getByText('doc_page_02.jpg')).toBeInTheDocument();
    expect(screen.getByText(translations.fr.pdfToImageTotalSize)).toBeVisible();
    expect(screen.queryByText(translations.fr.spaceSaved)).not.toBeInTheDocument();

    // Only the main "Ouvrir le dossier" button is rendered (no redundant per-row folder icons)
    const folderButtons = screen.getAllByRole('button', { name: translations.fr.openDestination });
    expect(folderButtons).toHaveLength(1);

    fireEvent.click(folderButtons[0]);
    expect(invokeMock).toHaveBeenCalledWith('open_path_in_explorer', {
      path: 'C:\\Docs\\FileMint\\doc_page_01.jpg',
    });
  });

  it('renders per-file folder icons when outputs span multiple folders', () => {
    useFileMintStore.setState({
      batchSummary: {
        total_items: 2,
        success_count: 2,
        failure_count: 0,
        total_original_bytes: 400_000,
        total_final_bytes: 200_000,
        total_saved_bytes: 200_000,
        cancelled: false,
        items: [
          {
            file_name: 'a.webp',
            original_size: 200_000,
            final_size: 100_000,
            success: true,
            error: null,
            output_path: 'C:\\Photos\\FileMint\\a.webp',
          },
          {
            file_name: 'b.webp',
            original_size: 200_000,
            final_size: 100_000,
            success: true,
            error: null,
            output_path: 'C:\\Downloads\\FileMint\\b.webp',
          },
        ],
      },
    });

    render(<ResultsSummary />);
    // 1 main button + 2 per-file folder icons
    const folderButtons = screen.getAllByRole('button', { name: translations.fr.openDestination });
    expect(folderButtons).toHaveLength(3);

    fireEvent.click(folderButtons[2]);
    expect(invokeMock).toHaveBeenCalledWith('open_path_in_explorer', {
      path: 'C:\\Downloads\\FileMint\\b.webp',
    });
  });

  it('resets to home screen when pressing Escape', () => {
    useFileMintStore.setState({
      screen: 'results',
      batchSummary: {
        total_items: 1,
        success_count: 1,
        failure_count: 0,
        total_original_bytes: 100_000,
        total_final_bytes: 50_000,
        total_saved_bytes: 50_000,
        cancelled: false,
        items: [],
      },
    });

    render(<ResultsSummary />);
    fireEvent.keyDown(window, { key: 'Escape' });
    expect(useFileMintStore.getState().screen).toBe('home');
  });

  it('returns to config without clearing open files or running batches when files remain', () => {
    useFileMintStore.setState({
      screen: 'results',
      files: [
        {
          path: '/tmp/clip.mp4',
          name: 'clip.mp4',
          fileType: 'video',
          format: 'MP4',
          sizeBytes: 40_000_000,
        },
      ],
      runningBatchTypes: { video: true },
      batchRunning: true,
      fileProgressMap: {
        'clip.mp4': {
          current_index: 0,
          total_items: 1,
          current_file: 'clip.mp4',
          success: true,
          error_message: null,
          saved_bytes: 0,
          file_progress: 0.42,
        },
      },
      batchSummary: {
        total_items: 1,
        success_count: 1,
        failure_count: 0,
        total_original_bytes: 100_000,
        total_final_bytes: 50_000,
        total_saved_bytes: 50_000,
        cancelled: false,
        items: [],
      },
    });

    render(<ResultsSummary />);
    const backBtn = screen.getByRole('button', { name: translations.fr.back });
    fireEvent.click(backBtn);

    const state = useFileMintStore.getState();
    expect(state.screen).toBe('config');
    expect(state.batchSummary).toBeNull();
    expect(state.files).toHaveLength(1);
    expect(state.runningBatchTypes).toEqual({ video: true });
    expect(state.fileProgressMap['clip.mp4']?.file_progress).toBe(0.42);
  });
});
