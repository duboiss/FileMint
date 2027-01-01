// @vitest-environment jsdom
import { invoke } from '@tauri-apps/api/core';
import { afterEach, beforeEach, describe, expect, it, vi } from 'vitest';
import { demoPdf, demoPhotos } from '../../demo/files';
import { demoSummary } from '../../demo/summary';
import type { BatchSummary, FileItem } from '../../types';
import { getPresetOptions, useFileMintStore as store } from '../useFileMintStore';

vi.mock('@tauri-apps/api/core', () => ({ invoke: vi.fn() }));

const video: FileItem = {
  path: '/in/clip.mov', name: 'clip.mov', fileType: 'video', format: 'MOV', sizeBytes: 10000,
};

function pendingBatch() {
  let finish!: (summary: BatchSummary) => void;
  const promise = new Promise<BatchSummary>((resolve) => { finish = resolve; });
  vi.mocked(invoke).mockReturnValueOnce(promise);
  return finish;
}

function summary(file: FileItem): BatchSummary {
  return {
    total_items: 1, success_count: 1, failure_count: 0, cancelled: false,
    total_original_bytes: 10000, total_final_bytes: 6000, total_saved_bytes: 4000,
    items: [{
      file_name: file.name, original_size: 10000, final_size: 6000,
      output_path: '/out/' + file.name, success: true, error: null,
    }],
  };
}

beforeEach(() => {
  vi.useFakeTimers();
  vi.stubGlobal('__TAURI_INTERNALS__', { ipc: vi.fn() });
  store.setState({
    ...store.getInitialState(), screen: 'config', files: [video, demoPdf, demoPhotos[0]],
    imageOptions: getPresetOptions('web'), recordBatchCompletion: vi.fn(),
  });
});

afterEach(() => {
  vi.clearAllTimers();
  vi.useRealTimers();
  vi.unstubAllGlobals();
  vi.resetAllMocks();
});

describe('Studio batches', () => {
  it('groups by active type, applies overwrite once and preserves an open result when another type finishes', async () => {
    const { startBatch, destinationConfig, videoOptions, pdfOptions } = store.getState();
    const finishVideo = pendingBatch();
    const videoRun = startBatch({ overwrite: true });
    await startBatch();
    expect(invoke).toHaveBeenCalledExactlyOnceWith('start_batch_processing', {
      request: {
        items: [{ input_path: video.path, action: { Video: videoOptions } }],
        destination: { ...destinationConfig, overwrite_existing: true },
      },
    });

    store.setState({ activePreviewIndex: 1 });
    const finishPdf = pendingBatch();
    const pdfRun = startBatch();
    expect(invoke).toHaveBeenLastCalledWith('start_batch_processing', {
      request: {
        items: [{ input_path: demoPdf.path, action: { Pdf: pdfOptions } }],
        destination: { ...destinationConfig, overwrite_existing: false },
      },
    });
    expect(store.getState()).toMatchObject({
      screen: 'config', batchRunning: true, runningBatchTypes: { pdf: true, video: true },
      destinationConfig: { overwrite_existing: false },
    });

    const pdfResult = summary(demoPdf);
    finishPdf(pdfResult);
    await pdfRun;
    expect(store.getState()).toMatchObject({
      screen: 'results', batchRunning: true, batchSummary: pdfResult,
      batchProgress: { current_file: video.name },
    });
    expect(store.getState().runningBatchTypes).toEqual({ video: true });
    expect(Object.keys(store.getState().fileProgressMap)).toEqual([video.name]);

    finishVideo(summary(video));
    await videoRun;
    expect(store.getState().batchSummary).toBe(pdfResult);
    expect(store.getState()).toMatchObject({
      screen: 'results', batchRunning: false, batchProgress: null, appToast: { type: 'success' },
    });
    expect(store.getState().fileProgressMap).toEqual({});
  });

  it('cancels just the requested type and ignores late replies after a restart', async () => {
    const { startBatch, cancelBatch, t } = store.getState();
    const finishFirst = pendingBatch();
    const first = startBatch();
    store.setState({ activePreviewIndex: 1 });
    const finishPdf = pendingBatch();
    const pdf = startBatch();
    await cancelBatch('video');
    expect(invoke).toHaveBeenLastCalledWith('cancel_batch_processing', { batchType: 'video' });
    expect(store.getState().runningBatchTypes).toEqual({ pdf: true });
    expect(Object.keys(store.getState().fileProgressMap)).toEqual([demoPdf.name]);
    expect(store.getState().appToast?.title).toBe(t.batchCancelled);

    store.setState({ activePreviewIndex: 0 });
    const finishSecond = pendingBatch();
    const second = startBatch();
    finishFirst({ ...summary(video), cancelled: true });
    await first;
    expect(store.getState().runningBatchTypes).toEqual({ pdf: true, video: true });
    expect(store.getState().batchProgress?.current_file).toBe(video.name);
    await cancelBatch();
    expect(invoke).toHaveBeenLastCalledWith('cancel_batch_processing', { batchType: null });
    finishPdf({ ...summary(demoPdf), cancelled: true });
    finishSecond({ ...summary(video), cancelled: true });
    await Promise.all([pdf, second]);
    expect(store.getState().runningBatchTypes).toEqual({});
    expect(store.getState()).toMatchObject({
      screen: 'config', batchRunning: false, batchSummary: null, batchProgress: null,
    });
  });

  it('reports a failed batch without interrupting another and uses a toast for a single image', async () => {
    const { startBatch, t } = store.getState();
    const finishVideo = pendingBatch();
    const background = startBatch();
    store.setState({ activePreviewIndex: 2 });
    vi.mocked(invoke).mockRejectedValueOnce(new Error('Disk full'));
    await startBatch();
    expect(store.getState().appToast).toMatchObject({
      title: t.batchFailed, type: 'error', description: 'Error: Disk full',
    });
    expect(store.getState().runningBatchTypes).toEqual({ video: true });

    vi.mocked(invoke).mockResolvedValueOnce(summary(demoPhotos[0]));
    await startBatch();
    expect(store.getState()).toMatchObject({
      screen: 'config', batchSummary: null, batchRunning: true,
      appToast: { type: 'success', title: t.batchCompleted, description: expect.stringContaining('40%') },
    });

    vi.mocked(invoke).mockResolvedValueOnce({
      total_items: 1, success_count: 1, failure_count: 0, cancelled: false,
      total_original_bytes: 10000, total_final_bytes: 12000, total_saved_bytes: 0,
      items: [{
        file_name: demoPhotos[0].name, original_size: 10000, final_size: 12000,
        output_path: '/out/' + demoPhotos[0].name, success: true, error: null,
      }],
    });
    await startBatch();
    expect(store.getState()).toMatchObject({
      screen: 'config', batchSummary: null, batchRunning: true,
      appToast: { type: 'warning', title: t.batchCompleted, description: expect.stringContaining('+20%') },
    });

    finishVideo(summary(video));
    await background;
    expect(store.getState().screen).toBe('config');
    expect(store.getState().batchSummary).toEqual(summary(video));
  });

  it('uses the demo estimates only for the selected type and stops cancelled simulations', async () => {
    vi.unstubAllGlobals();
    const photos = demoPhotos.slice(0, 2);
    store.setState({ files: [...photos, demoPdf], activePreviewIndex: 2 });
    const { startBatch, cancelBatch, recordBatchCompletion } = store.getState();
    const pdf = startBatch();
    store.setState({ activePreviewIndex: 0 });
    const expected = demoSummary({ ...store.getState(), files: photos });
    const images = startBatch();
    await cancelBatch('pdf');
    await vi.advanceTimersByTimeAsync(200);
    expect(store.getState().batchProgress).toMatchObject({
      total_items: 2, current_index: 1, current_file: photos[0].name,
      saved_bytes: photos[0].sizeBytes - expected.items[0].final_size,
    });
    await vi.advanceTimersByTimeAsync(200);
    await Promise.all([pdf, images]);
    expect(recordBatchCompletion).toHaveBeenCalledExactlyOnceWith(expected);
    expect(store.getState()).toMatchObject({ batchSummary: expected, screen: 'results', batchRunning: false });
  });
});
