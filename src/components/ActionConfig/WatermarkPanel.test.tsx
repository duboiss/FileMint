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

  it('allows switching PDF DPI and toggles unified image watermark pipeline', () => {
    const { rerender } = render(<WatermarkPanel mode="pdf" />);

    expect(screen.getByText(translations.fr.watermarkPdfDpi150Help)).toBeInTheDocument();
    fireEvent.click(screen.getByRole('button', { name: '200 DPI' }));
    expect(useFileMintStore.getState().watermarkOptions.pdfDpi).toBe(200);
    expect(screen.getByText(translations.fr.watermarkPdfDpi200Help)).toBeInTheDocument();

    useFileMintStore.setState({
      imageOptions: { ...useFileMintStore.getState().imageOptions, watermark: null },
    });
    rerender(<WatermarkPanel mode="image" />);

    // No redundant JPG/PNG/WebP output selector in unified image mode
    expect(screen.queryByRole('button', { name: 'webp' })).not.toBeInTheDocument();
    expect(screen.getByText(translations.fr.watermarkUnifiedFormatNote)).toBeInTheDocument();

    const toggle = screen.getByRole('switch', { name: translations.fr.watermarkEnableLabel });
    expect(toggle).toHaveAttribute('aria-checked', 'false');
    fireEvent.click(toggle);
    expect(useFileMintStore.getState().imageOptions.watermark?.text).toBe('Confidentiel');

    fireEvent.change(screen.getByLabelText(translations.fr.watermarkTextLabel), {
      target: { value: 'Dossier 2027' },
    });
    expect(useFileMintStore.getState().imageOptions.watermark?.text).toBe('Dossier 2027');

    fireEvent.click(toggle);
    expect(useFileMintStore.getState().imageOptions.watermark).toBeNull();
  });

  it('supports full custom color picker and hex input', () => {
    render(<WatermarkPanel mode="pdf" />);

    const colorInput = screen.getByLabelText(translations.fr.watermarkCustomColorLabel);
    fireEvent.change(colorInput, { target: { value: '#ff5500' } });
    expect(useFileMintStore.getState().watermarkOptions.color).toBe('#ff5500');

    const hexInput = screen.getByLabelText('Hex');
    expect(hexInput).toHaveValue('#FF5500');
    fireEvent.change(hexInput, { target: { value: '#12AB34' } });
    expect(useFileMintStore.getState().watermarkOptions.color).toBe('#12ab34');

    // Invalid partial hex reverts cleanly on blur
    fireEvent.change(hexInput, { target: { value: '#12' } });
    fireEvent.blur(hexInput);
    expect(hexInput).toHaveValue('#12AB34');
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
