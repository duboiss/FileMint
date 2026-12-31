import React from 'react';
import { useFileMintStore, formatFileSize } from '../../../store/useFileMintStore';
import type { ImagesToPdfOrientation, ImagesToPdfPageSize } from '../../../types';
import { FilePlus2, ArrowUp, ArrowDown, ShieldCheck, Image as ImageIcon } from 'lucide-react';

export const ToPdfTab: React.FC = () => {
  const {
    files,
    activePreviewIndex,
    imagesToPdfOptions,
    imagesToPdfScope,
    setImagesToPdfScope,
    imagesToPdfExcluded,
    toggleImagesToPdfInclude,
    setImagesToPdfIncludeAll,
    setImagesToPdfOptions,
    imagesToPdfOrder,
    reorderImagesToPdf,
    language,
    t,
  } = useFileMintStore();

  const imageFiles = files.filter((f) => f.fileType === 'image');
  const activeFile = files[activePreviewIndex];
  const isSingleCurrent = imagesToPdfScope === 'current' && activeFile?.fileType === 'image';
  const orderedFiles =
    imagesToPdfOrder.length > 0
      ? [
          ...imagesToPdfOrder
            .map((p) => imageFiles.find((f) => f.path === p))
            .filter((f): f is (typeof imageFiles)[0] => Boolean(f)),
          ...imageFiles.filter((f) => !imagesToPdfOrder.includes(f.path)),
        ]
      : imageFiles;
  const includedCount = orderedFiles.filter((f) => !imagesToPdfExcluded.includes(f.path)).length;
  const allIncluded = includedCount === orderedFiles.length;

  const pageSizes: Array<{ id: ImagesToPdfPageSize; label: string; title: string }> = [
    { id: 'a4', label: 'A4', title: 'A4 (210 × 297 mm)' },
    { id: 'letter', label: t.imagesToPdfSizeLetter, title: `${t.imagesToPdfSizeLetter} (215,9 × 279,4 mm)` },
    { id: 'fit_image', label: t.imagesToPdfSizeFit, title: t.imagesToPdfSizeFit },
  ];

  const orientations: Array<{ id: ImagesToPdfOrientation; label: string }> = [
    { id: 'auto', label: t.imagesToPdfOrientAuto },
    { id: 'portrait', label: t.imagesToPdfOrientPortrait },
    { id: 'landscape', label: t.imagesToPdfOrientLandscape },
  ];

  const margins: Array<{ value: number; label: string }> = [
    { value: 0, label: t.imagesToPdfMarginNone },
    { value: 20, label: t.imagesToPdfMarginSmall },
    { value: 40, label: t.imagesToPdfMarginNormal },
  ];

  return (
    <div className="space-y-4 text-xs">
      {/* Header */}
      <div className="flex items-start gap-2.5 p-3 rounded-2xl bg-mint-500/5 dark:bg-mint-500/10 border border-mint-500/20">
        <FilePlus2 className="w-4 h-4 text-mint-500 shrink-0 mt-0.5" aria-hidden="true" />
        <div>
          <h3 className="font-bold text-slate-800 dark:text-slate-100">{t.imagesToPdfTitle}</h3>
          <p className="text-[11px] text-slate-500 dark:text-slate-400 mt-0.5 leading-snug">
            {t.imagesToPdfSubtitle}
          </p>
        </div>
      </div>

      {/* Output filename (first setting requested) */}
      <div className="p-3.5 rounded-2xl bg-white/70 dark:bg-slate-800/40 border border-slate-200 dark:border-slate-800 space-y-1.5">
        <label
          htmlFor="images-to-pdf-name"
          className="text-[10px] uppercase font-bold tracking-wider text-slate-500 dark:text-slate-400 block"
        >
          {t.imagesToPdfOutputNameLabel}
        </label>
        <input
          id="images-to-pdf-name"
          type="text"
          value={imagesToPdfOptions.output_name}
          onChange={(e) => setImagesToPdfOptions({ output_name: e.target.value })}
          placeholder={t.imagesToPdfOutputNamePlaceholder}
          className="w-full px-3 py-2 rounded-xl border border-slate-200 dark:border-slate-700 bg-white dark:bg-slate-900 text-slate-800 dark:text-slate-100 font-mono text-xs focus:outline-none focus:ring-2 focus:ring-mint-500/30"
        />
      </div>

      {/* Scope selector (only shown when multiple images are open) */}
      {imageFiles.length > 1 && (
        <div className="p-3.5 rounded-2xl bg-white/70 dark:bg-slate-800/40 border border-slate-200 dark:border-slate-800 space-y-2.5">
          <span className="text-[10px] uppercase font-bold tracking-wider text-slate-500 dark:text-slate-400 block">
            {t.imagesToPdfScopeLabel}
          </span>
          <div className="grid grid-cols-2 gap-1.5 p-1 bg-slate-200/60 dark:bg-slate-800/70 rounded-xl border border-slate-300/40 dark:border-slate-700/50">
            <button
              type="button"
              onClick={() => setImagesToPdfScope('current')}
              className={`py-1.5 px-2 rounded-lg text-[11px] font-semibold transition-all cursor-pointer truncate ${
                isSingleCurrent
                  ? 'bg-white dark:bg-slate-900 text-slate-900 dark:text-white shadow-sm'
                  : 'text-slate-600 dark:text-slate-400 hover:text-slate-800 dark:hover:text-slate-200'
              }`}
            >
              {t.imagesToPdfScopeCurrent}
            </button>
            <button
              type="button"
              onClick={() => setImagesToPdfScope('all')}
              className={`py-1.5 px-2 rounded-lg text-[11px] font-semibold transition-all cursor-pointer truncate ${
                !isSingleCurrent
                  ? 'bg-white dark:bg-slate-900 text-slate-900 dark:text-white shadow-sm'
                  : 'text-slate-600 dark:text-slate-400 hover:text-slate-800 dark:hover:text-slate-200'
              }`}
            >
              {t.imagesToPdfScopeAll} ({includedCount})
            </button>
          </div>

          {isSingleCurrent && activeFile && (
            <div className="flex items-center gap-2 p-2 rounded-xl border border-slate-200 dark:border-slate-700/70 bg-white/80 dark:bg-slate-900/60">
              <ImageIcon className="w-3.5 h-3.5 text-blue-500 shrink-0" aria-hidden="true" />
              <span className="truncate font-medium text-slate-800 dark:text-slate-200 flex-1" title={activeFile.path}>
                {activeFile.name}
              </span>
              <span className="text-[10px] font-mono text-slate-500 dark:text-slate-400 shrink-0">
                1 {t.pageWord}
              </span>
            </div>
          )}
        </div>
      )}

      {/* Ordered & selectable page list (only relevant in Multiples mode) */}
      {imageFiles.length > 1 && !isSingleCurrent && (
      <div className="p-3.5 rounded-2xl bg-white/70 dark:bg-slate-800/40 border border-slate-200 dark:border-slate-800 space-y-2">
        <div className="flex items-center justify-between gap-2">
          <span className="text-[10px] uppercase font-bold tracking-wider text-slate-500 dark:text-slate-400">
            {t.imagesToPdfOrderLabel}
          </span>
          <div className="flex items-center gap-2 shrink-0">
            <button
              type="button"
              onClick={() => setImagesToPdfIncludeAll(!allIncluded)}
              className="text-[10px] font-semibold text-mint-600 dark:text-mint-400 hover:underline cursor-pointer"
            >
              {allIncluded ? t.pdfDeselectAll : t.pdfSelectAll}
            </button>
            <span className="text-[11px] font-mono font-bold text-mint-600 dark:text-mint-400">
              {includedCount}/{orderedFiles.length}
            </span>
          </div>
        </div>

        <div className="space-y-1.5 max-h-48 overflow-y-auto pr-0.5">
          {(() => {
            let pageNum = 0;
            return orderedFiles.map((file, idx) => {
              const checked = !imagesToPdfExcluded.includes(file.path);
              if (checked) pageNum += 1;
              return (
                <div
                  key={file.path}
                  className={`flex items-center justify-between gap-2 p-2 rounded-xl border transition-opacity ${
                    checked
                      ? 'border-slate-200 dark:border-slate-700/70 bg-white/80 dark:bg-slate-900/60'
                      : 'border-slate-200/50 dark:border-slate-800/50 bg-slate-100/50 dark:bg-slate-900/30 opacity-60'
                  }`}
                >
                  <label className="flex items-center gap-2 min-w-0 flex-1 cursor-pointer">
                    <input
                      type="checkbox"
                      checked={checked}
                      onChange={() => toggleImagesToPdfInclude(file.path)}
                      className="rounded accent-mint-500 shrink-0 cursor-pointer"
                    />
                    <span className="text-[10px] font-mono font-bold px-1.5 py-0.5 rounded bg-slate-200/70 dark:bg-slate-700/70 text-slate-600 dark:text-slate-300 shrink-0 min-w-[20px] text-center">
                      {checked ? pageNum : '—'}
                    </span>
                    <ImageIcon className="w-3.5 h-3.5 text-blue-500 shrink-0" aria-hidden="true" />
                    <span className="truncate font-medium text-slate-800 dark:text-slate-200" title={file.path}>
                      {file.name}
                    </span>
                  </label>
                  <div className="flex items-center gap-1 shrink-0">
                    <span className="text-[10px] font-mono text-slate-500 dark:text-slate-400 mr-1 hidden sm:inline">
                      {formatFileSize(file.sizeBytes, language)}
                    </span>
                    <button
                      type="button"
                      disabled={idx === 0}
                      aria-label={`${file.name} ↑`}
                      onClick={() => reorderImagesToPdf(idx, idx - 1)}
                      className="p-1 rounded-lg hover:bg-slate-200 dark:hover:bg-slate-700 text-slate-500 dark:text-slate-400 disabled:opacity-30 cursor-pointer disabled:cursor-not-allowed"
                    >
                      <ArrowUp className="w-3 h-3" aria-hidden="true" />
                    </button>
                    <button
                      type="button"
                      disabled={idx === orderedFiles.length - 1}
                      aria-label={`${file.name} ↓`}
                      onClick={() => reorderImagesToPdf(idx, idx + 1)}
                      className="p-1 rounded-lg hover:bg-slate-200 dark:hover:bg-slate-700 text-slate-500 dark:text-slate-400 disabled:opacity-30 cursor-pointer disabled:cursor-not-allowed"
                    >
                      <ArrowDown className="w-3 h-3" aria-hidden="true" />
                    </button>
                  </div>
                </div>
              );
            });
          })()}
        </div>
      </div>
      )}

      {/* Page layout settings */}
      <div className="p-3.5 rounded-2xl bg-white/70 dark:bg-slate-800/40 border border-slate-200 dark:border-slate-800 space-y-3">
        <div className="space-y-1.5">
          <span className="text-[10px] uppercase font-bold tracking-wider text-slate-500 dark:text-slate-400 block">
            {t.imagesToPdfPageSizeLabel}
          </span>
          <div className="grid grid-cols-3 gap-1.5">
            {pageSizes.map((s) => (
              <button
                key={s.id}
                type="button"
                onClick={() => setImagesToPdfOptions({ page_size: s.id })}
                className={`py-1.5 px-2 rounded-xl border text-[11px] font-semibold transition-all cursor-pointer truncate ${
                  imagesToPdfOptions.page_size === s.id
                    ? 'border-mint-500 bg-mint-500/15 text-mint-700 dark:text-mint-300 font-bold'
                    : 'border-slate-200 dark:border-slate-700 text-slate-600 dark:text-slate-400 hover:border-slate-300'
                }`}
                title={s.title}
              >
                {s.label}
              </button>
            ))}
          </div>
        </div>

        {imagesToPdfOptions.page_size !== 'fit_image' && (
          <>
            <div className="space-y-1.5">
              <span className="text-[10px] uppercase font-bold tracking-wider text-slate-500 dark:text-slate-400 block">
                {t.imagesToPdfOrientationLabel}
              </span>
              <div className="grid grid-cols-3 gap-1.5">
                {orientations.map((o) => (
                  <button
                    key={o.id}
                    type="button"
                    onClick={() => setImagesToPdfOptions({ orientation: o.id })}
                    className={`py-1.5 px-2 rounded-xl border text-[11px] font-semibold transition-all cursor-pointer ${
                      imagesToPdfOptions.orientation === o.id
                        ? 'border-mint-500 bg-mint-500/15 text-mint-700 dark:text-mint-300 font-bold'
                        : 'border-slate-200 dark:border-slate-700 text-slate-600 dark:text-slate-400 hover:border-slate-300'
                    }`}
                  >
                    {o.label}
                  </button>
                ))}
              </div>
            </div>

            <div className="space-y-1.5">
              <span className="text-[10px] uppercase font-bold tracking-wider text-slate-500 dark:text-slate-400 block">
                {t.imagesToPdfMarginLabel}
              </span>
              <div className="grid grid-cols-3 gap-1.5">
                {margins.map((m) => (
                  <button
                    key={m.value}
                    type="button"
                    onClick={() => setImagesToPdfOptions({ margin_pt: m.value })}
                    className={`py-1.5 px-2 rounded-xl border text-[11px] font-semibold transition-all cursor-pointer ${
                      imagesToPdfOptions.margin_pt === m.value
                        ? 'border-mint-500 bg-mint-500/15 text-mint-700 dark:text-mint-300 font-bold'
                        : 'border-slate-200 dark:border-slate-700 text-slate-600 dark:text-slate-400 hover:border-slate-300'
                    }`}
                  >
                    {m.label}
                  </button>
                ))}
              </div>
            </div>
          </>
        )}

        {/* Quality slider */}
        <div className="space-y-1 pt-1 border-t border-slate-200/70 dark:border-slate-700/60">
          <div className="flex justify-between text-[11px]">
            <span className="font-medium text-slate-600 dark:text-slate-300">
              {t.imagesToPdfQualityLabel}
            </span>
            <span className="font-mono font-bold text-mint-600 dark:text-mint-400">
              {imagesToPdfOptions.jpeg_quality}%
            </span>
          </div>
          <input
            type="range"
            aria-label={t.imagesToPdfQualityLabel}
            min={50}
            max={95}
            step={5}
            value={imagesToPdfOptions.jpeg_quality}
            onChange={(e) => setImagesToPdfOptions({ jpeg_quality: Number(e.target.value) })}
            className="w-full accent-mint-500 cursor-pointer"
          />
        </div>
      </div>

      {/* Safety note */}
      <div className="p-3 rounded-xl bg-slate-100 dark:bg-slate-800/60 text-[11px] text-slate-600 dark:text-slate-300 flex items-start gap-2 leading-snug">
        <ShieldCheck className="w-4 h-4 text-mint-500 shrink-0 mt-0.5" aria-hidden="true" />
        <span>{t.imagesToPdfSafetyNote}</span>
      </div>
    </div>
  );
};
