import { useId } from 'react';
import { useFileMintStore } from '../../../store/useFileMintStore';
import type { PdfToolMode } from '../../../types';
import { orderedFiles } from '../OrderedFiles';

export function expandPdfOutputName(
  raw: string | undefined,
  fallback: string,
  sourceStem: string,
  extension = 'pdf',
  suffixPreview = '',
): string {
  const pattern = raw?.trim() || fallback;
  const base = pattern
    .replace(/\{nom\}/gi, sourceStem)
    .replace(/\{name\}/gi, sourceStem);
  if (suffixPreview) {
    return `${base.replace(/\.pdf$/i, '')}${suffixPreview}.${extension}`;
  }
  return base.toLowerCase().endsWith(`.${extension.toLowerCase()}`)
    ? base
    : `${base}.${extension}`;
}

interface PdfOutputNameFieldProps {
  mode: PdfToolMode;
  defaultValue: string;
  extension?: string;
  suffixPreview?: string;
}

export function PdfOutputNameField({
  mode,
  defaultValue,
  extension = 'pdf',
  suffixPreview = '',
}: PdfOutputNameFieldProps) {
  const {
    files,
    activePreviewIndex,
    pdfMergeOrder,
    pdfMergeOutputName,
    setPdfMergeOutputName,
    pdfOutputNames,
    setPdfOutputName,
    t,
  } = useFileMintStore();
  const id = useId();

  const referenceFile =
    mode === 'merge'
      ? orderedFiles(files.filter((file) => file.fileType === 'pdf'), pdfMergeOrder)[0]
      : files[activePreviewIndex];
  const stem = referenceFile?.name.replace(/\.[^/.]+$/, '') || 'PDF';
  const stored = mode === 'merge' ? pdfMergeOutputName : pdfOutputNames[mode];
  const value = stored === undefined ? defaultValue : stored;
  const preview = expandPdfOutputName(value, defaultValue, stem, extension, suffixPreview);

  return (
    <div className="fm-section space-y-1.5">
      <label htmlFor={id} className="fm-label">
        {mode === 'merge' ? t.pdfMergeOutputNameLabel : t.pdfOutputNameLabel}
      </label>
      <input
        id={id}
        type="text"
        className="fm-input"
        value={value}
        onChange={(event) => {
          const next = event.target.value;
          if (mode === 'merge') {
            setPdfMergeOutputName(next);
          } else {
            setPdfOutputName(mode, next);
          }
        }}
        placeholder={defaultValue}
      />
      <p className="fm-note break-words">
        {t.namingVariablesLabel} <code className="text-(--fm-accent)">{'{nom}'}</code> = {stem}
        {' · → '}
        <span className="font-medium text-(--fm-text)">{preview}</span>
      </p>
    </div>
  );
}
