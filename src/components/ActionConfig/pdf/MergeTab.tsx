import { AlertCircle } from '../../icons';
import { useFileMintStore } from '../../../store/useFileMintStore';
import { ToolIntro } from '../Controls';
import { OrderedFiles, orderedFiles } from '../OrderedFiles';
import { PdfOutputNameField } from './PdfOutputNameField';

export function MergeTab() {
  const {
    files, pdfMergeOrder, setPdfMergeOrder, reorderPdfMerge, t,
  } = useFileMintStore();
  const pdfs = orderedFiles(files.filter((file) => file.fileType === 'pdf'), pdfMergeOrder);

  function move(from: number, to: number) {
    // Fresh and demo batches may not have a stored order yet.
    if (pdfs.length !== pdfMergeOrder.length || pdfs.some((file, index) => file.path !== pdfMergeOrder[index])) {
      setPdfMergeOrder(pdfs.map((file) => file.path));
    }
    reorderPdfMerge(from, to);
  }

  return (
    <div className="space-y-4">
      <ToolIntro title={t.pdfMergeTitle} description={t.pdfMergeDesc} />
      {pdfs.length < 2 && (
        <p className="flex gap-2 text-xs text-amber-700 dark:text-amber-300">
          <AlertCircle size={16} aria-hidden="true" />
          {t.pdfMergeNeedsTwo}
        </p>
      )}
      <OrderedFiles files={pdfs} label={t.pdfMergeOrderTitle} onMove={move} />
      <PdfOutputNameField mode="merge" defaultValue={t.pdfMergeOutputNamePlaceholder} />
    </div>
  );
}
