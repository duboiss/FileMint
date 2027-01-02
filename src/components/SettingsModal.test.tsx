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

vi.mock('@tauri-apps/plugin-dialog', () => ({
  save: vi.fn(),
  open: vi.fn(),
}));

vi.mock('@tauri-apps/plugin-fs', () => ({
  writeTextFile: vi.fn(),
}));

import { SettingsModal } from './SettingsModal';
import { useFileMintStore } from '../store/useFileMintStore';
import { translations } from '../i18n/translations';

describe('SettingsModal UI flows', () => {
  beforeEach(() => {
    useFileMintStore.setState({
      settingsOpen: false,
      language: 'fr',
      t: translations.fr,
    });
  });

  afterEach(() => {
    cleanup();
  });

  it('does not render dialog when settingsOpen is false', () => {
    render(<SettingsModal />);
    expect(screen.queryByRole('dialog')).not.toBeInTheDocument();
  });

  it('renders accessible dialog when open and closes on Escape', () => {
    useFileMintStore.setState({ settingsOpen: true });
    render(<SettingsModal />);

    const dialog = screen.getByRole('dialog');
    expect(dialog).toBeInTheDocument();
    expect(dialog).toHaveAttribute('aria-modal', 'true');
    expect(screen.getByText(translations.fr.settingsTitle)).toBeInTheDocument();

    fireEvent.keyDown(window, { key: 'Escape' });
    expect(useFileMintStore.getState().settingsOpen).toBe(false);
  });

  it('closes when clicking the close icon button', () => {
    useFileMintStore.setState({ settingsOpen: true });
    render(<SettingsModal />);

    fireEvent.click(screen.getAllByRole('button', { name: translations.fr.close })[0]);
    expect(useFileMintStore.getState().settingsOpen).toBe(false);
  });

  it('switches language live inside settings', () => {
    useFileMintStore.setState({ settingsOpen: true });
    render(<SettingsModal />);

    fireEvent.click(screen.getByRole('button', { name: translations.fr.english }));
    expect(useFileMintStore.getState().language).toBe('en');
    expect(screen.getByText(translations.en.settingsTitle)).toBeInTheDocument();
  });

  it('traps focus inside the modal and restores focus to trigger on close', () => {
    const trigger = document.createElement('button');
    trigger.textContent = 'Open settings';
    document.body.appendChild(trigger);
    trigger.focus();

    useFileMintStore.setState({ settingsOpen: true });
    const { unmount } = render(<SettingsModal />);

    const dialog = screen.getByRole('dialog');
    expect(dialog.contains(document.activeElement)).toBe(true);

    // Shift+Tab from first focusable element wraps to last focusable element inside dialog
    fireEvent.keyDown(document, { key: 'Tab', shiftKey: true });
    expect(dialog.contains(document.activeElement)).toBe(true);

    unmount();
    expect(document.activeElement).toBe(trigger);
    trigger.remove();
  });

  it('applies themes and the file selection preference immediately', () => {
    useFileMintStore.setState({ settingsOpen: true, theme: 'dark', autoSwitchToFile: false });
    render(<SettingsModal />);
    const t = translations.fr;
    fireEvent.click(screen.getByRole('button', { name: t.themeLight }));
    expect(document.documentElement.classList.contains('dark')).toBe(false);
    expect(useFileMintStore.getState().theme).toBe('light');
    fireEvent.click(screen.getByRole('button', { name: t.themeDark }));
    expect(document.documentElement.classList.contains('dark')).toBe(true);
    fireEvent.click(screen.getByRole('switch', { name: t.autoSwitchToFileLabel }));
    expect(useFileMintStore.getState().autoSwitchToFile).toBe(true);
  });

  it('opens the watched folders directly and returns to the same dialog after switching sections', () => {
    useFileMintStore.setState({ settingsOpen: true, watchFolders: [] });
    render(<SettingsModal initialSection="watch" />);
    const t = translations.fr;
    expect(screen.getByRole('button', { name: t.addWatchFolder })).toBeVisible();
    fireEvent.click(screen.getByRole('button', { name: t.privacyTab }));
    expect(screen.getByText(t.privacySection)).toBeVisible();
    expect(screen.getByText(t.watchFolderEmpty)).not.toBeVisible();
  });

  it('configures PDF and video profiles per watched folder rule and disables video when FFmpeg is missing', () => {
    const t = translations.fr;
    const rule = {
      id: 'watch_1',
      name: 'Exports',
      enabled: true,
      watch_path: 'C:\\Drop',
      output_path: null,
      delete_source: false,
      profile_id: null,
      pdf_profile_id: null,
      video_profile_id: null,
    };
    useFileMintStore.setState({
      settingsOpen: true,
      watchFolders: [rule],
      ffmpegStatus: {
        available: false,
        ffmpeg_path: null,
        ffprobe_path: null,
        version: null,
        source: null,
        encoders: [],
      },
    });
    const { rerender } = render(<SettingsModal initialSection="watch" />);

    const videoSelect = screen.getByLabelText(t.watchFolderVideoProfileLabel);
    expect(videoSelect).toBeDisabled();
    expect(screen.getByText(t.watchFolderVideoFfmpegRequired)).toBeVisible();

    const pdfSelect = screen.getByLabelText(t.watchFolderPdfProfileLabel);
    fireEvent.change(pdfSelect, { target: { value: 'off' } });
    expect(useFileMintStore.getState().watchFolders[0]?.pdf_profile_id).toBe('off');

    useFileMintStore.setState({
      ffmpegStatus: {
        available: true,
        ffmpeg_path: '/usr/bin/ffmpeg',
        ffprobe_path: '/usr/bin/ffprobe',
        version: '7.0',
        source: 'path',
        encoders: ['libx264'],
      },
    });
    rerender(<SettingsModal initialSection="watch" />);
    expect(screen.getByLabelText(t.watchFolderVideoProfileLabel)).not.toBeDisabled();
    fireEvent.change(screen.getByLabelText(t.watchFolderVideoProfileLabel), {
      target: { value: 'balanced' },
    });
    const updated = useFileMintStore.getState().watchFolders[0];
    expect(updated?.video_profile_id).toBe('balanced');
    expect(updated?.video_options).toMatchObject({
      output_format: 'mp4_h264',
      profile: 'balanced',
    });
  });

  it('updates default watermark text and allows clearing it without snapping back', () => {
    localStorage.removeItem('filemint_default_watermark_text');
    useFileMintStore.setState({
      settingsOpen: true,
      language: 'fr',
      t: translations.fr,
      defaultWatermarkText: translations.fr.watermarkDefaultValue,
      watermarkOptions: {
        ...useFileMintStore.getState().watermarkOptions,
        text: translations.fr.watermarkDefaultValue,
      },
    });
    render(<SettingsModal />);

    fireEvent.click(screen.getByRole('button', { name: translations.fr.tabPresets }));
    const input = screen.getByLabelText(translations.fr.watermarkDefaultTextLabel);
    expect(input).toHaveValue('Confidentiel');

    fireEvent.change(input, { target: { value: '' } });
    expect(input).toHaveValue('');
    expect(useFileMintStore.getState().defaultWatermarkText).toBe('');
    expect(useFileMintStore.getState().watermarkOptions.text).toBe('');
    expect(localStorage.getItem('filemint_default_watermark_text')).toBeNull();

    fireEvent.change(input, { target: { value: 'Dossier Location' } });
    expect(useFileMintStore.getState().defaultWatermarkText).toBe('Dossier Location');
    expect(useFileMintStore.getState().watermarkOptions.text).toBe('Dossier Location');
  });

  it('localizes the default watermark text when switching language unless customized', () => {
    localStorage.removeItem('filemint_default_watermark_text');
    useFileMintStore.setState({
      language: 'fr',
      t: translations.fr,
      defaultWatermarkText: translations.fr.watermarkDefaultValue,
      watermarkOptions: {
        ...useFileMintStore.getState().watermarkOptions,
        text: translations.fr.watermarkDefaultValue,
      },
    });

    useFileMintStore.getState().setLanguage('en');
    expect(useFileMintStore.getState().defaultWatermarkText).toBe('Confidential');
    expect(useFileMintStore.getState().watermarkOptions.text).toBe('Confidential');

    useFileMintStore.getState().setLanguage('es');
    expect(useFileMintStore.getState().defaultWatermarkText).toBe('Confidencial');

    useFileMintStore.getState().setLanguage('de');
    expect(useFileMintStore.getState().defaultWatermarkText).toBe('Vertraulich');

    useFileMintStore.getState().setDefaultWatermarkText('Custom Stamp');
    useFileMintStore.getState().setLanguage('fr');
    expect(useFileMintStore.getState().defaultWatermarkText).toBe('Custom Stamp');
    expect(useFileMintStore.getState().watermarkOptions.text).toBe('Custom Stamp');
  });

  it('toggles tray icon, auto-start, and minimize-on-close settings', () => {
    useFileMintStore.setState({
      settingsOpen: true,
      language: 'fr',
      t: translations.fr,
      trayEnabled: true,
      trayAutoStart: true,
      minimizeToTrayOnClose: false,
    });
    render(<SettingsModal />);

    const traySwitch = screen.getByRole('switch', { name: translations.fr.trayEnableLabel });
    const autoStartSwitch = screen.getByRole('switch', { name: translations.fr.trayAutoStartLabel });
    const minimizeSwitch = screen.getByRole('switch', { name: translations.fr.trayMinimizeOnCloseLabel });

    expect(traySwitch).toBeChecked();
    expect(autoStartSwitch).toBeChecked();
    expect(minimizeSwitch).not.toBeChecked();

    fireEvent.click(autoStartSwitch);
    expect(useFileMintStore.getState().trayAutoStart).toBe(false);

    fireEvent.click(minimizeSwitch);
    expect(useFileMintStore.getState().minimizeToTrayOnClose).toBe(true);

    fireEvent.click(traySwitch);
    expect(useFileMintStore.getState().trayEnabled).toBe(false);
    expect(autoStartSwitch).toBeDisabled();
    expect(minimizeSwitch).toBeDisabled();
  });

  it('records and clears the configurable tray global shortcut', async () => {
    useFileMintStore.setState({
      settingsOpen: true,
      language: 'fr',
      t: translations.fr,
      trayEnabled: true,
      trayShortcut: 'CommandOrControl+Alt+M',
    });
    render(<SettingsModal />);

    const recorder = screen.getByRole('button', { name: translations.fr.trayShortcutLabel });
    expect(recorder).toHaveTextContent('Ctrl+Alt+M');

    fireEvent.click(recorder);
    expect(recorder).toHaveTextContent(translations.fr.trayShortcutRecording);

    fireEvent.keyDown(window, { key: 'D', code: 'KeyD', ctrlKey: true, shiftKey: true });
    expect(useFileMintStore.getState().trayShortcut).toBe('CommandOrControl+Shift+D');
    expect(recorder).toHaveTextContent('Ctrl+Shift+D');

    fireEvent.click(screen.getByRole('button', { name: translations.fr.trayShortcutClear }));
    expect(useFileMintStore.getState().trayShortcut).toBe('');
    expect(recorder).toHaveTextContent(translations.fr.trayShortcutDisabled);
  });

  it('selects default image, PDF, and video profiles for the mini dropzone', () => {
    useFileMintStore.setState({
      settingsOpen: true,
      language: 'fr',
      t: translations.fr,
      trayEnabled: true,
      trayImageProfile: 'preset_web',
      trayPdfProfile: 'Balanced',
      trayVideoProfile: 'balanced',
    });
    render(<SettingsModal />);

    const pdfGroup = screen.getByRole('group', { name: translations.fr.trayPdfProfileLabel });
    const compactPdfBtn = pdfGroup.querySelectorAll('button')[2];
    fireEvent.click(compactPdfBtn);
    expect(useFileMintStore.getState().trayPdfProfile).toBe('pdf_preset_compact');

    const imgGroup = screen.getByRole('group', { name: translations.fr.trayImageProfileLabel });
    fireEvent.click(imgGroup.querySelectorAll('button')[1]);
    expect(useFileMintStore.getState().trayImageProfile).toBe('preset_quality');

    const videoGroup = screen.getByRole('group', { name: translations.fr.trayVideoProfileLabel });
    fireEvent.click(videoGroup.querySelectorAll('button')[0]);
    expect(useFileMintStore.getState().trayVideoProfile).toBe('high');
  });

  it('supports selecting a custom image profile for the tray and falls back on deletion', () => {
    const base = useFileMintStore.getState().customProfiles;
    const custom = {
      id: 'profile_blog',
      name: 'Blog',
      options: { ...base[1].options, quality: 77 },
      createdAt: 1,
    };
    useFileMintStore.setState({
      settingsOpen: true,
      language: 'fr',
      t: translations.fr,
      trayEnabled: true,
      customProfiles: [...base, custom],
      trayImageProfile: 'preset_web',
    });
    render(<SettingsModal />);

    const select = screen.getByRole('combobox', { name: translations.fr.trayImageProfileLabel });
    fireEvent.change(select, { target: { value: 'profile_blog' } });
    expect(useFileMintStore.getState().trayImageProfile).toBe('profile_blog');

    useFileMintStore.getState().deleteCustomProfile('profile_blog');
    expect(useFileMintStore.getState().trayImageProfile).toBe('preset_web');
  });
});
