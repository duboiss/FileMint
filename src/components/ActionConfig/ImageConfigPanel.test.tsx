// @vitest-environment jsdom
import { afterEach, beforeEach, describe, expect, it, vi } from 'vitest';
import { act, cleanup, fireEvent, render, screen } from '@testing-library/react';
import '@testing-library/jest-dom/vitest';

vi.mock('pdfjs-dist', () => ({ GlobalWorkerOptions: { workerSrc: '' }, getDocument: vi.fn() }));
vi.mock('pdfjs-dist/build/pdf.worker.mjs?url', () => ({ default: '' }));
vi.mock('@tauri-apps/api/core', () => ({ invoke: vi.fn() }));

import { translations } from '../../i18n/translations';
import { getDefaultProfiles, getPresetOptions, useFileMintStore } from '../../store/useFileMintStore';
import { DestinationPicker } from '../DestinationPicker';
import { ImageConfigPanel } from './ImageConfigPanel';

const t = translations.fr;
const store = useFileMintStore;
const button = (name: string | RegExp) => screen.getByRole('button', { name });
const profileDot = () => screen.getByRole('button', { description: t.tabPresets }).querySelector('.rounded-full');

describe('Image settings', () => {
  beforeEach(() => {
    store.setState({
      ...store.getInitialState(),
      t,
      language: 'fr',
      customProfiles: getDefaultProfiles(t),
      imageOptions: getPresetOptions('web'),
      defaultImagePreset: 'preset_web',
      selectedImagePreset: 'preset_web',
      activeCustomProfileId: 'preset_web',
      defaultImageTab: 'presets',
      refreshPreview: vi.fn(),
      files: [{
        fileType: 'image', format: 'JPEG', path: '/one.jpg', name: 'one.jpg',
        sizeBytes: 10240, width: 4800, height: 3200, hasGps: true,
      }],
    });
  });

  afterEach(() => {
    cleanup();
    localStorage.clear();
  });

  it.each(['fr', 'de', 'es', 'en'] as const)('keeps the main controls available in %s', (language) => {
    const dict = translations[language];
    store.setState({ language, t: dict });
    render(<ImageConfigPanel />);
    expect(screen.getByRole('heading', { name: dict.configTitle })).toBeVisible();
    expect(button(dict.configProfile.replace('{name}', dict.presetWeb))).toHaveAttribute('aria-expanded', 'false');
    expect(button('WebP')).toHaveAttribute('aria-pressed', 'true');
    expect(screen.getByRole('slider', { name: dict.tabCompress })).toHaveValue('75');
    expect(button(dict.tabImagesToPdf)).toBeVisible();
  });

  it('hides the active profile dot when no profile is selected', () => {
    store.getState().applyCustomProfile('preset_none');
    render(<ImageConfigPanel />);
    expect(button(t.configNoProfile)).toBeVisible();
    expect(profileDot()).toBeNull();
  });

  it('hides the profile dot after a manual edit while showing the changed dimensions', () => {
    render(<ImageConfigPanel />);
    fireEvent.click(button(new RegExp(t.configDimensions)));
    fireEvent.click(button(t.resizePercentage));
    fireEvent.click(button(t.back));
    expect(store.getState().selectedImagePreset).toBe('custom');
    expect(button(t.presetCustom)).toBeVisible();
    expect(profileDot()).toBeNull();
    expect(button(new RegExp(t.configDimensions))).toHaveTextContent('50 %');
  });

  it('marks an active profile with a dot', () => {
    render(<ImageConfigPanel />);
    expect(button(t.configProfile.replace('{name}', t.presetWeb))).toBeVisible();
    expect(profileDot()).toBeInTheDocument();
  });

  it('changes quality, restores original format and resets to the configured default', () => {
    render(<ImageConfigPanel />);
    fireEvent.click(button('JPEG'));
    fireEvent.change(screen.getByRole('slider'), { target: { value: '63' } });
    expect(store.getState().imageOptions).toMatchObject({ format: 'Jpeg', quality: 63 });
    expect(button(t.presetCustom)).toBeVisible();
    fireEvent.click(button(t.tabConvert));
    fireEvent.click(button(new RegExp(t.keepOriginal)));
    expect(store.getState().imageOptions).toMatchObject({ format: 'Original', quality: 63 });
    fireEvent.click(button(t.reset));
    expect(store.getState().imageOptions).toEqual(getPresetOptions('web'));
  });

  it('edits, applies, updates and deletes a custom profile without discarding the current options', () => {
    render(<ImageConfigPanel />);
    fireEvent.click(button('PNG'));
    fireEvent.click(button(t.presetCustom));
    fireEvent.click(button(t.createProfile));
    fireEvent.change(screen.getByLabelText(t.profileNamePlaceholder), { target: { value: 'Blog' } });
    fireEvent.click(button(t.save));
    fireEvent.click(button(t.configProfile.replace('{name}', 'Blog')));
    fireEvent.click(button(t.renameProfile + ' · Blog'));
    fireEvent.change(screen.getByLabelText(t.profileNamePlaceholder), { target: { value: 'Site' } });
    fireEvent.click(button(t.save));
    fireEvent.click(button('Site'));
    expect(store.getState().imageOptions.format).toBe('Png');
    fireEvent.click(button('AVIF'));
    fireEvent.click(button(t.presetCustom));
    fireEvent.click(button(t.updateProfileWithCurrent + ' · Site'));
    expect(store.getState().customProfiles.find((profile) => profile.name === 'Site')?.options.format).toBe('Avif');
    fireEvent.click(button(t.deleteProfile + ' · Site'));
    expect(store.getState().customProfiles.some((profile) => profile.name === 'Site')).toBe(false);
    expect(store.getState().imageOptions.format).toBe('Avif');
    expect(button(t.presetCustom)).toBeVisible();
  });

  it('supports the preference for compression and converts a fractional target in MB to KB', () => {
    store.setState({ defaultImageTab: 'compress', imageOptions: { ...getPresetOptions('web'), format: 'Original' } });
    render(<ImageConfigPanel />);
    fireEvent.click(button(t.compressionModeTargetSize));
    fireEvent.click(button(t.mbUnit));
    fireEvent.change(screen.getByLabelText(t.targetSizeCustomLabel), { target: { value: '0.25' } });
    expect(store.getState().imageOptions.target_size_kb).toBe(256);
    fireEvent.click(screen.getByRole('switch'));
    expect(screen.queryByRole('slider')).toBeNull();
    fireEvent.click(screen.getByRole('switch'));
    fireEvent.click(button(t.compressionModeQuality));
    fireEvent.change(screen.getByRole('slider'), { target: { value: '72' } });
    expect(store.getState().imageOptions).toMatchObject({ quality: 72, compress: true, target_size_kb: null });
    fireEvent.click(button(t.compressionModeTargetSize));
    fireEvent.click(button(t.compressionModeQuality));
    fireEvent.click(button('WebP'));
    fireEvent.click(screen.getByRole('checkbox', { name: t.lossless }));
    expect(store.getState().imageOptions).toMatchObject({ lossless: true, target_size_kb: null });
  });

  it('synchronizes export tools, keyboard focus and cleanup with the store', () => {
    const { unmount } = render(<ImageConfigPanel />);
    const first = button(t.configProfile.replace('{name}', t.presetWeb));
    fireEvent.keyDown(first, { key: 'End' });
    expect(button(t.tabImagesToPdf)).toHaveFocus();
    fireEvent.click(button(t.tabImagesToPdf));
    expect(screen.getByRole('heading', { name: t.configCreatePdf })).toBeVisible();
    expect(store.getState().activeImageTab).toBe('to_pdf');
    fireEvent.keyDown(screen.getByLabelText(t.imagesToPdfOutputNameLabel), { key: 'Escape' });
    expect(store.getState().activeImageTab).toBe('presets');
    expect(button(t.tabImagesToPdf)).toHaveFocus();
    fireEvent.click(button(t.tabWatermark));
    expect(store.getState().activeImageTab).toBe('watermark');
    unmount();
    expect(store.getState().activeImageTab).toBe('presets');
  });

  it('resets PDF scope, exclusions, order and layout together', () => {
    const [first] = store.getState().files;
    store.setState({
      defaultImageTab: 'to_pdf',
      files: [first, { ...first, path: '/two.jpg', name: 'two.jpg' }],
      imagesToPdfScope: 'current',
      imagesToPdfExcluded: [first.path],
      imagesToPdfOrder: ['/two.jpg', first.path],
    });
    render(<ImageConfigPanel />);
    fireEvent.click(button(t.imagesToPdfSizeFit));
    fireEvent.click(button(t.reset));
    expect(store.getState()).toMatchObject({
      imagesToPdfScope: 'all', imagesToPdfOrder: [], imagesToPdfExcluded: [],
      imagesToPdfOptions: store.getInitialState().imagesToPdfOptions,
    });
    expect(screen.getByRole('checkbox', { name: first.name })).toBeChecked();
  });

  it('shows the active image watermark and resets it without changing the output format', () => {
    render(<ImageConfigPanel />);
    fireEvent.click(button(t.tabWatermark));
    const toggle = screen.getByRole('switch', { name: t.watermarkEnableLabel });
    expect(screen.getByLabelText(t.watermarkTextLabel)).toBeDisabled();
    fireEvent.click(toggle);
    fireEvent.change(screen.getByLabelText(t.watermarkTextLabel), { target: { value: 'Copy' } });
    fireEvent.click(button(t.back));
    fireEvent.click(button(new RegExp(t.tabWatermark + ' Copy')));
    fireEvent.click(button(t.reset));
    expect(store.getState().imageOptions).toMatchObject({ format: 'Webp', watermark: null });
    expect(screen.getByRole('switch', { name: t.watermarkEnableLabel })).not.toBeChecked();
    fireEvent.click(button(t.back));
    expect(button(t.tabWatermark)).toBeVisible();
  });

  it('exports a watermark-only image during PDF compression but blocks a second image batch', () => {
    const startBatch = vi.fn();
    store.setState({
      startBatch, defaultImageTab: 'watermark', imageOptions: getPresetOptions('none'),
      batchRunning: true, runningBatchTypes: { pdf: true },
    });
    render(<><ImageConfigPanel /><DestinationPicker /></>);
    expect(button(t.exportImage)).toBeDisabled();
    fireEvent.click(screen.getByRole('switch', { name: t.watermarkEnableLabel }));
    expect(button(t.exportImage)).toBeEnabled();
    fireEvent.keyDown(window, { key: 'Enter', ctrlKey: true });
    expect(startBatch).toHaveBeenCalledExactlyOnceWith({ overwrite: false });
    act(() => store.setState({ runningBatchTypes: { pdf: true, image: true } }));
    const exportingBtn = button(t.exportInProgress);
    expect(exportingBtn).toBeDisabled();
    expect(exportingBtn).toHaveAttribute('aria-busy', 'true');
    fireEvent.keyDown(window, { key: 'Enter', ctrlKey: true });
    expect(startBatch).toHaveBeenCalledTimes(1);
  });

  it('keeps the rotated ratio, resets just the dimensions, and exposes GPS controls', () => {
    store.setState({ imageOptions: { ...getPresetOptions('web'), rotation: 90 } });
    render(<ImageConfigPanel />);
    fireEvent.click(button(new RegExp(t.configDimensions)));
    fireEvent.change(screen.getByLabelText(t.maxWidth), { target: { value: '800' } });
    expect(screen.getByLabelText(t.maxHeight)).toHaveValue(1200);
    fireEvent.click(button(t.reset));
    expect(store.getState().imageOptions).toMatchObject({ resize_mode: { None: null }, rotation: 90, format: 'Webp' });
    fireEvent.click(button(t.back));
    fireEvent.click(button(new RegExp(t.tabPdfMetadata)));
    expect(screen.getByText(t.gpsDetectedBadge)).toBeVisible();
    fireEvent.click(button(new RegExp(t.metadataRemoveGps)));
    expect(store.getState().imageOptions.metadata_policy).toBe('RemoveGps');
  });

  it('activates quality 85 on lossy format selection and reserves No compression for Original/PNG', () => {
    store.setState({
      imageOptions: getPresetOptions('none'),
      preview: {
        data_url: 'data:image/jpeg;base64,',
        original_width: 800,
        original_height: 600,
        new_width: 800,
        new_height: 600,
        original_bytes: 120_000,
        estimated_bytes: 120_000,
        saved_percentage: 0,
        transparency_loss_warning: false,
        effective_quality: 72,
      },
    });
    render(<ImageConfigPanel />);
    expect(screen.queryByRole('slider')).toBeNull();
    expect(screen.getByText(t.noCompression)).toBeVisible();
    expect(screen.queryByText(/~72%/)).toBeNull();

    fireEvent.click(button('WebP'));
    expect(store.getState().imageOptions).toMatchObject({
      format: 'Webp',
      compress: true,
      quality: 85,
      lossless: false,
    });
    expect(screen.getByRole('slider')).toHaveValue('85');
    fireEvent.click(button(new RegExp(t.tabCompress)));
    expect(screen.queryByRole('switch')).toBeNull();
  });
});
