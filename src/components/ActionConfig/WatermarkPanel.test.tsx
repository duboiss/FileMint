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

import { WatermarkPanel } from './WatermarkPanel';
import { useFileMintStore } from '../../store/useFileMintStore';
import { translations } from '../../i18n/translations';
import { DEFAULT_WATERMARK_OPTIONS } from '../../utils/watermarkRenderer';

describe('WatermarkPanel UI & store flows', () => {
  beforeEach(() => {
    useFileMintStore.setState({
      language: 'fr',
      t: translations.fr,
      activePreviewIndex: 0,
      watermarkOptions: { ...DEFAULT_WATERMARK_OPTIONS, text: 'Confidentiel' },
      appToast: null,
      files: [
        {
          path: '/tmp/cni.pdf',
          name: 'cni.pdf',
          fileType: 'pdf',
          format: 'PDF',
          sizeBytes: 250_000,
        },
      ],
    });
  });

  afterEach(() => {
    cleanup();
  });

  it('updates watermark text, appends today date, and toggles tiled/center mode', () => {
    render(<WatermarkPanel mode="pdf" />);

    const textarea = screen.getByLabelText(translations.fr.watermarkTextLabel);
    expect(textarea).toHaveValue('Confidentiel');

    fireEvent.change(textarea, { target: { value: 'Location appartement' } });
    expect(useFileMintStore.getState().watermarkOptions.text).toBe('Location appartement');

    fireEvent.click(screen.getByRole('button', { name: translations.fr.watermarkAddDate }));
    expect(useFileMintStore.getState().watermarkOptions.text).toContain('Location appartement');
    expect(useFileMintStore.getState().watermarkOptions.text).toMatch(/\d{2}\/\d{2}\/\d{4}/);

    fireEvent.click(screen.getByRole('button', { name: new RegExp(translations.fr.watermarkModeCenter) }));
    expect(useFileMintStore.getState().watermarkOptions.mode).toBe('center');
    expect(screen.queryByLabelText(translations.fr.watermarkSpacingLabel)).not.toBeInTheDocument();
  });

  it('allows switching PDF DPI and image output format', () => {
    const { rerender } = render(<WatermarkPanel mode="pdf" />);

    fireEvent.click(screen.getByRole('button', { name: '200 DPI' }));
    expect(useFileMintStore.getState().watermarkOptions.pdfDpi).toBe(200);

    rerender(<WatermarkPanel mode="image" />);
    fireEvent.click(screen.getByRole('button', { name: 'webp' }));
    expect(useFileMintStore.getState().watermarkOptions.imageFormat).toBe('webp');
  });

  it('rejects watermark execution when text is empty', async () => {
    useFileMintStore.setState({
      watermarkOptions: { ...DEFAULT_WATERMARK_OPTIONS, text: '   ' },
    });

    const ok = await useFileMintStore.getState().executePdfWatermark();
    expect(ok).toBe(false);
    expect(useFileMintStore.getState().appToast?.title).toBe(translations.fr.watermarkEmptyTextError);
  });
});
