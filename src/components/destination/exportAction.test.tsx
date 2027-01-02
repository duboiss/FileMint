// @vitest-environment jsdom
import { cleanup, fireEvent, render, screen } from '@testing-library/react';
import { afterEach, beforeEach, describe, expect, it, vi } from 'vitest';
import { demoPdf, demoPhotos } from '../../demo/files';
import { translations } from '../../i18n/translations';
import { getPresetOptions, useFileMintStore as store } from '../../store/useFileMintStore';
import { DestinationPicker } from '../DestinationPicker';
import { exportAction } from './exportAction';

// jsdom does not implement the native dialog lifecycle.
HTMLDialogElement.prototype.showModal ??= function () { this.open = true; };
HTMLDialogElement.prototype.close ??= function () { this.open = false; };

const t = translations.fr;

beforeEach(() => {
  store.setState({
    ...store.getInitialState(),
    t, files: [demoPhotos[0]], screen: 'config',
    imageOptions: getPresetOptions('web'), startBatch: vi.fn(),
  });
});

afterEach(cleanup);

describe('Studio export', () => {
  const shortcut = () => fireEvent.keyDown(window, { key: 'Enter', ctrlKey: true });

  it('does not start an unchanged image or submit while editing a destination', () => {
    store.setState({ imageOptions: getPresetOptions('none') });
    const { startBatch } = store.getState();
    render(<DestinationPicker />);
    shortcut();
    expect(startBatch).not.toHaveBeenCalled();
    cleanup();
    store.setState({ imageOptions: getPresetOptions('web') });
    render(<DestinationPicker />);
    fireEvent.click(screen.getByRole('button', { name: new RegExp(t.destinationAndNaming) }));
    shortcut();
    expect(startBatch).not.toHaveBeenCalled();
    fireEvent.click(screen.getAllByRole('button', { name: t.close })[0]);
    shortcut();
    expect(startBatch).toHaveBeenCalledExactlyOnceWith({ overwrite: false });
  });

  it('requires a fresh confirmation for both the keyboard and the button', () => {
    const { startBatch, destinationConfig } = store.getState();
    store.setState({ destinationConfig: { ...destinationConfig, mode: 'SameAsOriginal', naming_pattern: '{nom}' } });
    render(<DestinationPicker />);
    shortcut();
    expect(startBatch).not.toHaveBeenCalled();
    fireEvent.click(screen.getByRole('button', { name: t.confirm }));
    expect(startBatch).toHaveBeenCalledExactlyOnceWith({ overwrite: true });
    expect(store.getState().destinationConfig.overwrite_existing).toBe(false);
    fireEvent.click(screen.getByRole('button', { name: t.exportImage }));
    fireEvent.click(screen.getByRole('button', { name: t.cancel }));
    expect(startBatch).toHaveBeenCalledTimes(1);
  });

  it.each([
    ['merge', 'executePdfMerge'], ['split', 'executePdfSplit'], ['organize', 'executePdfOrganize'],
    ['security', 'executePdfSecurity'], ['metadata', 'executePdfMetadataStrip'],
    ['watermark', 'executePdfWatermark'], ['to_image', 'executePdfToImage'],
  ] as const)('routes PDF %s to its own operation', (pdfToolMode, method) => {
    const state = { ...store.getState(), files: [demoPdf], pdfToolMode };
    expect(exportAction(state).run).toBe(state[method]);
  });

  it('keeps page and password validation in the export action', () => {
    const state = { ...store.getState(), files: [demoPdf] };
    expect(exportAction({ ...state, pdfToolMode: 'merge' }).enabled).toBe(false);
    expect(exportAction({ ...state, pdfToolMode: 'to_image' }).enabled).toBe(false);
    expect(exportAction({ ...state, pdfToolMode: 'split', selectedPdfPages: [1] }).enabled).toBe(true);
    const options = { ...state.pdfSecurityOptions, password: 'a', confirmPassword: 'b' };
    expect(exportAction({ ...state, pdfToolMode: 'security', pdfSecurityOptions: options }).enabled).toBe(false);
  });

  it('ignores the inactive media type when selecting an action', () => {
    const state = { ...store.getState(), files: [...demoPhotos, demoPdf], pdfToolMode: 'split' as const };
    expect(exportAction({ ...state, activeImageTab: 'to_pdf' }).run).toBe(state.executeImagesToPdf);
    const image = exportAction({ ...state, activeImageTab: 'watermark' });
    expect(image.label).toBe(t.exportImages.replace('{count}', String(demoPhotos.length)));
    image.run();
    expect(state.startBatch).toHaveBeenCalledExactlyOnceWith({ overwrite: false });
    expect(exportAction({ ...state, activePreviewIndex: demoPhotos.length }).run).toBe(state.executePdfSplit);
  });

  it('counts the selected images for PDF export and allows current image even when excluded from the group', () => {
    const state = {
      ...store.getState(), files: [...demoPhotos, demoPdf], activeImageTab: 'to_pdf' as const,
      imagesToPdfExcluded: demoPhotos.map((file) => file.path),
    };
    expect(exportAction({ ...state, imagesToPdfScope: 'all' })).toMatchObject({
      enabled: false, label: `${t.imagesToPdfButton} (0)`,
    });
    expect(exportAction({ ...state, imagesToPdfScope: 'current' })).toMatchObject({
      enabled: true, label: `${t.imagesToPdfButton} (1)`,
    });
  });

  it('uses only the active video format and its encoder while an image batch runs', () => {
    const video = { ...demoPhotos[0], name: 'clip.mp4', fileType: 'video' as const };
    const state = {
      ...store.getState(), files: [video, ...demoPhotos], activeImageTab: 'to_pdf' as const,
      batchRunning: true, runningBatchTypes: { image: true },
    };
    expect(exportAction(state).enabled).toBe(false);
    const ffmpegStatus = {
      available: true, ffmpeg_path: null, ffprobe_path: null, version: null, source: null, encoders: ['libx264'],
    };
    expect(exportAction({ ...state, ffmpegStatus })).toMatchObject({ enabled: true, label: t.exportFile });
    expect(exportAction({ ...state, ffmpegStatus: { ...ffmpegStatus, encoders: ['libx265'] } }).enabled).toBe(false);
  });

  it('shows spinner, localized exporting label, and live progress while running', () => {
    store.setState({
      batchRunning: true,
      runningBatchTypes: { image: true },
      fileProgressMap: {
        [demoPhotos[0].name]: {
          current_index: 0,
          total_items: 1,
          current_file: demoPhotos[0].name,
          success: true,
          error_message: null,
          saved_bytes: 0,
          file_progress: 0.42,
        },
      },
    });
    render(<DestinationPicker />);
    const btn = screen.getByRole('button', { name: new RegExp(t.exportInProgress) });
    expect(btn.hasAttribute('disabled')).toBe(true);
    expect(btn.getAttribute('aria-busy')).toBe('true');
    expect(btn.textContent).toContain('42%');
    expect(btn.querySelector('.animate-spin')).not.toBeNull();
  });

  it('avoids jumping to 99% when the first file of a multi-file batch finishes', () => {
    store.setState({
      files: demoPhotos.slice(0, 2),
      activePreviewIndex: 1,
      batchRunning: true,
      runningBatchTypes: { image: true },
      fileProgressMap: {
        [demoPhotos[0].name]: {
          current_index: 1,
          total_items: 2,
          current_file: demoPhotos[0].name,
          success: true,
          error_message: null,
          saved_bytes: 0,
          file_progress: 1,
        },
      },
    });
    render(<DestinationPicker />);
    const btn = screen.getByRole('button', { name: new RegExp(t.exportInProgress) });
    expect(btn.textContent).toContain('50%');
  });

  it('hides frozen 0% while a single-file export has not reported progress yet', () => {
    store.setState({
      batchRunning: true,
      runningBatchTypes: { image: true },
      fileProgressMap: {
        [demoPhotos[0].name]: {
          current_index: 0,
          total_items: 1,
          current_file: demoPhotos[0].name,
          success: true,
          error_message: null,
          saved_bytes: 0,
          file_progress: 0,
        },
      },
    });
    render(<DestinationPicker />);
    const btn = screen.getByRole('button', { name: new RegExp(t.exportInProgress) });
    expect(btn.textContent).not.toContain('0%');
    expect(btn.querySelector('.animate-spin')).not.toBeNull();
  });

  it('disables PDF compression export when a single PDF cannot be reduced further', () => {
    const state = {
      ...store.getState(),
      files: [demoPdf],
      pdfToolMode: 'compress' as const,
      previewLoading: false,
      preview: {
        data_url: 'data:image/png;base64,',
        original_width: 595,
        original_height: 842,
        new_width: 595,
        new_height: 842,
        original_bytes: demoPdf.sizeBytes,
        estimated_bytes: demoPdf.sizeBytes,
        saved_percentage: 0,
        transparency_loss_warning: false,
      },
    };
    expect(exportAction(state)).toMatchObject({ enabled: false, disabledReason: t.pdfAlreadyOptimal });
    // Stay disabled while re-checking the same already-optimal PDF to prevent an enabled flash.
    expect(exportAction({ ...state, previewLoading: true })).toMatchObject({
      enabled: false,
      disabledReason: t.pdfAlreadyOptimal,
    });
    // Multi-PDF batches remain enabled because other PDFs may still compress.
    expect(exportAction({ ...state, files: [demoPdf, { ...demoPdf, path: '/other.pdf', name: 'other.pdf' }] }).enabled).toBe(true);
    // Single PDF remains enabled when preview indicates savings.
    expect(exportAction({ ...state, preview: { ...state.preview, estimated_bytes: demoPdf.sizeBytes - 10_000, saved_percentage: 10 } }).enabled).toBe(true);
  });
});
