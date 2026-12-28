import React from 'react';
import { useFileMintStore, formatFileSize } from '../../../store/useFileMintStore';
import { FileText, Sliders, Loader2 } from 'lucide-react';

interface PreviewFooterProps {
  isImage: boolean;
  isCompressionActive: boolean;
  isTargetSizeMode: boolean;
  isLossless: boolean;
  canAdjustQuality: boolean;
  showEstimatedSize: boolean;
  estimatedBytes: number | undefined;
  savedPercentage: number | undefined;
}

export const PreviewFooter: React.FC<PreviewFooterProps> = ({
  isImage,
  isCompressionActive,
  isTargetSizeMode,
  isLossless,
  canAdjustQuality,
  showEstimatedSize,
  estimatedBytes,
  savedPercentage,
}) => {
  const { imageOptions, setImageOptions, pdfOptions, setPdfOptions, previewLoading, language, t } =
    useFileMintStore();

  const getPdfProfileLabel = (profile: string) => {
    switch (profile) {
      case 'Readable':
        return t.profileReadable;
      case 'Balanced':
        return t.profileBalanced;
      case 'Compact':
        return t.profileCompact;
      default:
        return profile;
    }
  };

  return (
    <>
    <div className="px-6 py-2.5 border-t border-slate-800 bg-slate-900/95 backdrop-blur-md z-20 flex flex-wrap items-center justify-between gap-4 text-xs">
      {!isImage ? (
        <div className="flex flex-wrap items-center gap-3">
          <div className="flex items-center gap-1.5 text-slate-300 font-semibold shrink-0">
            <FileText className="w-3.5 h-3.5 text-mint-400" />
            <span>{t.pdfProfileSelected}</span>
          </div>
          <div className="flex items-center bg-slate-800/90 p-0.5 rounded-xl border border-slate-700/60 shrink-0">
            {(['Readable', 'Balanced', 'Compact'] as const).map((p) => (
              <button
                key={p}
                type="button"
                onClick={() => setPdfOptions({ profile: p, target_size_kb: null })}
                className={`px-3 py-1 rounded-lg text-xs font-medium transition-all cursor-pointer ${
                  pdfOptions.profile === p && !pdfOptions.target_size_kb
                    ? 'bg-mint-500 text-slate-950 font-bold shadow-sm'
                    : 'text-slate-400 hover:text-slate-200 hover:bg-slate-700/50'
                }`}
              >
                {getPdfProfileLabel(p)}
              </button>
            ))}
          </div>
          <span className="hidden md:inline text-[11px] text-slate-400">
            {t.pdfExplanation}
          </span>
        </div>
      ) : !isCompressionActive ? (
        <div className="flex items-center gap-3">
          <span className="px-2.5 py-1 rounded-xl bg-slate-800 text-slate-400 border border-slate-700/60 font-medium">
            {t.noCompression}
          </span>
          <button
            type="button"
            onClick={() => setImageOptions({ compress: true })}
            className="px-3 py-1 rounded-xl bg-mint-500 hover:bg-mint-400 text-slate-950 font-bold transition-all cursor-pointer shadow-sm hover:scale-[1.02]"
          >
            {t.enableCompression}
          </button>
        </div>
      ) : isTargetSizeMode ? (
        <div className="flex items-center gap-2">
          <span className="px-2.5 py-1 rounded-xl bg-mint-500/10 text-mint-400 border border-mint-500/20 font-bold">
            {t.compressionModeTargetSize} : ≤ {imageOptions.target_size_kb} Ko
          </span>
        </div>
      ) : isLossless ? (
        <div className="flex items-center gap-3">
          <span className="px-2.5 py-1 rounded-xl bg-mint-500/10 text-mint-400 border border-mint-500/20 font-bold">
            {t.lossless}
          </span>
          <button
            type="button"
            onClick={() => setImageOptions({ lossless: false })}
            className="text-xs text-slate-400 hover:text-slate-200 underline cursor-pointer"
          >
            {t.compressionModeQuality}
          </button>
        </div>
      ) : (
        <>
          <div className="flex items-center gap-3">
            <div className="flex items-center gap-1.5 text-slate-300 font-semibold shrink-0">
              <Sliders className="w-3.5 h-3.5 text-mint-400" />
              <span>{t.encodingQuality}</span>
            </div>

            <div className="flex items-center bg-slate-800/90 p-0.5 rounded-xl border border-slate-700/60 shrink-0">
              <button
                type="button"
                onClick={() => setImageOptions({ quality: 50, lossless: false, compress: true })}
                className={`px-3 py-1 rounded-lg text-xs font-medium transition-all cursor-pointer ${
                  imageOptions.quality === 50 && !imageOptions.lossless
                    ? 'bg-mint-500 text-slate-950 font-bold shadow-sm'
                    : 'text-slate-400 hover:text-slate-200 hover:bg-slate-700/50'
                }`}
                title="50% - Qualité légère"
              >
                {t.qualityLight} (50)
              </button>
              <button
                type="button"
                onClick={() => setImageOptions({ quality: 75, lossless: false, compress: true })}
                className={`px-3 py-1 rounded-lg text-xs font-medium transition-all cursor-pointer ${
                  imageOptions.quality === 75 && !imageOptions.lossless
                    ? 'bg-mint-500 text-slate-950 font-bold shadow-sm'
                    : 'text-slate-400 hover:text-slate-200 hover:bg-slate-700/50'
                }`}
                title="75% - Qualité équilibrée"
              >
                {t.qualityBalanced} (75)
              </button>
              <button
                type="button"
                onClick={() => setImageOptions({ quality: 100, lossless: false, compress: true })}
                className={`px-3 py-1 rounded-lg text-xs font-medium transition-all cursor-pointer ${
                  imageOptions.quality === 100 && !imageOptions.lossless
                    ? 'bg-mint-500 text-slate-950 font-bold shadow-sm'
                    : 'text-slate-400 hover:text-slate-200 hover:bg-slate-700/50'
                }`}
                title="100% - Qualité maximum"
              >
                {t.qualityMax} (100)
              </button>
            </div>
          </div>

          <div className="flex-1 min-w-[200px] max-w-sm flex items-center gap-3">
            <input
              type="range"
              aria-label={t.compressionLevel}
              min="10"
              max="100"
              step="1"
              value={imageOptions.quality}
              onChange={(e) =>
                setImageOptions({ quality: Number(e.target.value), lossless: false, compress: true })
              }
              className="w-full accent-mint-500 cursor-pointer"
            />
            <span className="font-mono font-bold text-mint-400 bg-mint-500/10 px-2.5 py-1 rounded-lg border border-mint-500/20 text-xs min-w-[54px] text-center shrink-0">
              {imageOptions.quality}%
            </span>
          </div>
        </>
      )}

      <div className="flex items-center gap-4 shrink-0">
        {canAdjustQuality && (
          <label className="flex items-center gap-2 cursor-pointer text-slate-300 hover:text-white transition-colors">
            <input
              type="checkbox"
              checked={imageOptions.lossless}
              onChange={(e) => setImageOptions({ lossless: e.target.checked })}
              className="rounded text-mint-500 accent-mint-500 cursor-pointer"
            />
            <span className="text-xs font-medium">{t.lossless}</span>
          </label>
        )}

        <div className="w-[1px] h-4 bg-slate-800" />

        {previewLoading ? (
          <div className="flex items-center gap-1.5 text-mint-400 text-xs font-medium">
            <Loader2 className="w-3.5 h-3.5 animate-spin" />
            <span className="text-[11px]">{t.previewLoading}</span>
          </div>
        ) : showEstimatedSize && estimatedBytes !== undefined ? (
          <div className="flex items-center gap-2 font-mono text-xs">
            <span className="text-slate-400">{t.result}</span>
            <strong
              className="text-mint-400 cursor-help"
              title={t.estimatedSizeTooltip}
            >
              ~{formatFileSize(estimatedBytes, language)}
            </strong>
            {savedPercentage !== undefined && savedPercentage > 0 && (
              <span
                className="px-2 py-0.5 rounded-full bg-emerald-500/20 text-emerald-400 font-bold text-[10px] cursor-help"
                title={t.estimatedSizeTooltip}
              >
                -{savedPercentage.toFixed(0)}%
              </span>
            )}
            {savedPercentage !== undefined && savedPercentage === 0 && (
              <span
                className="px-2 py-0.5 rounded-full bg-slate-800 text-slate-400 font-medium text-[10px] cursor-help"
                title={t.estimatedSizeTooltip}
              >
                0%
              </span>
            )}
          </div>
        ) : null}
      </div>
    </div>

    <div className="min-h-[2rem] px-4 sm:px-6 py-1 border-t border-slate-800/80 bg-slate-950/70 flex items-center justify-between text-[11px] text-slate-400 gap-3 select-none overflow-x-auto no-scrollbar">
      <div className="flex items-center gap-2.5 sm:gap-3.5 shrink-0 py-0.5">
        <span className="font-semibold text-slate-400 shrink-0 hidden md:inline">
          {t.shortcuts}
        </span>
        <span className="inline-flex items-center gap-1 whitespace-nowrap shrink-0">
          <kbd className="px-1.5 py-0.2 rounded bg-slate-800 border border-slate-700 font-mono text-[10px] text-slate-300">
            Esc
          </kbd>
          <span>{t.shortcutEsc}</span>
        </span>
        <span className="inline-flex items-center gap-1 whitespace-nowrap shrink-0">
          <kbd className="px-1.5 py-0.2 rounded bg-slate-800 border border-slate-700 font-mono text-[10px] text-slate-300">
            +
          </kbd>
          <span className="text-slate-500">/</span>
          <kbd className="px-1.5 py-0.2 rounded bg-slate-800 border border-slate-700 font-mono text-[10px] text-slate-300">
            -
          </kbd>
          <span>{t.shortcutZoom}</span>
        </span>
        {canAdjustQuality && (
          <span className="inline-flex items-center gap-1 whitespace-nowrap shrink-0">
            <kbd className="px-1.5 py-0.2 rounded bg-slate-800 border border-slate-700 font-mono text-[10px] text-slate-300">
              [
            </kbd>
            <span className="text-slate-500">/</span>
            <kbd className="px-1.5 py-0.2 rounded bg-slate-800 border border-slate-700 font-mono text-[10px] text-slate-300">
              ]
            </kbd>
            <span className="hidden sm:inline">{t.compressionLevel}</span>
            <span className="sm:hidden">{t.tagQuality}</span>
          </span>
        )}
        <span className="inline-flex items-center gap-1 whitespace-nowrap shrink-0">
          <kbd className="px-1.5 py-0.2 rounded bg-slate-800 border border-slate-700 font-mono text-[10px] text-slate-300">
            0
          </kbd>
          <span>{t.shortcutReset}</span>
        </span>
        <span className="inline-flex items-center gap-1 whitespace-nowrap shrink-0">
          <kbd className="px-1.5 py-0.2 rounded bg-slate-800 border border-slate-700 font-mono text-[10px] text-slate-300">
            L
          </kbd>
          <span>{t.loupeTitle}</span>
        </span>
        <span className="inline-flex items-center gap-1 whitespace-nowrap shrink-0">
          <kbd className="px-1.5 py-0.2 rounded bg-slate-800 border border-slate-700 font-mono text-[10px] text-slate-300">
            {t.spaceKey}
          </kbd>
          <span>200%/400%</span>
        </span>
      </div>

      <div className="shrink-0 whitespace-nowrap text-slate-400 flex items-center gap-1.5 pl-3 border-l border-slate-800/80 text-[10px] sm:text-[11px]">
        <span className="hidden xl:inline">{t.privacyBadge}</span>
        <span className="xl:hidden flex items-center gap-1.5">
          <span className="w-1.5 h-1.5 rounded-full bg-emerald-400 shrink-0" />
          <span>{t.privacyBadgeShort}</span>
        </span>
      </div>
    </div>
    </>
  );
};
