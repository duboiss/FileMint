import React from 'react';
import { useFileMintStore } from '../../../store/useFileMintStore';
import { ColorFilter } from '../../../types';
import { RotateCw, FlipHorizontal, FlipVertical, Palette, Undo, Check, Sparkles } from 'lucide-react';

export const ManipulateTab: React.FC = () => {
  const {
    imageOptions,
    setRotation,
    toggleFlipHorizontal,
    toggleFlipVertical,
    setColorFilter,
    resetManipulations,
    t,
  } = useFileMintStore();

  const activeColorFilter =
    imageOptions.color_filter || (imageOptions.grayscale ? 'grayscale' : 'none');

  const hasActiveManipulations =
    (imageOptions.rotation || 0) !== 0 ||
    imageOptions.flip_horizontal ||
    imageOptions.flip_vertical ||
    activeColorFilter !== 'none';

  return (
    <div className="space-y-4">
      <div className="flex items-center justify-between h-7 min-h-[28px]">
        <div className="flex items-center gap-2 text-xs font-bold uppercase tracking-wider text-slate-500 dark:text-slate-400 shrink-0">
          <Sparkles className="w-3.5 h-3.5 text-mint-500 shrink-0" />
          <span className="whitespace-nowrap">{t.manipulationTitle}</span>
        </div>
        {hasActiveManipulations && (
          <button
            type="button"
            onClick={resetManipulations}
            className="text-[11px] text-slate-500 dark:text-slate-400 hover:text-mint-500 dark:hover:text-mint-400 flex items-center gap-1 transition-colors cursor-pointer shrink-0 ml-2 font-medium whitespace-nowrap"
            title={t.resetManipulations}
          >
            <Undo className="w-3 h-3 shrink-0" />
            <span>{t.reset}</span>
          </button>
        )}
      </div>

      <div className="p-3.5 rounded-2xl border border-slate-200 dark:border-slate-800 bg-white/70 dark:bg-slate-800/40 space-y-4">
        {/* 1. Rotation */}
        <div className="space-y-2">
          <div className="flex items-center gap-2 text-xs font-semibold text-slate-800 dark:text-slate-200">
            <RotateCw className="w-3.5 h-3.5 text-slate-500" />
            <span>{t.rotationTitle}</span>
          </div>

          <div className="grid grid-cols-4 gap-1.5">
            {[
              { angle: 0, label: t.rotate0 },
              { angle: 90, label: t.rotate90 },
              { angle: 180, label: t.rotate180 },
              { angle: 270, label: t.rotate270 },
            ].map(({ angle, label }) => {
              const isActive = ((imageOptions.rotation || 0) % 360) === angle;
              return (
                <button
                  key={angle}
                  type="button"
                  onClick={() => setRotation(angle)}
                  title={label}
                  className={`py-2 px-1 rounded-xl border text-center transition-all flex flex-col items-center gap-1.5 cursor-pointer ${
                    isActive
                      ? 'border-mint-500 bg-mint-500/10 text-mint-600 dark:text-mint-400 font-bold shadow-sm'
                      : 'border-slate-200 dark:border-slate-800 bg-white dark:bg-slate-900 text-slate-600 dark:text-slate-400 hover:border-slate-300 dark:hover:border-slate-700 hover:text-slate-900 dark:hover:text-white'
                  }`}
                >
                  <RotateCw
                    className="w-4 h-4 transition-transform duration-300"
                    style={{ transform: `rotate(${angle}deg)` }}
                  />
                  <span className="text-[11px] font-mono font-medium">{angle}°</span>
                </button>
              );
            })}
          </div>
        </div>

        {/* Separator */}
        <div className="border-t border-slate-200/70 dark:border-slate-700/50" />

        {/* 2. Miroir (Retournement) */}
        <div className="space-y-2">
          <div className="flex items-center gap-2 text-xs font-semibold text-slate-800 dark:text-slate-200">
            <FlipHorizontal className="w-3.5 h-3.5 text-slate-500" />
            <span>{t.flipTitle}</span>
          </div>

          <div className="grid grid-cols-2 gap-2">
            <button
              type="button"
              onClick={toggleFlipHorizontal}
              className={`py-2 px-2.5 rounded-xl border flex items-center justify-center gap-1.5 transition-all cursor-pointer ${
                imageOptions.flip_horizontal
                  ? 'border-mint-500 bg-mint-500/10 text-mint-600 dark:text-mint-400 font-semibold shadow-sm'
                  : 'border-slate-200 dark:border-slate-800 bg-white dark:bg-slate-900 text-slate-600 dark:text-slate-400 hover:border-slate-300 dark:hover:border-slate-700 hover:text-slate-900 dark:hover:text-white'
              }`}
              title={t.flipHorizontal}
            >
              <FlipHorizontal className="w-4 h-4 shrink-0" />
              <span className="text-xs whitespace-nowrap">{t.flipHorizontalLabel}</span>
              {imageOptions.flip_horizontal && (
                <Check className="w-3.5 h-3.5 text-mint-500 shrink-0" />
              )}
            </button>

            <button
              type="button"
              onClick={toggleFlipVertical}
              className={`py-2 px-2.5 rounded-xl border flex items-center justify-center gap-1.5 transition-all cursor-pointer ${
                imageOptions.flip_vertical
                  ? 'border-mint-500 bg-mint-500/10 text-mint-600 dark:text-mint-400 font-semibold shadow-sm'
                  : 'border-slate-200 dark:border-slate-800 bg-white dark:bg-slate-900 text-slate-600 dark:text-slate-400 hover:border-slate-300 dark:hover:border-slate-700 hover:text-slate-900 dark:hover:text-white'
              }`}
              title={t.flipVertical}
            >
              <FlipVertical className="w-4 h-4 shrink-0" />
              <span className="text-xs whitespace-nowrap">{t.flipVerticalLabel}</span>
              {imageOptions.flip_vertical && (
                <Check className="w-3.5 h-3.5 text-mint-500 shrink-0" />
              )}
            </button>
          </div>
        </div>

        {/* Separator */}
        <div className="border-t border-slate-200/70 dark:border-slate-700/50" />

        {/* 3. Effets de couleur */}
        <div className="space-y-2">
          <div className="flex items-center gap-2 text-xs font-semibold text-slate-800 dark:text-slate-200">
            <Palette className="w-3.5 h-3.5 text-slate-500" />
            <span>{t.colorEffectsTitle}</span>
          </div>

          <div className="grid grid-cols-5 gap-1.5">
            {[
              {
                id: 'none' as ColorFilter,
                label: t.filterNone,
                desc: t.filterNoneDesc,
                swatch: (
                  <span className="w-4 h-4 rounded-full bg-gradient-to-tr from-rose-400 via-amber-300 to-sky-400 border border-slate-300 dark:border-slate-600 shadow-xs" />
                ),
              },
              {
                id: 'grayscale' as ColorFilter,
                label: t.filterGrayscale,
                desc: t.filterGrayscaleDesc,
                swatch: (
                  <span className="w-4 h-4 rounded-full bg-gradient-to-br from-slate-200 via-slate-400 to-slate-700 border border-slate-400/40 shadow-xs" />
                ),
              },
              {
                id: 'sepia' as ColorFilter,
                label: t.filterSepia,
                desc: t.filterSepiaDesc,
                swatch: (
                  <span className="w-4 h-4 rounded-full bg-gradient-to-br from-[#edd6b3] via-[#b8860b] to-[#5c3a21] border border-amber-800/30 shadow-xs" />
                ),
              },
              {
                id: 'invert' as ColorFilter,
                label: t.filterInvert,
                desc: t.filterInvertDesc,
                swatch: (
                  <span className="w-4 h-4 rounded-full bg-gradient-to-br from-indigo-500 via-fuchsia-500 to-amber-300 border border-indigo-400/30 shadow-xs" />
                ),
              },
              {
                id: 'binarize' as ColorFilter,
                label: t.filterBinarize,
                desc: t.filterBinarizeDesc,
                swatch: (
                  <span className="w-4 h-4 rounded-full bg-[linear-gradient(90deg,#0f172a_50%,#ffffff_50%)] border border-slate-400 dark:border-slate-600 shadow-xs" />
                ),
              },
            ].map(({ id, label, desc, swatch }) => {
              const isActive = activeColorFilter === id;
              return (
                <button
                  key={id}
                  type="button"
                  onClick={() => setColorFilter(id)}
                  title={`${label} : ${desc}`}
                  className={`py-2 px-1 rounded-xl border text-center transition-all flex flex-col items-center justify-center gap-1.5 cursor-pointer ${
                    isActive
                      ? 'border-mint-500 bg-mint-500/10 text-mint-600 dark:text-mint-400 font-bold shadow-sm'
                      : 'border-slate-200 dark:border-slate-800 bg-white dark:bg-slate-900 text-slate-600 dark:text-slate-400 hover:border-slate-300 dark:hover:border-slate-700 hover:text-slate-900 dark:hover:text-white'
                  }`}
                >
                  {swatch}
                  <span className="text-[10px] sm:text-[11px] font-medium leading-tight truncate w-full text-center">
                    {label}
                  </span>
                </button>
              );
            })}
          </div>

          {activeColorFilter !== 'none' && (
            <div className="pt-0.5 text-[10px] text-slate-500 dark:text-slate-400 flex items-center gap-1.5">
              <span className="w-1.5 h-1.5 rounded-full bg-mint-500 shrink-0" />
              <span className="truncate">
                {activeColorFilter === 'grayscale'
                  ? t.filterGrayscaleDesc
                  : activeColorFilter === 'sepia'
                  ? t.filterSepiaDesc
                  : activeColorFilter === 'invert'
                  ? t.filterInvertDesc
                  : t.filterBinarizeDesc}
              </span>
            </div>
          )}
        </div>
      </div>

      {hasActiveManipulations && (
        <div className="space-y-3 animate-fadeIn">
          <button
            type="button"
            onClick={resetManipulations}
            className="w-full py-2 px-3 rounded-xl border border-dashed border-slate-300 dark:border-slate-700 hover:border-amber-500/60 hover:bg-amber-500/5 text-slate-500 hover:text-amber-600 dark:hover:text-amber-400 text-xs font-medium flex items-center justify-center gap-1.5 transition-all cursor-pointer"
          >
            <Undo className="w-3.5 h-3.5" />
            <span>{t.resetManipulations}</span>
          </button>
        </div>
      )}
    </div>
  );
};
