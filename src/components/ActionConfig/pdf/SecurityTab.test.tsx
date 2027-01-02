// @vitest-environment jsdom
import { describe, it, expect, vi, afterEach, beforeEach } from 'vitest';
import { render, screen, cleanup, fireEvent, waitFor } from '@testing-library/react';
import '@testing-library/jest-dom/vitest';
import { invoke } from '@tauri-apps/api/core';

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

import { MetadataTab } from './MetadataTab';
import { SecurityTab } from './SecurityTab';
import { useFileMintStore } from '../../../store/useFileMintStore';
import { translations } from '../../../i18n/translations';

describe('SecurityTab (password & metadata) UI & store flows', () => {
  beforeEach(() => {
    useFileMintStore.setState({
      language: 'fr',
      t: translations.fr,
      activePreviewIndex: 0,
      pdfSecurityTabMode: 'password',
      pdfSecurityOptions: {
        action: 'protect',
        password: '',
        confirmPassword: '',
        allow_print: true,
        allow_copy: true,
        allow_modify: false,
      },
      pdfMetadataStripOptions: {
        strip_info: true,
        strip_xmp: true,
        strip_thumbnails: true,
        strip_annotations: false,
      },
      appToast: null,
      batchSummary: null,
      files: [
        {
          path: '/tmp/contrat.pdf',
          name: 'contrat.pdf',
          fileType: 'pdf',
          format: 'PDF',
          sizeBytes: 512_000,
        },
      ],
    });
  });

  afterEach(() => {
    cleanup();
    delete (window as { __TAURI_INTERNALS__?: unknown }).__TAURI_INTERNALS__;
    vi.mocked(invoke).mockReset();
  });

  it('rejects empty password and mismatched confirmation in executePdfSecurity', async () => {
    const emptyOk = await useFileMintStore.getState().executePdfSecurity();
    expect(emptyOk).toBe(false);
    expect(useFileMintStore.getState().appToast?.title).toBe(
      translations.fr.pdfSecurityEmptyPasswordError
    );

    useFileMintStore.setState({
      pdfSecurityOptions: {
        ...useFileMintStore.getState().pdfSecurityOptions,
        password: 'abc',
        confirmPassword: 'xyz',
      },
    });
    const mismatchOk = await useFileMintStore.getState().executePdfSecurity();
    expect(mismatchOk).toBe(false);
    expect(useFileMintStore.getState().appToast?.title).toBe(
      translations.fr.pdfSecurityMismatchError
    );
  });

  it('clears sensitive passwords from store after successful execution', async () => {
    useFileMintStore.setState({
      pdfSecurityOptions: {
        action: 'protect',
        password: 'StrongPassword!1',
        confirmPassword: 'StrongPassword!1',
        allow_print: true,
        allow_copy: false,
        allow_modify: false,
      },
    });

    const ok = await useFileMintStore.getState().executePdfSecurity();
    expect(ok).toBe(true);
    expect(useFileMintStore.getState().pdfSecurityOptions.password).toBe('');
    expect(useFileMintStore.getState().pdfSecurityOptions.confirmPassword).toBe('');
    expect(useFileMintStore.getState().batchSummary?.operation).toBe('pdf_security');
  });

  it('displays translated field labels without shrinking them in MetadataTab and updates strip options', () => {
    render(<MetadataTab />);

    expect(screen.getByText(translations.fr.pdfMetadataTitle)).toBeInTheDocument();
    const authorLabel = screen.getByText(translations.fr.pdfMetadataFieldAuthor);
    expect(authorLabel).toHaveClass('shrink-0');
    expect(screen.getByText(translations.fr.pdfMetadataFieldCreator)).toBeInTheDocument();
    expect(screen.queryByText('Author')).not.toBeInTheDocument();
    expect(screen.queryByText('Creator')).not.toBeInTheDocument();
    expect(screen.getByText('Demo User')).toBeInTheDocument();

    const annotCheckbox = screen.getByLabelText(translations.fr.pdfMetadataStripAnnotations);
    expect(annotCheckbox).not.toBeChecked();
    fireEvent.click(annotCheckbox);
    expect(useFileMintStore.getState().pdfMetadataStripOptions.strip_annotations).toBe(true);
  });

  it('runs metadata strip in demo mode and records pdf_metadata batch summary', async () => {
    const ok = await useFileMintStore.getState().executePdfMetadataStrip();
    expect(ok).toBe(true);
    expect(useFileMintStore.getState().batchSummary?.operation).toBe('pdf_metadata');
    expect(useFileMintStore.getState().batchSummary?.items[0]?.file_name).toBe(
      'contrat_nettoye.pdf'
    );
  });

  it('hides the Protect/Unlock selector once PDF encryption state is detected', async () => {
    (window as { __TAURI_INTERNALS__?: { ipc: () => void } }).__TAURI_INTERNALS__ = {
      ipc: () => {},
    };

    vi.mocked(invoke).mockResolvedValueOnce(false);
    const { unmount } = render(<SecurityTab />);
    await waitFor(() => {
      expect(screen.getByText(translations.fr.pdfSecurityDetectedUnencrypted)).toBeInTheDocument();
    });
    expect(screen.queryByRole('button', { name: translations.fr.pdfSecurityProtectAction })).not.toBeInTheDocument();
    expect(screen.queryByRole('button', { name: translations.fr.pdfSecurityUnlockAction })).not.toBeInTheDocument();
    expect(screen.getByLabelText(translations.fr.pdfSecurityConfirmLabel)).toBeInTheDocument();
    expect(useFileMintStore.getState().pdfSecurityOptions.action).toBe('protect');
    unmount();

    vi.mocked(invoke).mockResolvedValueOnce(true);
    render(<SecurityTab />);
    await waitFor(() => {
      expect(screen.getByText(translations.fr.pdfSecurityDetectedEncrypted)).toBeInTheDocument();
    });
    expect(screen.queryByRole('button', { name: translations.fr.pdfSecurityProtectAction })).not.toBeInTheDocument();
    expect(screen.queryByRole('button', { name: translations.fr.pdfSecurityUnlockAction })).not.toBeInTheDocument();
    expect(screen.queryByLabelText(translations.fr.pdfSecurityConfirmLabel)).not.toBeInTheDocument();
    expect(useFileMintStore.getState().pdfSecurityOptions.action).toBe('unlock');
  });

  it('keeps the Protect/Unlock selector visible when encryption detection fails', async () => {
    (window as { __TAURI_INTERNALS__?: { ipc: () => void } }).__TAURI_INTERNALS__ = {
      ipc: () => {},
    };
    vi.mocked(invoke).mockRejectedValueOnce(new Error('boom'));
    render(<SecurityTab />);

    await waitFor(() => {
      expect(screen.getByRole('button', { name: translations.fr.pdfSecurityProtectAction })).toBeInTheDocument();
      expect(screen.getByRole('button', { name: translations.fr.pdfSecurityUnlockAction })).toBeInTheDocument();
    });
  });
});
