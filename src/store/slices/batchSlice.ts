import { invoke } from '@tauri-apps/api/core';
import { runDemoBatch } from '../../demo/summary';
import type { BatchSummary, FileItem, ProgressEventPayload } from '../../types';
import { formatFileSize, isTauriEnv } from '../helpers';
import { setPdfToImageCancelled } from '../runtime';
import type { BatchType, FileMintState, StoreGet, StoreSet } from '../types';

function finishType(state: FileMintState, type: BatchType) {
  const runningBatchTypes = { ...state.runningBatchTypes };
  delete runningBatchTypes[type];
  const batchRunning = Object.values(runningBatchTypes).some(Boolean);
  const fileProgressMap = { ...state.fileProgressMap };
  for (const file of state.files) {
    if (file.fileType === type) delete fileProgressMap[file.name];
  }
  const current = state.batchProgress?.current_file;
  const remaining = current ? fileProgressMap[current] : undefined;
  return {
    runningBatchTypes, batchRunning, fileProgressMap: batchRunning ? fileProgressMap : {},
    batchProgress: batchRunning ? remaining ?? Object.values(fileProgressMap)[0] ?? null : null,
  };
}

function runNativeBatch(state: FileMintState, files: FileItem[], type: BatchType, overwrite: boolean) {
  const action = type === 'image' ? { Image: state.imageOptions }
    : type === 'video' ? { Video: state.videoOptions } : { Pdf: state.pdfOptions };
  const customPdfPattern = type === 'pdf' ? state.pdfOutputNames.compress?.trim() : '';
  const destination = customPdfPattern
    ? {
        ...state.destinationConfig,
        naming_pattern: customPdfPattern.replace(/\.pdf$/i, ''),
        overwrite_existing: overwrite,
      }
    : { ...state.destinationConfig, overwrite_existing: overwrite };
  return invoke<BatchSummary>('start_batch_processing', {
    request: {
      items: files.map((file) => ({ input_path: file.path, action })),
      destination,
    },
  });
}

function completeBatch(
  state: FileMintState, set: StoreSet, type: BatchType, files: FileItem[], summary: BatchSummary
) {
  const { t, language, showAppToast, screen } = state;
  const finished = finishType(state, type);
  if (summary.cancelled) {
    set(finished);
    showAppToast(t.batchCancelled, undefined, 'info');
    return;
  }

  if (type === 'image' && files.length === 1 && summary.failure_count === 0) {
    const item = summary.items[0];
    const grew = Boolean(item && item.original_size > 0 && item.final_size > item.original_size);
    const percentage = item && item.original_size > 0
      ? grew
        ? ` (+${Math.round(100 * (item.final_size - item.original_size) / item.original_size)}%)`
        : summary.total_saved_bytes > 0
        ? ` (-${Math.round(100 * summary.total_saved_bytes / summary.total_original_bytes)}%)`
        : ''
      : '';
    const detail = item
      ? `${formatFileSize(item.original_size, language)} → ${formatFileSize(item.final_size, language)}${percentage}`
      : undefined;
    set(finished);
    showAppToast(t.batchCompleted, detail, grew ? 'warning' : 'success');
    return;
  }

  // A background batch must not navigate away from another file or replace open results.
  const active = state.files[state.activePreviewIndex];
  const showResults = screen === 'config' && files.some((file) => file.path === active?.path);
  set({
    ...finished,
    batchSummary: screen === 'results' && state.batchSummary ? state.batchSummary : summary,
    ...(showResults ? { screen: 'results' as const } : {}),
  });
  if (!showResults) {
    if (summary.failure_count > 0) {
      showAppToast(summary.success_count ? t.batchPartial : t.batchFailed, undefined, 'error');
    } else {
      showAppToast(t.batchCompleted, undefined, 'success');
    }
  }
}

export function createBatchSlice(set: StoreSet, get: StoreGet) {
  // A cancelled batch can return after another batch of the same type has started.
  const runs = new Map<BatchType, symbol>();

  return {
    batchRunning: false,
    runningBatchTypes: {},
    batchProgress: null,
    fileProgressMap: {},
    batchSummary: null,

    startBatch: async ({ overwrite = false } = {}) => {
      const state = get();
      const active = state.files[state.activePreviewIndex] ?? state.files[0];
      const type = active?.fileType;
      if (!type || type === 'unknown' || state.runningBatchTypes[type]) return;
      if (type === 'pdf' && state.pdfToolMode !== 'compress') {
        const tools = {
          merge: state.executePdfMerge,
          split: state.executePdfSplit,
          to_image: state.executePdfToImage,
          organize: state.executePdfOrganize,
          metadata: state.executePdfMetadataStrip,
          security: state.executePdfSecurity,
          watermark: state.executePdfWatermark,
        };
        // Dedicated PDF tools use the foreground progress screen and manage batchRunning directly.
        if (state.batchRunning) {
          get().showAppToast(state.t.batchAlreadyRunning, undefined, 'info');
          return;
        }
        await tools[state.pdfToolMode]();
        return;
      }

      const files = state.files.filter((file) => file.fileType === type);
      const token = Symbol(type);
      runs.set(type, token);
      const isCurrent = () => runs.get(type) === token;
      const progress: ProgressEventPayload = {
        current_index: 0, total_items: files.length, current_file: files[0].name,
        success: true, error_message: null, saved_bytes: 0, file_progress: 0,
      };
      set({
        runningBatchTypes: { ...state.runningBatchTypes, [type]: true },
        batchRunning: true,
        batchProgress: progress,
        fileProgressMap: { ...state.fileProgressMap, [progress.current_file]: progress },
        batchSummary: state.screen === 'results' ? state.batchSummary : null,
      });

      const run = __FILEMINT_DEMO__ && !isTauriEnv()
        ? () => runDemoBatch(state, files, set, isCurrent)
        : () => runNativeBatch(state, files, type, overwrite);
      try {
        const summary = await run();
        if (!summary) return;
        get().recordBatchCompletion(summary);
        if (isCurrent()) completeBatch(get(), set, type, files, summary);
      } catch (error) {
        if (!isCurrent()) return;
        set(finishType(get(), type));
        get().showAppToast(get().t.batchFailed, String(error), 'error');
      } finally {
        if (isCurrent()) runs.delete(type);
      }
    },

    cancelBatch: async (batchType?: BatchType) => {
      if (!batchType || batchType === 'pdf') setPdfToImageCancelled(true);
      const types = batchType ? [batchType] : Object.keys(get().runningBatchTypes) as BatchType[];
      const pending = types.map((type) => ({ type, token: runs.get(type) }));
      try {
        if (isTauriEnv()) await invoke('cancel_batch_processing', { batchType: batchType ?? null });
        // Dedicated PDF tools don't register a token in `runs`, so they keep progress visible
        // until their own cancellation summary finishes.
        for (const { type, token } of pending) {
          if (!token || !get().runningBatchTypes[type] || runs.get(type) !== token) continue;
          runs.delete(type);
          set(finishType(get(), type));
          get().showAppToast(get().t.batchCancelled, undefined, 'info');
        }
      } catch (error) {
        get().showAppToast(get().t.batchFailed, String(error), 'error');
      }
    },
  };
}
