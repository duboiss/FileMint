import { useEffect, useState } from 'react';
import { listen } from '@tauri-apps/api/event';
import { invoke } from '@tauri-apps/api/core';
import { getCurrentWindow } from '@tauri-apps/api/window';
import { isTauriEnv, useFileMintStore } from '../store/useFileMintStore';
import type { ProgressEventPayload, WatchProcessedEvent, UpdateProgressPayload } from '../types';
import { initializeDemo } from '../demo/initialize';
import { pickFiles } from '../utils/pickFiles';

const store = useFileMintStore;
const UPDATE_INTERVAL_MS = 3 * 60 * 60 * 1000;

function canImport() {
  const { screen, batchRunning, quickDropRunning } = store.getState();
  return !quickDropRunning && !(screen === 'results' && batchRunning);
}

function receiveFiles(paths: string[]) {
  const state = store.getState();
  if (!paths.length || !canImport()) return;
  if (state.screen === 'quick_drop') void state.addQuickDropFiles(paths);
  else void state.addFiles(paths);
}

function subscribe(setDragging: (active: boolean) => void) {
  const subscriptions = [
    listen<ProgressEventPayload>('filemint://batch-progress', ({ payload }) => {
      store.setState((state) => ({
        batchProgress: payload,
        fileProgressMap: payload.current_file
          ? { ...state.fileProgressMap, [payload.current_file]: payload }
          : state.fileProgressMap,
      }));
    }),
    listen<string[]>('filemint://cli-files', ({ payload }) => receiveFiles(payload)),
    listen('tauri://drag-enter', () => setDragging(true)),
    listen('tauri://drag-leave', () => setDragging(false)),
    listen<{ paths: string[] }>('tauri://drag-drop', ({ payload }) => {
      setDragging(false);
      receiveFiles(payload.paths);
    }),
    listen<WatchProcessedEvent>('filemint://watch-file-processed', ({ payload }) => {
      if (payload.success) store.getState().recordWatchProcessed(payload);
    }),
    listen<UpdateProgressPayload>('filemint://update-download-progress', ({ payload }) => {
      store.setState({ updateProgress: payload.percent });
    }),
    listen('filemint://open-quick-drop', () => {
      store.getState().openQuickDropMode();
    }),
    listen('filemint://stats-updated', () => {
      void store.getState().initSettings();
    }),
  ];
  return () => {
    for (const subscription of subscriptions) void subscription.then((unlisten) => unlisten());
  };
}

function openShortcut(event: KeyboardEvent) {
  if (!(event.ctrlKey || event.metaKey) || event.key.toLowerCase() !== 'o') return;
  event.preventDefault();
  if (!canImport() || document.querySelector('dialog[open], [aria-modal=true]')) return;
  void pickFiles();
}

export function useAppEvents() {
  const [dragging, setDragging] = useState(false);
  useEffect(() => {
    window.addEventListener('keydown', openShortcut);
    const unsubscribe = isTauriEnv() ? subscribe(setDragging) : undefined;
    void store.getState().checkUpdates();
    const updates = window.setInterval(() => void store.getState().checkUpdates(), UPDATE_INTERVAL_MS);
    void store.getState().initSettings();
    void store.getState().checkFfmpegAvailability();
    if (isTauriEnv()) {
      void getCurrentWindow().show();
      void invoke<string[]>('get_cli_files').then(receiveFiles).catch(console.warn);
    } else if (__FILEMINT_DEMO__) {
      initializeDemo(new URLSearchParams(window.location.search));
    }
    return () => {
      unsubscribe?.();
      window.clearInterval(updates);
      window.removeEventListener('keydown', openShortcut);
    };
  }, []);
  return dragging;
}
