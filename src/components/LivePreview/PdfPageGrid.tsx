import { Check, CheckSquare, RotateCcw, Square } from '../icons';
import { useFileMintStore } from '../../store/useFileMintStore';
import type { FileItem } from '../../types';
import { PageThumbnail, PdfGridLayout } from './PdfGridLayout';
import { usePdfThumbnails } from './usePdfThumbnails';

export function PdfPageGrid({ file }: { file: FileItem }) {
  const {
    selectedPdfPages, togglePdfPageSelection, selectAllPdfPages, deselectAllPdfPages,
    invertPdfPageSelection, setSelectedPdfPages, activePdfTotalPages, t,
  } = useFileMintStore();
  const { loading, error, pages } = usePdfThumbnails(file, 'select');
  const numbers = Array.from({ length: activePdfTotalPages }, (_, index) => index + 1);
  const selected = new Set(selectedPdfPages);

  return (
    <PdfGridLayout
      file={file} count={`${t.pdfSelectedPagesCount} · ${selected.size} / ${activePdfTotalPages}`}
      loading={loading} error={error}
      tools={
        <>
          <button type="button" onClick={selectAllPdfPages} aria-label={t.pdfSelectAll} title={t.pdfSelectAll}>
            <CheckSquare aria-hidden="true" /><span>{t.pdfSelectAll}</span>
          </button>
          <button type="button" onClick={deselectAllPdfPages} aria-label={t.pdfDeselectAll} title={t.pdfDeselectAll}>
            <Square aria-hidden="true" /><span>{t.pdfDeselectAll}</span>
          </button>
          <button type="button" onClick={invertPdfPageSelection} aria-label={t.pdfInvertSelection} title={t.pdfInvertSelection}>
            <RotateCcw aria-hidden="true" /><span>{t.pdfInvertSelection}</span>
          </button>
          <button type="button" onClick={() => setSelectedPdfPages(numbers.filter((page) => page % 2 === 0))}>
            {t.pdfSelectEven}
          </button>
          <button type="button" onClick={() => setSelectedPdfPages(numbers.filter((page) => page % 2 !== 0))}>
            {t.pdfSelectOdd}
          </button>
        </>
      }
    >
      {numbers.map((page) => (
        <button
          key={page} type="button" role="checkbox" aria-checked={selected.has(page)}
          aria-label={`${t.pdfPageNumber} ${page}`} className="fm-pdf-card" onClick={() => togglePdfPageSelection(page)}
        >
          <PageThumbnail src={pages[page]} page={page} />
          <div className="flex items-center justify-between px-1">
            <span>{t.pdfPageNumber} {page}</span>
            {selected.has(page) ? <Check className="size-4 text-(--fm-accent)" aria-hidden="true" /> : <Square className="size-4" aria-hidden="true" />}
          </div>
        </button>
      ))}
    </PdfGridLayout>
  );
}
