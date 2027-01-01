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

import { CompressTab } from './CompressTab';
import { useFileMintStore, getPresetOptions } from '../../../store/useFileMintStore';
import { translations } from '../../../i18n/translations';

describe('CompressTab toggle quality coherence', () => {
  beforeEach(() => {
    useFileMintStore.setState({
      language: 'fr',
      t: translations.fr,
      activePreviewIndex: 0,
      files: [
        {
          path: '/tmp/lamp.jpg',
          name: 'lamp.jpg',
          fileType: 'image',
          format: 'JPEG',
          sizeBytes: 146_300,
          width: 1440,
          height: 1440,
        },
      ],
      imageOptions: {
        ...getPresetOptions('none'),
        resize_mode: { Percentage: { percent: 50 } },
      },
    });
  });

  afterEach(() => {
    cleanup();
  });

  it('drops quality from 100 to 82 when enabling compression from preset_none', () => {
    render(<CompressTab />);
    expect(useFileMintStore.getState().imageOptions.compress).toBe(false);
    expect(useFileMintStore.getState().imageOptions.quality).toBe(100);

    const toggle = screen.getByRole('switch');
    fireEvent.click(toggle);

    const opts = useFileMintStore.getState().imageOptions;
    expect(opts.compress).toBe(true);
    expect(opts.quality).toBe(82);
    expect(opts.lossless).toBe(false);
  });

  it('hides the compression off switch on lossy formats and enables quality 85 when switching from preset_none', () => {
    useFileMintStore.setState({ imageOptions: getPresetOptions('none') });
    useFileMintStore.getState().setImageOptions({ format: 'Webp' });

    const opts = useFileMintStore.getState().imageOptions;
    expect(opts.compress).toBe(true);
    expect(opts.quality).toBe(85);
    expect(opts.lossless).toBe(false);

    render(<CompressTab />);
    expect(screen.queryByRole('switch')).toBeNull();
    expect(screen.getByRole('checkbox', { name: translations.fr.lossless })).toBeVisible();
  });

  it('preserves explicit custom quality when re-enabling compression', () => {
    useFileMintStore.setState({
      imageOptions: {
        ...getPresetOptions('none'),
        compress: false,
        quality: 70,
      },
    });
    render(<CompressTab />);
    fireEvent.click(screen.getByRole('switch'));

    expect(useFileMintStore.getState().imageOptions.compress).toBe(true);
    expect(useFileMintStore.getState().imageOptions.quality).toBe(70);
  });
});
