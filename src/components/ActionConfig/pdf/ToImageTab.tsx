import React from 'react';
import { useFileMintStore } from '../../../store/useFileMintStore';
import { PdfImageFormat } from '../../../types';
import { ShieldCheck, Image as ImageIcon } from 'lucide-react';

export const ToImageTab: React.FC = () => {
  const {
    pdfToImageOptions,
    setPdfToImageOptions,
    activePdfPageSizePt,
    pdfPageRangeInput,
    setPdfPageRangeInput,
    selectedPdfPages,
    activePdfTotalPages,
    t,
  } = useFileMintStore();

  return (
    <div className="space-y-5">
      <div className="p-4 rounded-2xl bg-white/70 dark:bg-slate-800/40 border border-slate-200 dark:border-slate-800 space-y-2">
        <div className="flex items-center gap-2">
          <ImageIcon className="w-4 h-4 text-indigo-500" />
          <h3 className="font-bold text-xs text-slate-800 dark:text-slate-100">
            {t.pdfToImageTitle}
          </h3>
        </div>
        <p className="text-[11px] text-slate-500 dark:text-slate-400 leading-relaxed">
          {t.pdfToImageDesc}
        </p>
      </div>

      {/* Output format selector: JPG, JPEG, PNG, WebP */}
      <div className="space-y-2">
        <label className="text-xs font-bold uppercase tracking-wider text-slate-500 dark:text-slate-400 block">
          {t.pdfToImageFormatLabel}
        </label>
        <div className="grid grid-cols-4 gap-1.5">
          {(['jpg', 'jpeg', 'png', 'webp'] as PdfImageFormat[]).map((fmt) => {
            const isSelected = pdfToImageOptions.format === fmt;
            return (
              <button
                key={fmt}
                type="button"
                onClick={() => setPdfToImageOptions({ format: fmt })}
                className={`py-2.5 px-2 rounded-xl border text-center font-mono text-xs font-bold uppercase transition-all cursor-pointer ${
                  isSelected
                    ? 'border-mint-500 bg-mint-500/15 text-mint-600 dark:text-mint-400 shadow-sm ring-1 ring-mint-500/30'
                    : 'border-slate-200 dark:border-slate-800 bg-white/70 dark:bg-slate-800/40 text-slate-600 dark:text-slate-300 hover:bg-slate-100 dark:hover:bg-slate-800'
                }`}
              >
                {fmt}
              </button>
            );
          })}
        </div>
      </div>

      {/* DPI Resolution selector */}
      <div className="space-y-2">
        <div className="flex items-center justify-between">
          <label className="text-xs font-bold uppercase tracking-wider text-slate-500 dark:text-slate-400 block">
            {t.pdfToImageDpiLabel}
          </label>
          <span className="text-[11px] font-mono font-bold text-mint-500 bg-mint-500/10 px-2 py-0.5 rounded-md">
            {pdfToImageOptions.dpi} DPI
          </span>
        </div>

        <div className="grid grid-cols-2 gap-2">
          {[
            { dpi: 72, label: t.pdfToImageDpiWeb },
            { dpi: 150, label: t.pdfToImageDpiStandard },
            { dpi: 200, label: t.pdfToImageDpiHigh },
            { dpi: 300, label: t.pdfToImageDpiPrint },
          ].map((opt) => {
            const isSelected = pdfToImageOptions.dpi === opt.dpi;
            return (
              <button
                key={opt.dpi}
                type="button"
                onClick={() => setPdfToImageOptions({ dpi: opt.dpi })}
                className={`p-2.5 rounded-xl border text-left transition-all cursor-pointer ${
                  isSelected
                    ? 'border-mint-500 bg-mint-500/10 text-slate-900 dark:text-white shadow-sm ring-1 ring-mint-500/30'
                    : 'border-slate-200 dark:border-slate-800 bg-white/70 dark:bg-slate-800/40 text-slate-600 dark:text-slate-300 hover:bg-slate-100 dark:hover:bg-slate-800'
                }`}
              >
                <div className="font-mono font-bold text-xs">{opt.dpi} DPI</div>
                <div className="text-[10px] text-slate-500 dark:text-slate-400 mt-0.5">
                  {opt.label}
                </div>
              </button>
            );
          })}
        </div>

        {activePdfPageSizePt && (() => {
          const rawScale = pdfToImageOptions.dpi / 72;
          const maxRawEdge = Math.max(
            activePdfPageSizePt.width * rawScale,
            activePdfPageSizePt.height * rawScale
          );
          const effectiveScale = maxRawEdge > 8192 ? rawScale * (8192 / maxRawEdge) : rawScale;
          const estW = Math.max(1, Math.round(activePdfPageSizePt.width * effectiveScale));
          const estH = Math.max(1, Math.round(activePdfPageSizePt.height * effectiveScale));
          return (
            <div className="text-[11px] font-mono text-slate-500 dark:text-slate-400 bg-slate-100 dark:bg-slate-800/60 px-3 py-1.5 rounded-lg flex items-center justify-between">
              <span>{t.pdfToImageEstimatedDims}</span>
              <span className="font-bold text-slate-700 dark:text-slate-200">
                {estW} × {estH} px
              </span>
            </div>
          );
        })()}
      </div>

      {/* Quality & transparency options */}
      <div className="p-4 rounded-2xl bg-white/70 dark:bg-slate-800/40 border border-slate-200 dark:border-slate-800 space-y-3.5">
        {pdfToImageOptions.format === 'webp' && (
          <label className="flex items-start gap-2.5 cursor-pointer">
            <input
              type="checkbox"
              checked={pdfToImageOptions.lossless}
              onChange={(e) => setPdfToImageOptions({ lossless: e.target.checked })}
              className="rounded text-mint-500 accent-mint-500 mt-0.5"
            />
            <div>
              <span className="text-xs font-semibold block text-slate-800 dark:text-slate-200">
                {t.pdfToImageLossless}
              </span>
              <span className="text-[10px] text-slate-500 dark:text-slate-400">{t.pdfToImageLosslessDesc}</span>
            </div>
          </label>
        )}

        {(pdfToImageOptions.format === 'jpg' ||
          pdfToImageOptions.format === 'jpeg' ||
          (pdfToImageOptions.format === 'webp' && !pdfToImageOptions.lossless)) && (
          <div className="space-y-1.5">
            <div className="flex items-center justify-between text-xs">
              <span className="font-semibold text-slate-700 dark:text-slate-300">
                {t.pdfToImageQualityLabel}
              </span>
              <span className="font-mono font-bold text-mint-500">
                {pdfToImageOptions.quality}%
              </span>
            </div>
            <input
              type="range"
              aria-label={t.pdfToImageQualityLabel}
              min={10}
              max={100}
              step={1}
              value={pdfToImageOptions.quality}
              onChange={(e) =>
                setPdfToImageOptions({ quality: Number(e.target.value) })
              }
              className="w-full accent-mint-500 cursor-pointer"
            />
          </div>
        )}

        {pdfToImageOptions.format === 'png' && (
          <div className="text-[11px] text-slate-500 dark:text-slate-400">
            {t.pdfToImageLosslessPngNote}
          </div>
        )}

        {pdfToImageOptions.format === 'png' || pdfToImageOptions.format === 'webp' ? (
          <label className="flex items-start gap-2.5 pt-1 border-t border-slate-200/70 dark:border-slate-700/60 cursor-pointer">
            <input
              type="checkbox"
              checked={pdfToImageOptions.transparent_bg}
              onChange={(e) => setPdfToImageOptions({ transparent_bg: e.target.checked })}
              className="rounded text-mint-500 accent-mint-500 mt-0.5"
            />
            <div>
              <span className="text-xs font-semibold block text-slate-800 dark:text-slate-200">
                {t.pdfToImageTransparentBg}
              </span>
              <span className="text-[10px] text-slate-500 dark:text-slate-400">
                {t.pdfToImageTransparentBgDesc}
              </span>
            </div>
          </label>
        ) : (
          <div className="text-[10px] text-slate-500 dark:text-slate-400 pt-1 border-t border-slate-200/70 dark:border-slate-700/60">
            {t.pdfToImageWhiteBgNote}
          </div>
        )}
      </div>

      {/* Page Range Input synchronized with PdfPageGrid */}
      <div className="p-4 rounded-2xl bg-white/70 dark:bg-slate-800/40 border border-slate-200 dark:border-slate-800 space-y-2.5">
        <div className="flex items-center justify-between">
          <label className="text-[10px] uppercase font-bold tracking-wider text-slate-500 dark:text-slate-400 block">
            {t.pdfSplitRangeLabel}
          </label>
          <span className="text-[11px] font-mono font-bold text-mint-500 bg-mint-500/10 px-2 py-0.5 rounded-md">
            {selectedPdfPages.length} / {activePdfTotalPages} {t.pagesWord}
          </span>
        </div>

        <input
          type="text"
          aria-label={t.pdfSplitRangeLabel}
          value={pdfPageRangeInput}
          onChange={(e) => setPdfPageRangeInput(e.target.value)}
          placeholder={t.pdfSplitRangePlaceholder}
          className="w-full px-3 py-2 rounded-xl border border-slate-200 dark:border-slate-700 bg-white/80 dark:bg-slate-900/60 text-slate-800 dark:text-slate-100 font-mono text-xs focus:outline-none focus:ring-2 focus:ring-mint-500/30"
        />

        <p className="text-[11px] text-slate-500 dark:text-slate-400 leading-relaxed">
          {t.pdfSplitRangeHelp}
        </p>
      </div>

      <div className="p-3.5 rounded-xl bg-slate-100 dark:bg-slate-800/50 text-[11px] text-slate-500 dark:text-slate-400 flex items-center gap-2">
        <ShieldCheck className="w-4 h-4 text-mint-500 shrink-0" />
        <span>{t.pdfSafetyNote}</span>
      </div>
    </div>
  );
};
