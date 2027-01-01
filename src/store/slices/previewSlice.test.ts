// @vitest-environment jsdom
import { afterEach, beforeEach, describe, expect, it, vi } from 'vitest';
import { invoke } from '@tauri-apps/api/core';
import { demoPdf, demoPhotos } from '../../demo/files';
import { estimateDemoImage } from '../../demo/preview';
import { clearPreviewDebounce } from '../runtime';
import { getPresetOptions, useFileMintStore as store } from '../useFileMintStore';

vi.mock('@tauri-apps/api/core', () => ({ invoke: vi.fn() }));

const options = getPresetOptions('web');
const result = (index: number) => estimateDemoImage(demoPhotos[index], options);

beforeEach(() => {
  vi.stubGlobal('__TAURI_INTERNALS__', { ipc: vi.fn() });
  store.setState({
    ...store.getInitialState(),
    files: demoPhotos.slice(0, 3), screen: 'config', imageOptions: options,
  });
});

afterEach(() => {
  clearPreviewDebounce();
  vi.unstubAllGlobals();
  vi.clearAllMocks();
});

describe('Studio file selection', () => {
  it('does not decode the same image again when removing an earlier thumbnail', () => {
    store.setState({ activePreviewIndex: 2, preview: result(2) });
    store.getState().removeFile(0);
    const { files, activePreviewIndex, preview } = store.getState();
    expect(files[activePreviewIndex]).toBe(demoPhotos[2]);
    expect(preview).toEqual(result(2));
    expect(invoke).not.toHaveBeenCalled();
  });

  it('ignores late replies once the user has cleared the filmstrip', async () => {
    vi.mocked(invoke).mockResolvedValueOnce(result(0));
    const pending = store.getState().refreshPreview();
    store.getState().clearFiles();
    await pending;
    expect(store.getState()).toMatchObject({
      files: [], screen: 'home', preview: null, previewLoading: false, activePreviewIndex: 0,
    });
  });

  it('keeps the newer preview and clears page selection from the previous document', async () => {
    let finish!: (preview: ReturnType<typeof result>) => void;
    vi.mocked(invoke).mockReturnValueOnce(new Promise((resolve) => { finish = resolve; }))
      .mockResolvedValueOnce(result(1));
    store.setState({ selectedPdfPages: [1, 3], activePdfTotalPages: 3, pdfPageRangeInput: '1,3' });
    const pending = store.getState().refreshPreview();
    store.getState().setActivePreviewIndex(1);
    finish(result(0));
    await pending;
    expect(store.getState()).toMatchObject({
      preview: result(1), activePreviewIndex: 1, selectedPdfPages: [], pdfPageRangeInput: '',
    });
  });

  it('keeps the active preview and PDF order when clearing only idle types', () => {
    store.setState({
      files: [demoPdf, ...demoPhotos], activePreviewIndex: 2, preview: result(1),
      pdfMergeOrder: [demoPdf.path], runningBatchTypes: { image: true }, batchRunning: true,
    });
    store.getState().clearFiles();
    expect(store.getState()).toMatchObject({
      screen: 'config', files: demoPhotos, activePreviewIndex: 1,
      pdfMergeOrder: [], preview: result(1), appToast: { type: 'info' },
    });
    expect(invoke).not.toHaveBeenCalled();
  });

  it('deduplicates a native video drop and clears old PDF state on reopening the video from results', async () => {
    const video = { path: '/in/clip.mp4', name: 'clip.mp4', file_type: 'video', size_bytes: 1500, format: 'MP4' };
    vi.mocked(invoke).mockResolvedValueOnce([video, video]).mockResolvedValueOnce([video]);
    store.setState({ files: [demoPdf], activePreviewIndex: 0, pdfMergeOrder: [demoPdf.path] });
    await store.getState().addFiles([video.path, video.path]);
    expect(store.getState().files).toHaveLength(2);
    expect(store.getState().files[1]).toMatchObject({ fileType: 'video', sizeBytes: 1500 });
    store.setState({
      screen: 'results', activePreviewIndex: 0, selectedPdfPages: [2], activePdfTotalPages: 3,
      preview: result(0), pdfPageRangeInput: '2',
    });
    await store.getState().addFiles([video.path]);
    expect(store.getState()).toMatchObject({
      screen: 'config', activePreviewIndex: 1, preview: null, previewLoading: false,
      selectedPdfPages: [], activePdfTotalPages: 0, pdfPageRangeInput: '', pdfMergeOrder: [demoPdf.path],
    });
    expect(invoke).toHaveBeenCalledTimes(2);
  });
});
