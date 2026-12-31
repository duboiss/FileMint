import { describe, it, expect, vi, beforeEach } from 'vitest';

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

import {
  getActiveFileProgress,
  getPresetOptions,
  hasActiveImageChanges,
  useFileMintStore,
} from './useFileMintStore';
import type { FileItem } from '../types';

const sampleImage: FileItem = {
  path: '/tmp/lamp.jpg',
  name: 'lamp.jpg',
  fileType: 'image',
  format: 'JPEG',
  sizeBytes: 146_300,
  width: 1440,
  height: 1440,
};

describe('Settings & calculation invariants across toggles', () => {
  beforeEach(() => {
    useFileMintStore.setState({
      files: [sampleImage],
      activePreviewIndex: 0,
      imageOptions: getPresetOptions('none'),
      activePdfTotalPages: 4,
    });
  });

  it('keeps built-in preset options internally coherent', () => {
    const none = getPresetOptions('none');
    expect(none.compress).toBe(false);
    expect(none.format).toBe('Original');
    expect(none.metadata_policy).toBe('KeepAll');
    expect(hasActiveImageChanges(none, sampleImage)).toBe(false);

    const quality = getPresetOptions('quality');
    expect(quality.compress).toBe(true);
    expect(quality.quality).toBe(92);
    expect(hasActiveImageChanges(quality, sampleImage)).toBe(true);

    const web = getPresetOptions('web');
    expect(web.compress).toBe(true);
    expect(web.format).toBe('Webp');
    expect(web.quality).toBeLessThan(quality.quality);

    const light = getPresetOptions('light');
    expect(light.compress).toBe(true);
    expect(light.format).toBe('Webp');
    expect(light.quality).toBeLessThan(web.quality);
  });

  it('handles image manipulation toggles and reset cleanly', () => {
    const store = useFileMintStore.getState();

    store.rotateClockwise();
    expect(useFileMintStore.getState().imageOptions.rotation).toBe(90);
    store.rotateClockwise();
    store.rotateClockwise();
    store.rotateClockwise();
    expect(useFileMintStore.getState().imageOptions.rotation).toBe(0);

    store.toggleFlipHorizontal();
    store.toggleFlipVertical();
    store.setColorFilter('invert');
    expect(useFileMintStore.getState().imageOptions.flip_horizontal).toBe(true);
    expect(useFileMintStore.getState().imageOptions.flip_vertical).toBe(true);
    expect(useFileMintStore.getState().imageOptions.color_filter).toBe('invert');

    store.resetManipulations();
    const after = useFileMintStore.getState().imageOptions;
    expect(after.rotation).toBe(0);
    expect(after.flip_horizontal).toBe(false);
    expect(after.flip_vertical).toBe(false);
    expect(after.color_filter).toBe('none');
  });

  it('normalizes PDF organize rotations and safely ignores out-of-bounds moves', () => {
    const store = useFileMintStore.getState();
    store.initPdfOrganizePages(4);

    store.rotatePdfOrganizePage('page-1', -90);
    expect(useFileMintStore.getState().pdfOrganizePages[0].rotation_delta).toBe(270);

    store.rotatePdfOrganizePage('page-1', 90);
    expect(useFileMintStore.getState().pdfOrganizePages[0].rotation_delta).toBe(0);

    store.movePdfOrganizePage(-1, 2);
    store.movePdfOrganizePage(0, 99);
    expect(useFileMintStore.getState().pdfOrganizePages.map((p) => p.page_number)).toEqual([
      1, 2, 3, 4,
    ]);

    store.movePdfOrganizePage(3, 1);
    expect(useFileMintStore.getState().pdfOrganizePages.map((p) => p.page_number)).toEqual([
      1, 4, 2, 3,
    ]);

    store.toggleDeletePdfOrganizePage('page-4');
    expect(
      useFileMintStore.getState().pdfOrganizePages.find((p) => p.id === 'page-4')?.deleted
    ).toBe(true);
    store.toggleDeletePdfOrganizePage('page-4');
    expect(
      useFileMintStore.getState().pdfOrganizePages.find((p) => p.id === 'page-4')?.deleted
    ).toBe(false);
  });

  it('toggles each PDF metadata strip and security permission flag independently', () => {
    const store = useFileMintStore.getState();

    store.setPdfMetadataStripOptions({ strip_info: false });
    let meta = useFileMintStore.getState().pdfMetadataStripOptions;
    expect(meta).toEqual({
      strip_info: false,
      strip_xmp: true,
      strip_thumbnails: true,
      strip_annotations: false,
    });

    store.setPdfMetadataStripOptions({ strip_annotations: true });
    meta = useFileMintStore.getState().pdfMetadataStripOptions;
    expect(meta.strip_info).toBe(false);
    expect(meta.strip_annotations).toBe(true);

    store.setPdfSecurityOptions({ allow_print: false, allow_modify: true });
    const sec = useFileMintStore.getState().pdfSecurityOptions;
    expect(sec.allow_print).toBe(false);
    expect(sec.allow_copy).toBe(true);
    expect(sec.allow_modify).toBe(true);
  });

  it('never drops to home while files remain and isolates concurrent batch progress', () => {
    const videoFile: FileItem = {
      path: '/tmp/clip.mp4',
      name: 'clip.mp4',
      fileType: 'video',
      format: 'MP4',
      sizeBytes: 25_000_000,
    };
    const imgProg = {
      current_index: 0,
      total_items: 1,
      current_file: 'lamp.jpg',
      success: true,
      error_message: null,
      saved_bytes: 0,
      file_progress: 0.9,
    };
    const vidProg = {
      current_index: 0,
      total_items: 1,
      current_file: 'clip.mp4',
      success: true,
      error_message: null,
      saved_bytes: 0,
      file_progress: 0.35,
    };

    useFileMintStore.setState({
      files: [videoFile, sampleImage],
      screen: 'config',
      activePreviewIndex: 0,
      runningBatchTypes: { video: true, image: true },
      batchRunning: true,
      batchProgress: imgProg,
      fileProgressMap: {
        'lamp.jpg': imgProg,
        'clip.mp4': vidProg,
      },
    });

    const state = useFileMintStore.getState();
    expect(
      getActiveFileProgress(
        videoFile,
        state.batchRunning,
        state.runningBatchTypes,
        state.batchProgress,
        state.fileProgressMap
      )?.file_progress
    ).toBe(0.35);

    state.setScreen('home');
    expect(useFileMintStore.getState().screen).toBe('config');

    state.resetToHome();
    expect(useFileMintStore.getState().screen).toBe('config');
    expect(useFileMintStore.getState().files).toHaveLength(2);
    expect(useFileMintStore.getState().runningBatchTypes).toEqual({ video: true, image: true });

    state.removeFile(0);
    expect(useFileMintStore.getState().files).toHaveLength(2);

    useFileMintStore.setState({ runningBatchTypes: { video: true } });
    state.clearFiles();
    expect(useFileMintStore.getState().screen).toBe('config');
    expect(useFileMintStore.getState().files.map((f) => f.name)).toEqual(['clip.mp4']);
  });
});
