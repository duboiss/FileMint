import React, { useEffect, useState } from 'react';
import { useFileMintStore, isTauriEnv } from '../../../store/useFileMintStore';
import { invoke } from '@tauri-apps/api/core';
import type { PdfMetadataSummary } from '../../../types';
import { Eraser, Loader2, ShieldCheck } from 'lucide-react';

export const MetadataTab: React.FC = () => {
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

    if (!activeFilePath || activeFileType !== 'pdf') {
      return;
    }

    if (!isTauriEnv()) {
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
    <div className="space-y-4 text-xs">
      {/* Header */}
      <div className="flex items-start gap-2.5 p-3 rounded-2xl bg-indigo-500/5 dark:bg-indigo-500/10 border border-indigo-500/20">
        <Eraser className="w-4 h-4 text-indigo-500 shrink-0 mt-0.5" aria-hidden="true" />
        <div>
          <h3 className="font-bold text-slate-800 dark:text-slate-100">
            {t.pdfMetadataTitle}
          </h3>
          <p className="text-[11px] text-slate-500 dark:text-slate-400 mt-0.5 leading-snug">
            {t.pdfMetadataSubtitle}
          </p>
        </div>
      </div>

      {/* Detected metadata summary */}
      <div className="p-3.5 rounded-2xl bg-white/70 dark:bg-slate-800/40 border border-slate-200 dark:border-slate-800 space-y-2">
        {metadataLoading ? (
          <div className="flex items-center gap-2 text-[11px] text-slate-500 dark:text-slate-400">
            <Loader2 className="w-3.5 h-3.5 animate-spin text-mint-500" aria-hidden="true" />
            <span>{t.pdfMetadataScanning}</span>
          </div>
        ) : metadataSummary?.is_encrypted ? (
          <p className="text-[11px] text-amber-600 dark:text-amber-400 font-medium">
            {t.pdfMetadataEncryptedHint}
          </p>
        ) : hasAnyMetadata ? (
          <div className="space-y-1.5 text-[11px]">
            {metadataSummary.info_fields.map((field) => (
              <div
                key={field.key}
                className="flex items-center justify-between gap-2 py-0.5 border-b border-slate-100 dark:border-slate-800 last:border-b-0"
              >
                <span className="font-mono font-bold text-slate-500 dark:text-slate-400 shrink-0">
                  {field.key}
                </span>
                <span className="text-slate-700 dark:text-slate-200 truncate text-right">
                  {field.value}
                </span>
              </div>
            ))}
            <div className="flex flex-wrap gap-1.5 pt-1">
              {metadataSummary.has_xmp_metadata && (
                <span className="px-2 py-0.5 rounded-md bg-indigo-500/10 text-indigo-700 dark:text-indigo-300 font-semibold text-[10px]">
                  {t.pdfMetadataXmpDetected}
                </span>
              )}
              {metadataSummary.thumbnail_count > 0 && (
                <span className="px-2 py-0.5 rounded-md bg-amber-500/10 text-amber-700 dark:text-amber-300 font-semibold text-[10px]">
                  {metadataSummary.thumbnail_count} {t.pdfMetadataThumbsCount}
                </span>
              )}
              {metadataSummary.annotation_count > 0 && (
                <span className="px-2 py-0.5 rounded-md bg-rose-500/10 text-rose-700 dark:text-rose-300 font-semibold text-[10px]">
                  {metadataSummary.annotation_count} {t.pdfMetadataAnnotsCount}
                </span>
              )}
            </div>
          </div>
        ) : (
          <p className="text-[11px] text-emerald-600 dark:text-emerald-400 font-medium">
            {t.pdfMetadataNoneFound}
          </p>
        )}
      </div>

      {/* Strip options */}
      <div className="p-3.5 rounded-2xl bg-white/70 dark:bg-slate-800/40 border border-slate-200 dark:border-slate-800 space-y-2.5">
        <label className="flex items-center gap-2.5 cursor-pointer">
          <input
            type="checkbox"
            checked={pdfMetadataStripOptions.strip_info}
            onChange={(e) => setPdfMetadataStripOptions({ strip_info: e.target.checked })}
            className="rounded accent-mint-500"
          />
          <span className="text-slate-700 dark:text-slate-200 font-medium">
            {t.pdfMetadataStripInfo}
          </span>
        </label>
        <label className="flex items-center gap-2.5 cursor-pointer">
          <input
            type="checkbox"
            checked={pdfMetadataStripOptions.strip_xmp}
            onChange={(e) => setPdfMetadataStripOptions({ strip_xmp: e.target.checked })}
            className="rounded accent-mint-500"
          />
          <span className="text-slate-700 dark:text-slate-200 font-medium">
            {t.pdfMetadataStripXmp}
          </span>
        </label>
        <label className="flex items-center gap-2.5 cursor-pointer">
          <input
            type="checkbox"
            checked={pdfMetadataStripOptions.strip_thumbnails}
            onChange={(e) =>
              setPdfMetadataStripOptions({ strip_thumbnails: e.target.checked })
            }
            className="rounded accent-mint-500"
          />
          <span className="text-slate-700 dark:text-slate-200 font-medium">
            {t.pdfMetadataStripThumbnails}
          </span>
        </label>
        <label className="flex items-center gap-2.5 cursor-pointer">
          <input
            type="checkbox"
            checked={pdfMetadataStripOptions.strip_annotations}
            onChange={(e) =>
              setPdfMetadataStripOptions({ strip_annotations: e.target.checked })
            }
            className="rounded accent-mint-500"
          />
          <span className="text-slate-700 dark:text-slate-200 font-medium">
            {t.pdfMetadataStripAnnotations}
          </span>
        </label>
      </div>

      {/* Safety note */}
      <div className="p-3 rounded-xl bg-slate-100 dark:bg-slate-800/60 text-[11px] text-slate-600 dark:text-slate-300 flex items-start gap-2 leading-snug">
        <ShieldCheck className="w-4 h-4 text-mint-500 shrink-0 mt-0.5" aria-hidden="true" />
        <span>{t.pdfMetadataSafetyNote}</span>
      </div>
    </div>
  );
};
