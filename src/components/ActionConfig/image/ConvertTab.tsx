import React from 'react';
import { useFileMintStore } from '../../../store/useFileMintStore';
import { OutputFormat } from '../../../types';
import { RefreshCw, AlertTriangle } from 'lucide-react';

export const ConvertTab: React.FC = () => {
  const { imageOptions, setImageOptions, files, activePreviewIndex, preview, t } = useFileMintStore();
  const activeFile = files[activePreviewIndex];

  return (
    <div className="space-y-4">
      <div className="flex items-center justify-between h-7 min-h-[28px]">
        <div className="flex items-center gap-2 text-xs font-bold uppercase tracking-wider text-slate-500 dark:text-slate-400">
          <RefreshCw className="w-3.5 h-3.5 text-mint-500 shrink-0" />
          <span>{t.outputFormatTitle}</span>
        </div>
      </div>

      <div className="grid grid-cols-2 gap-2 text-xs">
        {(['Original', 'Webp', 'Avif', 'Jpeg', 'Png'] as OutputFormat[]).map((fmt) => (
          <button
            key={fmt}
            onClick={() => setImageOptions({ format: fmt })}
            className={`p-3 rounded-xl border text-left transition-all ${
              imageOptions.format === fmt
                ? 'border-mint-500 bg-mint-500/10 font-bold text-mint-600 dark:text-mint-400'
                : 'border-slate-200 dark:border-slate-800 bg-white/60 dark:bg-slate-800/40 hover:bg-slate-100 dark:hover:bg-slate-800'
            }`}
          >
            <div className="font-semibold text-xs flex items-center justify-between gap-1.5">
              <div className="flex items-center gap-1.5 min-w-0">
                <span className="truncate">{fmt === 'Original' ? t.keepOriginal : fmt}</span>
                {fmt === 'Original' && activeFile?.format && (
                  <span className="text-[10px] font-mono px-1.5 py-0.2 rounded bg-slate-200/90 dark:bg-slate-700/80 text-slate-700 dark:text-slate-200 font-bold uppercase shrink-0">
                    {activeFile.format}
                  </span>
                )}
              </div>
              {fmt === 'Avif' && (
                <span className="text-[9px] px-1.5 py-0.2 rounded bg-purple-500/15 text-purple-600 dark:text-purple-400 font-bold uppercase shrink-0">
                  AV1
                </span>
              )}
            </div>
            <div className="text-[10px] text-slate-500 dark:text-slate-400 mt-0.5">
              {fmt === 'Webp' && t.webpDesc}
              {fmt === 'Avif' && t.avifDesc}
              {fmt === 'Jpeg' && t.jpegDesc}
              {fmt === 'Png' && t.pngDesc}
              {fmt === 'Original' &&
                (activeFile?.format
                  ? `${t.keepOriginalDesc} (${activeFile.format.toUpperCase()})`
                  : t.keepOriginalDesc)}
            </div>
          </button>
        ))}
      </div>

      {/* Warn user if converting alpha-transparent PNG to JPEG */}
      {preview?.transparency_loss_warning && (
        <div className="p-3.5 rounded-xl bg-amber-500/10 border border-amber-500/30 text-amber-600 dark:text-amber-400 text-xs flex items-start gap-2.5">
          <AlertTriangle className="w-4 h-4 shrink-0 mt-0.5" />
          <div>
            <span className="font-semibold block">{t.transparencyWarning}</span>
            <span>
              {t.transparencyWarningDesc}
            </span>
          </div>
        </div>
      )}
    </div>
  );
};
