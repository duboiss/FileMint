// @vitest-environment jsdom
import { describe, it, expect, vi, afterEach, beforeEach } from 'vitest';
import { render, screen, cleanup, fireEvent } from '@testing-library/react';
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

vi.mock('@tauri-apps/plugin-dialog', () => ({
  open: vi.fn(),
}));

import { OrganizeTab } from './OrganizeTab';
import { useFileMintStore } from '../../../store/useFileMintStore';
import { translations } from '../../../i18n/translations';

describe('OrganizeTab UI & store flows', () => {
  beforeEach(() => {
    useFileMintStore.setState({
      language: 'fr',
      t: translations.fr,
      activePreviewIndex: 0,
      activePdfTotalPages: 3,
      appToast: null,
      batchSummary: null,
      files: [
        {
          path: '/tmp/dossier.pdf',
          name: 'dossier.pdf',
          fileType: 'pdf',
          format: 'PDF',
          sizeBytes: 300_000,
        },
      ],
    });
    useFileMintStore.getState().initPdfOrganizePages(3);
  });

  afterEach(() => {
    cleanup();
    delete (window as { __TAURI_INTERNALS__?: unknown }).__TAURI_INTERNALS__;
    vi.mocked(invoke).mockReset();
  });

  it('tracks kept/deleted counters and resets page operations', () => {
    const store = useFileMintStore.getState();
    store.rotatePdfOrganizePage('page-1', 90);
    store.toggleDeletePdfOrganizePage('page-2');
    store.movePdfOrganizePage(2, 0);

    const updated = useFileMintStore.getState().pdfOrganizePages;
    expect(updated[0].page_number).toBe(3);
    expect(updated.find((p) => p.id === 'page-1')?.rotation_delta).toBe(90);
    expect(updated.find((p) => p.id === 'page-2')?.deleted).toBe(true);

    render(<OrganizeTab />);
    expect(screen.getByText('2')).toBeInTheDocument();
    expect(screen.getByText('1')).toBeInTheDocument();

    fireEvent.click(screen.getByRole('button', { name: new RegExp(translations.fr.pdfOrganizeReset) }));
    const resetPages = useFileMintStore.getState().pdfOrganizePages;
    expect(resetPages.map((p) => p.page_number)).toEqual([1, 2, 3]);
    expect(resetPages.every((p) => !p.deleted && p.rotation_delta === 0)).toBe(true);
  });

  it('rejects organize execution when every page is deleted', async () => {
    const store = useFileMintStore.getState();
    store.toggleDeletePdfOrganizePage('page-1');
    store.toggleDeletePdfOrganizePage('page-2');
    store.toggleDeletePdfOrganizePage('page-3');

    const ok = await useFileMintStore.getState().executePdfOrganize();
    expect(ok).toBe(false);
    expect(useFileMintStore.getState().appToast?.title).toBe(translations.fr.pdfOrganizeEmptyError);
  });

  it('completes organize execution in demo mode when at least one page is kept', async () => {
    useFileMintStore.getState().toggleDeletePdfOrganizePage('page-2');
    const ok = await useFileMintStore.getState().executePdfOrganize();
    expect(ok).toBe(true);
    expect(useFileMintStore.getState().batchSummary?.operation).toBe('pdf_organize');
    expect(useFileMintStore.getState().batchSummary?.success_count).toBe(2);
    expect(useFileMintStore.getState().batchSummary?.items[0]?.file_name).toBe(
      'dossier_organise.pdf'
    );
  });

  it('inserts external PDF pages, forwards source_path on save, and clears them on reset', async () => {
    const store = useFileMintStore.getState();
    store.insertPdfOrganizePages('/tmp/annexe.pdf', 'annexe.pdf', 2);
    // Move inserted page 1 of annexe.pdf (index 3) between page 1 and page 2 of dossier.pdf
    store.movePdfOrganizePage(3, 1);

    const pages = useFileMintStore.getState().pdfOrganizePages;
    expect(pages).toHaveLength(5);
    expect(pages[1]).toMatchObject({
      page_number: 1,
      source_path: '/tmp/annexe.pdf',
      source_name: 'annexe.pdf',
    });

    (window as { __TAURI_INTERNALS__?: { ipc: () => void } }).__TAURI_INTERNALS__ = {
      ipc: () => {},
    };
    vi.mocked(invoke).mockResolvedValueOnce({
      output_path: '/tmp/dossier_organise.pdf',
      file_name: 'dossier_organise.pdf',
      size_bytes: 350_000,
    });

    const ok = await useFileMintStore.getState().executePdfOrganize();
    expect(ok).toBe(true);
    expect(invoke).toHaveBeenCalledWith(
      'organize_pdf_pages',
      expect.objectContaining({
        inputPath: '/tmp/dossier.pdf',
        operations: [
          { page_number: 1, rotation_delta: 0 },
          { page_number: 1, rotation_delta: 0, source_path: '/tmp/annexe.pdf' },
          { page_number: 2, rotation_delta: 0 },
          { page_number: 3, rotation_delta: 0 },
          { page_number: 2, rotation_delta: 0, source_path: '/tmp/annexe.pdf' },
        ],
      })
    );

    render(<OrganizeTab />);
    expect(screen.getByRole('button', { name: new RegExp(translations.fr.pdfOrganizeInsertPdf) })).toBeInTheDocument();
    fireEvent.click(screen.getByRole('button', { name: new RegExp(translations.fr.pdfOrganizeReset) }));
    const reset = useFileMintStore.getState().pdfOrganizePages;
    expect(reset).toHaveLength(3);
    expect(reset.every((p) => !p.source_path)).toBe(true);
  });

  it('inserts demo pages when clicking Insert PDF outside Tauri', () => {
    render(<OrganizeTab />);
    fireEvent.click(screen.getByRole('button', { name: new RegExp(translations.fr.pdfOrganizeInsertPdf) }));
    const pages = useFileMintStore.getState().pdfOrganizePages;
    expect(pages).toHaveLength(5);
    expect(pages[3]).toMatchObject({ source_name: 'annexe.pdf', page_number: 1 });
  });
});
