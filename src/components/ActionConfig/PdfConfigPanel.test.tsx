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

import { PdfConfigPanel } from './PdfConfigPanel';
import { useFileMintStore } from '../../store/useFileMintStore';
import { translations } from '../../i18n/translations';

describe('PdfConfigPanel UI flows', () => {
  beforeEach(() => {
    useFileMintStore.setState({
      language: 'fr',
      t: translations.fr,
      pdfToolMode: 'compress',
      files: [
        {
          path: '/tmp/report.pdf',
          name: 'report.pdf',
          fileType: 'pdf',
          format: 'PDF',
          sizeBytes: 1_500_000,
        },
      ],
    });
  });

  afterEach(() => {
    cleanup();
  });

  it('switches between PDF tool tabs and updates aria-selected state', () => {
    render(<PdfConfigPanel />);

    const compressTab = screen.getByRole('tab', { name: new RegExp(translations.fr.tabPdfCompress) });
    const mergeTab = screen.getByRole('tab', { name: new RegExp(translations.fr.tabPdfMerge) });
    const splitTab = screen.getByRole('tab', { name: new RegExp(translations.fr.tabPdfSplit) });
    const toImageTab = screen.getByRole('tab', { name: new RegExp(translations.fr.tabPdfToImage) });

    expect(compressTab).toHaveAttribute('aria-selected', 'true');
    expect(toImageTab).toHaveAttribute('aria-selected', 'false');

    fireEvent.click(toImageTab);
    expect(useFileMintStore.getState().pdfToolMode).toBe('to_image');
    expect(toImageTab).toHaveAttribute('aria-selected', 'true');
    expect(compressTab).toHaveAttribute('aria-selected', 'false');

    fireEvent.click(splitTab);
    expect(useFileMintStore.getState().pdfToolMode).toBe('split');
    expect(splitTab).toHaveAttribute('aria-selected', 'true');

    fireEvent.click(mergeTab);
    expect(useFileMintStore.getState().pdfToolMode).toBe('merge');
    expect(mergeTab).toHaveAttribute('aria-selected', 'true');
  });

  it('supports WAI-ARIA arrow, Home, and End keyboard navigation with linked tabpanel', () => {
    render(<PdfConfigPanel />);

    const compressTab = screen.getByRole('tab', { name: new RegExp(translations.fr.tabPdfCompress) });
    const mergeTab = screen.getByRole('tab', { name: new RegExp(translations.fr.tabPdfMerge) });
    const watermarkTab = screen.getByRole('tab', { name: new RegExp(translations.fr.tabWatermark) });

    compressTab.focus();
    fireEvent.keyDown(compressTab, { key: 'ArrowRight' });
    expect(useFileMintStore.getState().pdfToolMode).toBe('merge');
    expect(mergeTab).toHaveFocus();
    expect(screen.getByRole('tabpanel')).toHaveAttribute('aria-labelledby', 'pdf-tab-merge');

    fireEvent.keyDown(mergeTab, { key: 'End' });
    expect(useFileMintStore.getState().pdfToolMode).toBe('watermark');
    expect(watermarkTab).toHaveFocus();
    expect(screen.getByText(translations.fr.watermarkTitle)).toBeInTheDocument();

    fireEvent.keyDown(watermarkTab, { key: 'Home' });
    expect(useFileMintStore.getState().pdfToolMode).toBe('compress');
    expect(compressTab).toHaveFocus();

    fireEvent.keyDown(compressTab, { key: 'ArrowLeft' });
    expect(useFileMintStore.getState().pdfToolMode).toBe('watermark');
    expect(watermarkTab).toHaveFocus();
  });
});
