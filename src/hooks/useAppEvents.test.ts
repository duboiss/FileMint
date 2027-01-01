// @vitest-environment jsdom
import { cleanup, renderHook } from '@testing-library/react';
import { afterEach, beforeEach, describe, expect, it, vi } from 'vitest';
import { invoke } from '@tauri-apps/api/core';
import { getPresetOptions, useFileMintStore as store } from '../store/useFileMintStore';
import { useAppEvents } from './useAppEvents';

vi.mock('@tauri-apps/api/core', () => ({ invoke: vi.fn() }));
vi.mock('@tauri-apps/api/event', () => ({ listen: async () => () => {} }));
vi.mock('@tauri-apps/api/window', () => ({ getCurrentWindow: () => ({ show: vi.fn() }) }));

beforeEach(() => {
  localStorage.clear();
  store.setState({
    ...store.getInitialState(),
    initSettings: vi.fn(), checkUpdates: vi.fn(), checkFfmpegAvailability: vi.fn(),
    refreshPreview: vi.fn(),
  });
});

afterEach(() => {
  cleanup();
  vi.unstubAllGlobals();
  vi.resetAllMocks();
  window.history.replaceState(null, '', '/');
});

describe('Startup isolation', () => {
  it('opens an empty studio with the original file settings on a fresh install', () => {
    renderHook(useAppEvents);
    expect(store.getState()).toMatchObject({
      screen: 'home', files: [], quickDropFiles: [], batchSummary: null, showWelcomeModal: true,
      defaultImagePreset: 'preset_none', activeCustomProfileId: 'preset_none',
      imageOptions: getPresetOptions('none'),
    });
  });

  it('ignores screenshot URLs in Tauri even when running the development frontend', () => {
    vi.stubGlobal('__TAURI_INTERNALS__', { ipc: vi.fn() });
    vi.mocked(invoke).mockResolvedValue([]);
    window.history.replaceState(null, '', '/?demo=results&lang=es&theme=light');
    store.setState({ language: 'fr', theme: 'dark', defaultImagePreset: 'preset_quality' });
    store.getState().applyCustomProfile('preset_quality');
    renderHook(useAppEvents);

    expect(invoke).toHaveBeenCalledWith('get_cli_files');
    expect(store.getState()).toMatchObject({
      screen: 'home', files: [], batchSummary: null, showWelcomeModal: true,
      language: 'fr', theme: 'dark', defaultImagePreset: 'preset_quality',
      activeCustomProfileId: 'preset_quality', imageOptions: getPresetOptions('quality'),
    });
  });

  it('keeps browser screenshot overrides out of saved preferences', () => {
    localStorage.setItem('filemint_default_preset', 'preset_light');
    localStorage.setItem('filemint_theme', 'dark');
    localStorage.setItem('filemint_language', 'fr');
    store.setState({ defaultImagePreset: 'preset_light' });
    window.history.replaceState(null, '', '/?demo=image&lang=en&theme=light');
    renderHook(useAppEvents);

    expect(store.getState()).toMatchObject({
      screen: 'config', language: 'en', theme: 'light', activeCustomProfileId: 'preset_web',
      defaultImagePreset: 'preset_light',
    });
    expect(store.getState().files).toHaveLength(6);
    expect(localStorage.getItem('filemint_default_preset')).toBe('preset_light');
    expect(localStorage.getItem('filemint_theme')).toBe('dark');
    expect(localStorage.getItem('filemint_language')).toBe('fr');
    expect(localStorage.getItem('filemint_custom_presets')).toBeNull();
  });
});
