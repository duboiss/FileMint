import { useEffect, useState } from 'react';
import { readPdfBytes } from '../../utils/pdfPreview';
import { useFileMintStore } from '../../store/useFileMintStore';
import { loadPdfDocument, renderPdfPageFromDoc } from '../../utils/pdfPreviewRenderer';
import type { FileItem } from '../../types';

type PdfDocument = Awaited<ReturnType<typeof loadPdfDocument>>;
type Thumbnails = Record<number, string>;

async function pageSize(document: PdfDocument) {
  try {
    const page = await document.getPage(1);
    const { width, height } = page.getViewport({ scale: 1 });
    page.cleanup();
    return { width, height };
  } catch {
    return null;
  }
}

export function usePdfThumbnails(file: FileItem, mode: 'select' | 'organize') {
  const [loading, setLoading] = useState(true);
  const [error, setError] = useState<string | null>(null);
  const [pages, setPages] = useState<Thumbnails>({});
  const organize = mode === 'organize';

  useEffect(() => {
    let cancelled = false;
    let document: PdfDocument | undefined;

    async function renderPages(pdf: PdfDocument) {
      let batch: Thumbnails = {};
      let lastFlush = Date.now();
      for (let page = 1; page <= pdf.numPages && !cancelled; page++) {
        try {
          const rendered = await renderPdfPageFromDoc(pdf, page, organize ? 320 : 240);
          if (cancelled) return;
          batch[page] = rendered.dataUrl;
        } catch {
          // A broken thumbnail should not prevent selection of the other pages.
        }
        if (cancelled) return;
        if (Object.keys(batch).length >= 4 || Date.now() - lastFlush > 150 || page === pdf.numPages) {
          const ready = batch;
          setPages((previous) => ({ ...previous, ...ready }));
          batch = {};
          lastFlush = Date.now();
          await new Promise((resolve) => setTimeout(resolve, 16));
        }
      }
    }

    async function load() {
      setLoading(true);
      setError(null);
      setPages({});
      try {
        const bytes = await readPdfBytes(file.path);
        if (cancelled) return;
        if (bytes) {
          document = await loadPdfDocument(bytes);
          if (cancelled) {
            await document.loadingTask.destroy();
            return;
          }
          if (!organize) {
            const size = await pageSize(document);
            if (cancelled) return;
            useFileMintStore.getState().setActivePdfPageSizePt(size);
          }
        }

        const state = useFileMintStore.getState();
        const total = document?.numPages ?? Math.max(1, state.activePdfTotalPages || 3);
        state.setActivePdfTotalPages(total);
        if (organize && state.pdfOrganizePages.length !== total) {
          state.initPdfOrganizePages(total);
        } else if (!organize && document && state.activePdfTotalPages === 0) {
          state.selectAllPdfPages();
        }
        setLoading(false);
        if (document) await renderPages(document);
      } catch (reason) {
        if (!cancelled) {
          setError(reason instanceof Error ? reason.message : useFileMintStore.getState().t.previewUnavailable);
          setLoading(false);
        }
      }
    }

    load();
    return () => {
      cancelled = true;
      document?.cleanup().catch(() => {});
      document?.loadingTask.destroy().catch(() => {});
    };
  }, [file.path, file.name, organize]);

  return { loading, error, pages };
}
