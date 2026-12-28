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

describe('ResultsSummary UI flows', () => {
  beforeEach(() => {
    invokeMock.mockClear();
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
});
