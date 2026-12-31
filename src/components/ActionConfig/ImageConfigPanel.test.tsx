// @vitest-environment jsdom
import { describe, it, expect, vi, afterEach, beforeEach } from 'vitest';
import { render, screen, cleanup, act } from '@testing-library/react';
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

import { ImageConfigPanel } from './ImageConfigPanel';
import { useFileMintStore } from '../../store/useFileMintStore';
import { translations } from '../../i18n/translations';
import { getPresetOptions } from '../../store/helpers';

const hasDot = (button: HTMLElement) => button.querySelector('.rounded-full.bg-mint-500') !== null;

describe('ImageConfigPanel active tab dots', () => {
  beforeEach(() => {
    useFileMintStore.setState({
      language: 'fr',
      t: translations.fr,
      defaultImageTab: 'presets',
      selectedImagePreset: 'preset_none',
      activeCustomProfileId: 'preset_none',
      imageOptions: getPresetOptions('none'),
      watermarkOptions: {
        ...useFileMintStore.getState().watermarkOptions,
        text: '',
      },
      defaultWatermarkText: 'Confidentiel',
      files: [],
      imagesToPdfOrder: [],
    });
  });

  afterEach(() => {
    cleanup();
  });

  it('hides dot on Presets tab when preset_none is selected', () => {
    render(<ImageConfigPanel />);
    const presetsTab = screen.getByRole('tab', { name: translations.fr.tabPresets });
    expect(hasDot(presetsTab)).toBe(false);
  });

  it('hides dot on Presets tab after modifying an option in another tab', () => {
    render(<ImageConfigPanel />);

    act(() => {
      useFileMintStore.getState().setImageOptions({
        resize_mode: { Percentage: { percent: 50 } },
      });
    });

    const presetsTab = screen.getByRole('tab', { name: translations.fr.tabPresets });
    const resizeTab = screen.getByRole('tab', { name: translations.fr.tabResize });
    expect(useFileMintStore.getState().selectedImagePreset).toBe('custom');
    expect(hasDot(presetsTab)).toBe(false);
    expect(hasDot(resizeTab)).toBe(true);
  });

  it('shows dot on Presets tab when a real profile is active', () => {
    useFileMintStore.setState({
      selectedImagePreset: 'preset_web',
      activeCustomProfileId: 'preset_web',
    });

    render(<ImageConfigPanel />);
    const presetsTab = screen.getByRole('tab', { name: translations.fr.tabPresets });
    expect(hasDot(presetsTab)).toBe(true);
  });
});
