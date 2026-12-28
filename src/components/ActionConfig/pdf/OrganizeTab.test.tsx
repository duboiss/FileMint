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
});
