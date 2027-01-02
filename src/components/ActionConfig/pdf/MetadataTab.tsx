import { useEffect, useState } from 'react';
import { useFileMintStore, isTauriEnv } from '../../../store/useFileMintStore';
import { invoke } from '@tauri-apps/api/core';
import type { TranslationDictionary } from '../../../i18n/types';
import type { PdfMetadataSummary } from '../../../types';
import { Loader2 } from '../../icons';
import { CheckOption, SafetyNote, ToolIntro } from '../Controls';
import { PdfOutputNameField } from './PdfOutputNameField';

function formatMetadataKey(key: string, t: TranslationDictionary): string {
  switch (key) {
    case 'Title':
      return t.pdfMetadataFieldTitle;
    case 'Author':
      return t.pdfMetadataFieldAuthor;
    case 'Subject':
      return t.pdfMetadataFieldSubject;
    case 'Keywords':
      return t.pdfMetadataFieldKeywords;
    case 'Creator':
      return t.pdfMetadataFieldCreator;
    case 'Producer':
      return t.pdfMetadataFieldProducer;
    case 'CreationDate':
      return t.pdfMetadataFieldCreationDate;
    case 'ModDate':
      return t.pdfMetadataFieldModDate;
    case 'Trapped':
      return t.pdfMetadataFieldTrapped;
    default:
      return key;
  }
}

export function MetadataTab() {
  const {
    files,
    activePreviewIndex,
    pdfMetadataStripOptions,
    setPdfMetadataStripOptions,
    t,
  } = useFileMintStore();

  const activeFile = files[activePreviewIndex];
  const activeFilePath = activeFile?.path;
  const activeFileType = activeFile?.fileType;
  const [metadataSummary, setMetadataSummary] = useState<PdfMetadataSummary | null>(null);
  const [metadataLoading, setMetadataLoading] = useState(false);

  useEffect(() => {
    let cancelled = false;
    setMetadataSummary(null);
    setMetadataLoading(false);

    if (!activeFilePath || activeFileType !== 'pdf') {
      return;
    }

    if (!isTauriEnv()) {
      if (!__FILEMINT_DEMO__) return;
      setMetadataSummary({
        is_encrypted: false,
        info_fields: [
          { key: 'Author', value: 'Demo User' },
          { key: 'Creator', value: 'FileMint Demo' },
        ],
        has_xmp_metadata: true,
        thumbnail_count: 1,
        annotation_count: 0,
      });
      return;
    }

    setMetadataLoading(true);
    invoke<PdfMetadataSummary>('get_pdf_metadata_summary', { path: activeFilePath })
      .then((summary) => {
        if (!cancelled) {
          setMetadataSummary(summary);
          setMetadataLoading(false);
        }
      })
      .catch(() => {
        if (!cancelled) {
          setMetadataSummary(null);
          setMetadataLoading(false);
        }
      });

    return () => {
      cancelled = true;
    };
  }, [activeFilePath, activeFileType]);

  const hasAnyMetadata =
    metadataSummary &&
    !metadataSummary.is_encrypted &&
    (metadataSummary.info_fields.length > 0 ||
      metadataSummary.has_xmp_metadata ||
      metadataSummary.thumbnail_count > 0 ||
      metadataSummary.annotation_count > 0);

  return (
    <div className="space-y-3.5">
      <ToolIntro title={t.pdfMetadataTitle} description={t.pdfMetadataSubtitle} />
      <div className="fm-note rounded-lg bg-(--fm-field) p-2.5">
        {metadataLoading ? (
          <p className="flex items-center gap-2">
            <Loader2 size={15} className="animate-spin text-(--fm-accent)" aria-hidden="true" />
            {t.pdfMetadataScanning}
          </p>
        ) : metadataSummary?.is_encrypted ? (
          <p className="text-amber-700 dark:text-amber-300">{t.pdfMetadataEncryptedHint}</p>
        ) : hasAnyMetadata ? (
          <>
            <dl className="space-y-1.5">
              {metadataSummary.info_fields.map(({ key, value }) => (
                <div key={key} className="flex items-baseline justify-between gap-3 border-b border-(--fm-line) pb-1">
                  <dt className="max-w-[45%] shrink-0 break-words">{formatMetadataKey(key, t)}</dt>
                  <dd className="min-w-0 break-words text-right text-(--fm-text) select-text">{value}</dd>
                </div>
              ))}
            </dl>
            <div className="mt-2 flex flex-wrap gap-2">
              {metadataSummary.has_xmp_metadata && <span>{t.pdfMetadataXmpDetected}</span>}
              {metadataSummary.thumbnail_count > 0 && (
                <span>{metadataSummary.thumbnail_count} {t.pdfMetadataThumbsCount}</span>
              )}
              {metadataSummary.annotation_count > 0 && (
                <span>{metadataSummary.annotation_count} {t.pdfMetadataAnnotsCount}</span>
              )}
            </div>
          </>
        ) : <p>{t.pdfMetadataNoneFound}</p>}
      </div>

      <div className="space-y-3">
        <CheckOption
          label={t.pdfMetadataStripInfo}
          checked={pdfMetadataStripOptions.strip_info}
          onChange={(strip_info) => setPdfMetadataStripOptions({ strip_info })}
        />
        <CheckOption
          label={t.pdfMetadataStripXmp}
          checked={pdfMetadataStripOptions.strip_xmp}
          onChange={(strip_xmp) => setPdfMetadataStripOptions({ strip_xmp })}
        />
        <CheckOption
          label={t.pdfMetadataStripThumbnails}
          checked={pdfMetadataStripOptions.strip_thumbnails}
          onChange={(strip_thumbnails) => setPdfMetadataStripOptions({ strip_thumbnails })}
        />
        <CheckOption
          label={t.pdfMetadataStripAnnotations}
          checked={pdfMetadataStripOptions.strip_annotations}
          onChange={(strip_annotations) => setPdfMetadataStripOptions({ strip_annotations })}
        />
      </div>
      <PdfOutputNameField mode="metadata" defaultValue="{nom}_nettoye.pdf" />
      <SafetyNote>{t.pdfMetadataSafetyNote}</SafetyNote>
    </div>
  );
}
