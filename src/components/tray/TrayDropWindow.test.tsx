// @vitest-environment jsdom
import { describe, it, expect, vi, beforeEach, afterEach } from 'vitest';
import { render, screen, cleanup, fireEvent, waitFor } from '@testing-library/react';
import '@testing-library/jest-dom/vitest';

vi.mock('pdfjs-dist', () => ({
  GlobalWorkerOptions: { workerSrc: '' },
  getDocument: vi.fn(),
}));

vi.mock('pdfjs-dist/build/pdf.worker.mjs?url', () => ({
  default: '',
}));

vi.mock('@tauri-apps/api/core', () => ({
  invoke: vi.fn().mockResolvedValue(undefined),
}));

vi.mock('@tauri-apps/api/event', () => ({
  listen: vi.fn().mockResolvedValue(() => {}),
}));

vi.mock('@tauri-apps/plugin-dialog', () => ({
  open: vi.fn().mockResolvedValue(null),
}));

vi.mock('@tauri-apps/plugin-notification', () => ({
  isPermissionGranted: vi.fn().mockResolvedValue(false),
  requestPermission: vi.fn().mockResolvedValue('denied'),
  sendNotification: vi.fn(),
}));

import { invoke } from '@tauri-apps/api/core';
import { TrayDropWindow } from './TrayDropWindow';
import { useFileMintStore } from '../../store/useFileMintStore';
import { translations } from '../../i18n/translations';

describe('TrayDropWindow mini dropzone', () => {
  beforeEach(() => {
    vi.clearAllMocks();
    localStorage.clear();
    vi.stubGlobal('__TAURI_INTERNALS__', { ipc: vi.fn() });
    useFileMintStore.setState({
      language: 'fr',
      t: translations.fr,
      trayEnabled: true,
      trayAutoStart: true,
      minimizeToTrayOnClose: false,
      quickDropFiles: [],
      quickDropType: null,
      quickDropRunning: false,
      quickDropLastSummary: null,
      quickDropImageProfileId: 'preset_web',
      quickDropPdfAction: 'Balanced',
      batchProgress: null,
    });
  });

  afterEach(() => {
    cleanup();
    vi.unstubAllGlobals();
  });

  it('hides profile selector before files are dropped and hides popover on Escape', async () => {
    render(<TrayDropWindow />);

    expect(screen.getByText(translations.fr.trayDropTitle)).toBeInTheDocument();
    expect(screen.queryByRole('group', { name: translations.fr.tabPresets })).toBeNull();

    fireEvent.keyDown(window, { key: 'Escape' });
    await waitFor(() => {
      expect(invoke).toHaveBeenCalledWith('hide_tray_window');
    });
  });

  it('shows matching profiles and manual Optimize button when files are queued without auto-start', () => {
    useFileMintStore.setState({
      trayAutoStart: false,
      quickDropType: 'image',
      quickDropFiles: [
        {
          path: '/tmp/photo.jpg',
          name: 'photo.jpg',
          fileType: 'image',
          format: 'JPEG',
          sizeBytes: 120_000,
        },
      ],
    });

    render(<TrayDropWindow />);
    expect(screen.getByRole('button', { name: translations.fr.trayLaunchButton })).toBeVisible();

    const qualityBtn = screen.getByRole('button', { name: translations.fr.presetQuality });
    fireEvent.click(qualityBtn);
    expect(useFileMintStore.getState().quickDropImageProfileId).toBe('preset_quality');
    expect(qualityBtn).toHaveAttribute('aria-pressed', 'true');
  });

  it('shows custom image profiles in the tray popover and persists selection', () => {
    const base = useFileMintStore.getState().customProfiles;
    useFileMintStore.setState({
      trayAutoStart: false,
      quickDropType: 'image',
      customProfiles: [
        ...base,
        { id: 'profile_blog', name: 'Blog', options: { ...base[1].options, quality: 77 }, createdAt: 1 },
      ],
      quickDropFiles: [
        { path: '/tmp/photo.jpg', name: 'photo.jpg', fileType: 'image', format: 'JPEG', sizeBytes: 120_000 },
      ],
    });

    render(<TrayDropWindow />);
    const blogBtn = screen.getByRole('button', { name: 'Blog' });
    fireEvent.click(blogBtn);
    expect(useFileMintStore.getState().quickDropImageProfileId).toBe('profile_blog');
    expect(useFileMintStore.getState().trayImageProfile).toBe('profile_blog');
  });

  it('shows savings summary when a batch completes', () => {
    useFileMintStore.setState({
      quickDropLastSummary: {
        total_items: 2,
        success_count: 2,
        failure_count: 0,
        total_original_bytes: 1_000_000,
        total_final_bytes: 400_000,
        total_saved_bytes: 600_000,
        cancelled: false,
        items: [
          {
            file_name: 'a.jpg',
            original_size: 500_000,
            final_size: 200_000,
            success: true,
            error: null,
            output_path: '/tmp/FileMint/a.jpg',
          },
        ],
      },
    });

    render(<TrayDropWindow />);
    expect(screen.getByText(translations.fr.trayDoneTitle)).toBeVisible();
    expect(screen.getByText(/60%/)).toBeVisible();
    expect(screen.getByRole('button', { name: translations.fr.openDestination })).toBeVisible();
  });

  it('persists bounded recent history, opens item folder, navigates with Escape, and clears', async () => {
    // Seed 16 items to confirm the 15-item cap.
    const items = Array.from({ length: 16 }, (_, idx) => ({
      file_name: `file_${idx}.jpg`,
      original_size: 1_000_000,
      final_size: 500_000,
      success: true,
      error: null,
      output_path: `/tmp/FileMint/file_${idx}.jpg`,
    }));
    useFileMintStore.setState({
      quickDropLastSummary: {
        total_items: 16,
        success_count: 16,
        failure_count: 0,
        total_original_bytes: 16_000_000,
        total_final_bytes: 8_000_000,
        total_saved_bytes: 8_000_000,
        cancelled: false,
        items,
      },
    });

    render(<TrayDropWindow />);
    await waitFor(() => {
      expect(screen.getByRole('button', { name: translations.fr.trayHistoryTitle })).toHaveTextContent('15');
    });

    fireEvent.click(screen.getByRole('button', { name: translations.fr.trayHistoryTitle }));
    expect(screen.getByRole('region', { name: translations.fr.trayHistoryTitle })).toBeVisible();
    expect(screen.getAllByRole('listitem')).toHaveLength(15);

    fireEvent.click(screen.getByRole('button', { name: `${translations.fr.trayHistoryOpenFolder} · file_15.jpg` }));
    expect(invoke).toHaveBeenCalledWith('open_path_in_explorer', { path: '/tmp/FileMint/file_15.jpg' });

    // First Escape returns from history to dropzone without hiding the window.
    fireEvent.keyDown(window, { key: 'Escape' });
    expect(screen.queryByRole('region', { name: translations.fr.trayHistoryTitle })).toBeNull();
    expect(invoke).not.toHaveBeenCalledWith('hide_tray_window');

    // Reopen and clear history.
    fireEvent.click(screen.getByRole('button', { name: translations.fr.trayHistoryTitle }));
    fireEvent.click(screen.getByRole('button', { name: translations.fr.trayHistoryClear }));
    expect(screen.getByText(translations.fr.trayHistoryEmpty)).toBeVisible();
  });
});
