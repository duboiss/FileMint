import { invoke } from '@tauri-apps/api/core';
import { open } from '@tauri-apps/plugin-dialog';
import { isTauriEnv, useFileMintStore } from '../../../store/useFileMintStore';
import { readPdfBytes } from '../../../utils/pdfPreview';
import { loadPdfDocument } from '../../../utils/pdfPreviewRenderer';

/**
 * Lets the user pick one or more external PDFs and appends their pages into
 * the Pages organizer grid so they can be interleaved, rotated, or removed.
 */
export async function insertPdfIntoOrganize(): Promise<void> {
  const { insertPdfOrganizePages, showAppToast, t } = useFileMintStore.getState();

  if (!isTauriEnv()) {
    if (__FILEMINT_DEMO__) {
      insertPdfOrganizePages('/demo/annexe.pdf', 'annexe.pdf', 2);
    }
    return;
  }

  try {
    const selected = await open({
      multiple: true,
      filters: [{ name: 'PDF', extensions: ['pdf'] }],
    });
    if (!selected) return;
    const paths = Array.isArray(selected) ? selected : [selected];

    for (const path of paths) {
      const name = path.split(/[/\\]/).pop() || path;
      const encrypted = await invoke<boolean>('check_pdf_encrypted', { path });
      if (encrypted) {
        showAppToast(t.pdfOrganizeEncryptedInsertError, name, 'error');
        continue;
      }

      const bytes = await readPdfBytes(path);
      if (!bytes) {
        showAppToast(t.fileLoadError, name, 'error');
        continue;
      }

      const pdf = await loadPdfDocument(bytes);
      try {
        if (pdf.numPages > 0) {
          insertPdfOrganizePages(path, name, pdf.numPages);
        }
      } finally {
        await pdf.cleanup().catch(() => {});
        await pdf.loadingTask.destroy().catch(() => {});
      }
    }
  } catch (error) {
    showAppToast(t.fileLoadError, String(error), 'error');
  }
}
