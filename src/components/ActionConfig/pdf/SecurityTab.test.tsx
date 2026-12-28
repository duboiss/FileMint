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

  it('switches to metadata cleanup mode, displays detected fields, and updates strip options', () => {
    render(<SecurityTab />);

    fireEvent.click(
      screen.getByRole('button', { name: new RegExp(translations.fr.pdfSecurityModeMetadata) })
    );
    expect(useFileMintStore.getState().pdfSecurityTabMode).toBe('metadata');
    expect(screen.getByText(translations.fr.pdfMetadataTitle)).toBeInTheDocument();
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
});
