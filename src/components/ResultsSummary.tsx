import React, { useEffect } from 'react';
import { useFileMintStore, formatFileSize } from '../store/useFileMintStore';
import { invoke } from '@tauri-apps/api/core';
import { CheckCircle2, AlertCircle, FolderOpen, RotateCcw, ArrowLeft, ArrowDownRight, FileText, Image as ImageIcon, Sparkles } from 'lucide-react';
import type { ItemSummary } from '../types';

export const hasMultipleOutputFolders = (items: Pick<ItemSummary, 'output_path'>[]): boolean => {
  const dirs = new Set<string>();
  for (const item of items) {
    if (!item.output_path) continue;
    const normalized = item.output_path.replace(/\\/g, '/');
    const lastSlash = normalized.lastIndexOf('/');
    const dir = (lastSlash >= 0 ? normalized.slice(0, lastSlash) : normalized).toLowerCase();
    dirs.add(dir);
    if (dirs.size > 1) return true;
  }
  return false;
};

export const ResultsSummary: React.FC = () => {
  const { files, batchSummary, resetToHome, t, language, lifetimeSavedBytes, lifetimeFilesCount } = useFileMintStore();
  const hasOpenFiles = files.length > 0;

  useEffect(() => {
    if (!batchSummary) return;
    const handleKeyDown = (e: KeyboardEvent) => {
      if (e.key === 'Escape') {
        resetToHome();
      }
    };
    window.addEventListener('keydown', handleKeyDown);
    return () => window.removeEventListener('keydown', handleKeyDown);
  }, [batchSummary, resetToHome]);

  if (!batchSummary) {
    return null;
  }

  const isPdfToImage = batchSummary.operation === 'pdf_to_image';
  const isWatermark = batchSummary.operation === 'watermark';
  const isImagesToPdf = batchSummary.operation === 'images_to_pdf';
  const isPdfSecurity = batchSummary.operation === 'pdf_security';
  const isPdfOrganize = batchSummary.operation === 'pdf_organize';
  const isPdfMetadata = batchSummary.operation === 'pdf_metadata';

  const savedPercentage =
    batchSummary.total_original_bytes > 0
      ? Math.max(
          0,
          Math.round(
            (batchSummary.total_saved_bytes / batchSummary.total_original_bytes) * 100
          )
        )
      : 0;

  const hasSuccessfulFiles =
    batchSummary.success_count > 0 && batchSummary.items.some((item) => item.output_path);
  const showPerFileFolder = hasMultipleOutputFolders(batchSummary.items);

  const handleOpenFolder = () => {
    if (!hasSuccessfulFiles) return;
    const firstSuccessful = batchSummary.items.find((item) => item.output_path);
    if (firstSuccessful?.output_path) {
      invoke('open_path_in_explorer', { path: firstSuccessful.output_path }).catch((err) =>
        console.warn('Could not open folder in explorer:', err)
      );
    }
  };

  return (
    <div className="flex-1 flex flex-col p-8 max-w-4xl mx-auto w-full overflow-y-auto select-none">
      <div className="p-8 rounded-3xl bg-white dark:bg-slate-900 border border-slate-200 dark:border-slate-800 shadow-xl flex flex-col items-center text-center mb-6">
        <div
          className={`h-16 w-16 rounded-2xl flex items-center justify-center mb-4 ${
            batchSummary.cancelled
              ? 'bg-amber-500/10 text-amber-500'
              : 'bg-mint-500/10 text-mint-500'
          }`}
        >
          {batchSummary.cancelled ? (
            <AlertCircle className="w-8 h-8 text-amber-500" />
          ) : (
            <CheckCircle2 className="w-8 h-8 text-mint-500" />
          )}
        </div>

        <h2 className="text-xl font-extrabold text-slate-800 dark:text-slate-100 mb-1">
          {batchSummary.cancelled ? t.batchCancelled : t.batchCompleted}
        </h2>
        <p className="text-xs text-slate-500 dark:text-slate-400 mb-6">
          {isPdfToImage
            ? `${batchSummary.success_count} ${t.pdfToImageResultSubtitle}`
            : isWatermark
            ? `${batchSummary.success_count} ${t.watermarkResultSubtitle}`
            : isImagesToPdf
            ? `${batchSummary.success_count} ${t.imagesToPdfResultSubtitle}`
            : isPdfSecurity
            ? batchSummary.items[0]?.file_name.includes('_deverrouille')
              ? t.pdfSecurityResultUnlocked
              : t.pdfSecurityResultProtected
            : isPdfOrganize
            ? `${batchSummary.success_count} ${t.pdfOrganizeResultSubtitle}`
            : isPdfMetadata
            ? t.pdfMetadataResultSubtitle
            : `${batchSummary.success_count} ${batchSummary.success_count > 1 ? t.fileCountPlural : t.fileCountSingle} ${t.optimizedLocally}`}
          {batchSummary.failure_count > 0 && ` • ${batchSummary.failure_count} ${t.failedCount}`}
        </p>

        <div className="flex items-center gap-6 p-5 rounded-2xl bg-slate-50 dark:bg-slate-800/50 border border-slate-200 dark:border-slate-700/60 mb-8">
          {isPdfToImage || isWatermark || isImagesToPdf || isPdfSecurity || isPdfOrganize || isPdfMetadata ? (
            <>
              <div className="text-left">
                <span className="text-[10px] uppercase font-bold text-slate-500 dark:text-slate-400 tracking-wider block">
                  {t.pdfToImageTotalSize}
                </span>
                <div className="text-2xl font-black text-mint-500 font-mono mt-0.5 flex items-center gap-1.5">
                  <ImageIcon className="w-6 h-6" />
                  <span>{formatFileSize(batchSummary.total_final_bytes, language)}</span>
                </div>
              </div>

              <div className="w-[1px] h-10 bg-slate-200 dark:bg-slate-700 mx-2" />

              <div className="text-left text-xs">
                <div className="text-slate-500 dark:text-slate-400">
                  {t.pdfToImageSourceSize}{' '}
                  <span className="font-mono text-slate-700 dark:text-slate-200">
                    {formatFileSize(batchSummary.total_original_bytes, language)}
                  </span>
                </div>
                <div className="text-slate-500 dark:text-slate-400 mt-1">
                  {t.totalFiles}{' '}
                  <span className="font-mono font-bold text-mint-500">
                    {batchSummary.success_count} / {batchSummary.total_items}
                  </span>
                </div>
              </div>
            </>
          ) : (
            <>
              <div className="text-left">
                <span className="text-[10px] uppercase font-bold text-slate-500 dark:text-slate-400 tracking-wider block">
                  {t.spaceSaved}
                </span>
                <div className="text-2xl font-black text-mint-500 font-mono mt-0.5 flex items-center gap-1.5">
                  <ArrowDownRight className="w-6 h-6" />
                  <span>{formatFileSize(Math.max(0, batchSummary.total_saved_bytes), language)}</span>
                  <span className="text-sm font-semibold text-emerald-500">(-{savedPercentage}%)</span>
                </div>
              </div>

              <div className="w-[1px] h-10 bg-slate-200 dark:bg-slate-700 mx-2" />

              <div className="text-left text-xs">
                <div className="text-slate-500 dark:text-slate-400">
                  {t.initial}{' '}
                  <span className="font-mono text-slate-700 dark:text-slate-200">
                    {formatFileSize(batchSummary.total_original_bytes, language)}
                  </span>
                </div>
                <div className="text-slate-500 dark:text-slate-400 mt-1">
                  {t.result}{' '}
                  <span className="font-mono font-bold text-mint-500">
                    {formatFileSize(batchSummary.total_final_bytes, language)}
                  </span>
                </div>
              </div>
            </>
          )}
        </div>

        {lifetimeFilesCount > 0 && (
          <div className="w-full max-w-lg mx-auto p-3.5 rounded-2xl bg-mint-500/5 dark:bg-mint-500/10 border border-mint-500/20 flex items-center justify-between text-xs mb-8">
            <div className="flex items-center gap-2.5 text-left">
              <div className="h-8 w-8 rounded-xl bg-mint-500/20 flex items-center justify-center text-mint-500">
                <Sparkles className="w-4 h-4" />
              </div>
              <div>
                <span className="font-bold text-slate-800 dark:text-slate-100 block">
                  {t.lifetimeMilestone}
                </span>
                <span className="text-[11px] text-slate-500 dark:text-slate-400">
                  {lifetimeFilesCount} {t.lifetimePillFiles}
                </span>
              </div>
            </div>
            <div className="text-right">
              <span className="font-mono font-black text-mint-600 dark:text-mint-400 text-sm">
                {formatFileSize(lifetimeSavedBytes, language)}
              </span>
              <span className="text-[10px] text-slate-500 dark:text-slate-400 block">{t.lifetimePill}</span>
            </div>
          </div>
        )}

        <div className="flex items-center gap-3">
          <button
            onClick={handleOpenFolder}
            disabled={!hasSuccessfulFiles}
            className={`px-5 py-2.5 rounded-xl font-bold text-xs shadow-lg transition-all flex items-center gap-2 ${
              hasSuccessfulFiles
                ? 'bg-mint-500 hover:bg-mint-600 text-slate-950 shadow-mint-500/20 hover:scale-[1.02] cursor-pointer'
                : 'bg-slate-300 dark:bg-slate-800 text-slate-500 dark:text-slate-500 opacity-60 cursor-not-allowed shadow-none'
            }`}
          >
            <FolderOpen className="w-4 h-4" />
            <span>{t.openDestination}</span>
          </button>

          <button
            onClick={resetToHome}
            title={`${hasOpenFiles ? t.back : t.newBatch} (Esc)`}
            className="px-5 py-2.5 rounded-xl border border-slate-200 dark:border-slate-700 hover:bg-slate-100 dark:hover:bg-slate-800 text-slate-700 dark:text-slate-200 text-xs font-semibold transition-colors flex items-center gap-2 cursor-pointer"
          >
            {hasOpenFiles ? <ArrowLeft className="w-4 h-4" /> : <RotateCcw className="w-4 h-4" />}
            <span>{hasOpenFiles ? t.back : t.newBatch}</span>
          </button>
        </div>
      </div>

      <div className="space-y-2">
        <h4 className="text-xs font-bold uppercase tracking-wider text-slate-500 dark:text-slate-400 px-2">
          {t.processedFilesDetails} ({batchSummary.items.length})
        </h4>
        <div className="space-y-1.5">
          {batchSummary.items.map((item, idx) => {
            const outputName = item.output_path ? item.output_path.split(/[/\\]/).pop() : null;
            const isRenamed = Boolean(outputName && outputName !== item.file_name);
            const displayName = outputName || item.file_name;

            return (
              <div
                key={idx}
                className="p-3.5 rounded-xl border border-slate-200 dark:border-slate-800 bg-white/60 dark:bg-slate-900/40 flex items-center justify-between text-xs gap-3"
              >
                <div className="flex items-center gap-3 min-w-0 flex-1">
                  {item.success ? (
                    <CheckCircle2 className="w-4 h-4 text-mint-500 shrink-0" />
                  ) : (
                    <AlertCircle className="w-4 h-4 text-red-500 shrink-0" />
                  )}
                  {item.file_name.toLowerCase().endsWith('.pdf') ? (
                    <FileText className="w-3.5 h-3.5 text-red-500 shrink-0" />
                  ) : (
                    <ImageIcon className="w-3.5 h-3.5 text-blue-500 shrink-0" />
                  )}
                  <div className="flex flex-col min-w-0 flex-1">
                    <div className="flex items-center gap-1.5 min-w-0">
                      <span
                        className="font-semibold text-slate-800 dark:text-slate-200 truncate"
                        title={item.output_path || item.file_name}
                      >
                        {displayName}
                      </span>
                      {isRenamed && (
                        <span
                          className="text-[10px] bg-amber-500/15 text-amber-600 dark:text-amber-400 font-semibold px-1.5 py-0.2 rounded shrink-0"
                          title={t.renamedNotice}
                        >
                          {outputName && outputName.match(/\(\d+\)/)
                            ? outputName.match(/\(\d+\)/)?.[0]
                            : t.renamedTag}
                        </span>
                      )}
                    </div>
                    {isRenamed && (
                      <span className="text-[10px] text-slate-500 dark:text-slate-400 truncate mt-0.5">
                        {t.sourceFile || 'Source'} : {item.file_name}
                      </span>
                    )}
                  </div>
                  {item.error && (
                    <span className="text-[10px] text-red-400 bg-red-500/10 px-2 py-0.5 rounded-full shrink-0">
                      {item.error}
                    </span>
                  )}
                </div>

                {item.success && (
                  <div className="flex items-center gap-3 shrink-0">
                    <div className="flex items-center gap-2 font-mono text-[11px]">
                      {item.original_size > 0 && item.original_size !== item.final_size ? (
                        <>
                          <span className="text-slate-500 dark:text-slate-400 line-through">
                            {formatFileSize(item.original_size, language)}
                          </span>
                          <span className="font-bold text-mint-500">
                            {formatFileSize(item.final_size, language)}
                          </span>
                        </>
                      ) : (
                        <span className="font-bold text-mint-500">
                          {formatFileSize(item.final_size, language)}
                        </span>
                      )}
                    </div>
                    {showPerFileFolder && item.output_path && (
                      <button
                        type="button"
                        aria-label={t.openDestination}
                        onClick={() =>
                          invoke('open_path_in_explorer', { path: item.output_path }).catch((err) =>
                            console.warn('Could not open file in explorer:', err)
                          )
                        }
                        className="p-1 rounded-lg text-slate-500 dark:text-slate-400 hover:text-mint-500 hover:bg-slate-100 dark:hover:bg-slate-800 transition-colors cursor-pointer focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-mint-500"
                        title={t.openDestination}
                      >
                        <FolderOpen className="w-3.5 h-3.5" />
                      </button>
                    )}
                  </div>
                )}
              </div>
            );
          })}
        </div>
      </div>
    </div>
  );
};
