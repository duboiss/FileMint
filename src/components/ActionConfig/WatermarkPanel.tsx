import React from 'react';
import { useFileMintStore } from '../../store/useFileMintStore';
import {
  WATERMARK_COLORS,
  appendDateToWatermarkText,
} from '../../utils/watermarkRenderer';
import type { WatermarkImageFormat } from '../../types';
import { Stamp, Calendar, ShieldCheck, Grid3X3, AlignCenter } from 'lucide-react';

interface WatermarkPanelProps {
  mode: 'image' | 'pdf';
}

export const WatermarkPanel: React.FC<WatermarkPanelProps> = ({ mode }) => {
  const { watermarkOptions, setWatermarkOptions, language, t } = useFileMintStore();

  const presets = [
    { id: 'rental', label: t.watermarkPresetRental, text: t.watermarkPresetRentalText },
    { id: 'id', label: t.watermarkPresetId, text: t.watermarkPresetIdText },
    { id: 'bank', label: t.watermarkPresetBank, text: t.watermarkPresetBankText },
    { id: 'confidential', label: t.watermarkPresetConfidential, text: t.watermarkPresetConfidentialText },
  ];

  const handleApplyPreset = (presetText: string) => {
    setWatermarkOptions({ text: appendDateToWatermarkText(presetText, language) });
  };

  const handleAddDate = () => {
    setWatermarkOptions({ text: appendDateToWatermarkText(watermarkOptions.text, language) });
  };

  return (
    <div className="space-y-4 text-xs">
      {/* Header */}
      <div className="flex items-start gap-2.5 p-3 rounded-2xl bg-mint-500/5 dark:bg-mint-500/10 border border-mint-500/20">
        <Stamp className="w-4 h-4 text-mint-500 shrink-0 mt-0.5" aria-hidden="true" />
        <div>
          <h3 className="font-bold text-slate-800 dark:text-slate-100">{t.watermarkTitle}</h3>
          <p className="text-[11px] text-slate-500 dark:text-slate-400 mt-0.5 leading-snug">
            {t.watermarkSubtitle}
          </p>
        </div>
      </div>

      {/* 1-click quick templates */}
      <div className="space-y-1.5">
        <span className="text-[10px] uppercase font-bold tracking-wider text-slate-500 dark:text-slate-400 block px-0.5">
          {t.watermarkPresetsLabel}
        </span>
        <div className="grid grid-cols-2 gap-1.5">
          {presets.map((preset) => (
            <button
              key={preset.id}
              type="button"
              onClick={() => handleApplyPreset(preset.text)}
              className="px-3 py-2 rounded-xl border border-slate-200 dark:border-slate-700/80 bg-white/70 dark:bg-slate-800/50 hover:border-mint-500/60 hover:bg-mint-500/10 text-slate-700 dark:text-slate-200 font-semibold text-[11px] text-left transition-all cursor-pointer truncate focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-mint-500"
              title={preset.text}
            >
              {preset.label}
            </button>
          ))}
        </div>
      </div>

      {/* Custom text + today's date */}
      <div className="p-3.5 rounded-2xl bg-white/70 dark:bg-slate-800/40 border border-slate-200 dark:border-slate-800 space-y-2.5">
        <div className="flex items-center justify-between gap-2">
          <label
            htmlFor={`watermark-text-${mode}`}
            className="text-[10px] uppercase font-bold tracking-wider text-slate-500 dark:text-slate-400"
          >
            {t.watermarkTextLabel}
          </label>
          <button
            type="button"
            onClick={handleAddDate}
            className="inline-flex items-center gap-1 px-2 py-0.5 rounded-lg bg-slate-100 dark:bg-slate-700/70 hover:bg-mint-500/15 hover:text-mint-600 dark:hover:text-mint-400 text-[10px] font-semibold text-slate-600 dark:text-slate-300 transition-colors cursor-pointer"
          >
            <Calendar className="w-3 h-3" aria-hidden="true" />
            <span>{t.watermarkAddDate}</span>
          </button>
        </div>

        <textarea
          id={`watermark-text-${mode}`}
          rows={2}
          maxLength={120}
          value={watermarkOptions.text}
          onChange={(e) => setWatermarkOptions({ text: e.target.value })}
          placeholder={t.watermarkTextPlaceholder}
          className="w-full px-3 py-2 rounded-xl border border-slate-200 dark:border-slate-700 bg-white dark:bg-slate-900 text-slate-800 dark:text-slate-100 text-xs focus:outline-none focus:ring-2 focus:ring-mint-500/40 resize-none"
        />
      </div>

      {/* Layout mode */}
      <div className="space-y-1.5">
        <span className="text-[10px] uppercase font-bold tracking-wider text-slate-500 dark:text-slate-400 block px-0.5">
          {t.watermarkModeLabel}
        </span>
        <div className="grid grid-cols-2 gap-1.5 p-1 bg-slate-200/60 dark:bg-slate-800/70 rounded-xl border border-slate-300/40 dark:border-slate-700/50">
          <button
            type="button"
            onClick={() => setWatermarkOptions({ mode: 'tiled' })}
            className={`py-1.5 px-2 rounded-lg text-[11px] font-semibold flex items-center justify-center gap-1.5 transition-all cursor-pointer ${
              watermarkOptions.mode === 'tiled'
                ? 'bg-white dark:bg-slate-900 text-slate-900 dark:text-white shadow-sm'
                : 'text-slate-600 dark:text-slate-400 hover:text-slate-800 dark:hover:text-slate-200'
            }`}
          >
            <Grid3X3 className="w-3.5 h-3.5 text-mint-500" aria-hidden="true" />
            <span>{t.watermarkModeTiled}</span>
          </button>
          <button
            type="button"
            onClick={() => setWatermarkOptions({ mode: 'center' })}
            className={`py-1.5 px-2 rounded-lg text-[11px] font-semibold flex items-center justify-center gap-1.5 transition-all cursor-pointer ${
              watermarkOptions.mode === 'center'
                ? 'bg-white dark:bg-slate-900 text-slate-900 dark:text-white shadow-sm'
                : 'text-slate-600 dark:text-slate-400 hover:text-slate-800 dark:hover:text-slate-200'
            }`}
          >
            <AlignCenter className="w-3.5 h-3.5 text-mint-500" aria-hidden="true" />
            <span>{t.watermarkModeCenter}</span>
          </button>
        </div>
      </div>

      {/* Style sliders */}
      <div className="p-3.5 rounded-2xl bg-white/70 dark:bg-slate-800/40 border border-slate-200 dark:border-slate-800 space-y-3">
        {/* Opacity */}
        <div className="space-y-1">
          <div className="flex justify-between text-[11px]">
            <span className="font-medium text-slate-600 dark:text-slate-300">{t.watermarkOpacityLabel}</span>
            <span className="font-mono font-bold text-mint-600 dark:text-mint-400">{watermarkOptions.opacity}%</span>
          </div>
          <input
            type="range"
            aria-label={t.watermarkOpacityLabel}
            min={10}
            max={80}
            step={2}
            value={watermarkOptions.opacity}
            onChange={(e) => setWatermarkOptions({ opacity: Number(e.target.value) })}
            className="w-full accent-mint-500 cursor-pointer"
          />
        </div>

        {/* Font size */}
        <div className="space-y-1">
          <div className="flex justify-between text-[11px]">
            <span className="font-medium text-slate-600 dark:text-slate-300">{t.watermarkSizeLabel}</span>
            <span className="font-mono font-bold text-mint-600 dark:text-mint-400">{watermarkOptions.fontSize}</span>
          </div>
          <input
            type="range"
            aria-label={t.watermarkSizeLabel}
            min={12}
            max={56}
            step={1}
            value={watermarkOptions.fontSize}
            onChange={(e) => setWatermarkOptions({ fontSize: Number(e.target.value) })}
            className="w-full accent-mint-500 cursor-pointer"
          />
        </div>

        {/* Angle */}
        <div className="space-y-1">
          <div className="flex justify-between text-[11px]">
            <span className="font-medium text-slate-600 dark:text-slate-300">{t.watermarkAngleLabel}</span>
            <span className="font-mono font-bold text-mint-600 dark:text-mint-400">{watermarkOptions.angle}°</span>
          </div>
          <input
            type="range"
            aria-label={t.watermarkAngleLabel}
            min={-60}
            max={60}
            step={5}
            value={watermarkOptions.angle}
            onChange={(e) => setWatermarkOptions({ angle: Number(e.target.value) })}
            className="w-full accent-mint-500 cursor-pointer"
          />
        </div>

        {/* Spacing (tiled only) */}
        {watermarkOptions.mode === 'tiled' && (
          <div className="space-y-1">
            <div className="flex justify-between text-[11px]">
              <span className="font-medium text-slate-600 dark:text-slate-300">{t.watermarkSpacingLabel}</span>
              <span className="font-mono font-bold text-mint-600 dark:text-mint-400">{watermarkOptions.spacing}%</span>
            </div>
            <input
              type="range"
              aria-label={t.watermarkSpacingLabel}
              min={60}
              max={200}
              step={5}
              value={watermarkOptions.spacing}
              onChange={(e) => setWatermarkOptions({ spacing: Number(e.target.value) })}
              className="w-full accent-mint-500 cursor-pointer"
            />
          </div>
        )}

        {/* Color swatches */}
        <div className="flex items-center justify-between pt-1 border-t border-slate-200/70 dark:border-slate-700/60">
          <span className="text-[11px] font-medium text-slate-600 dark:text-slate-300">
            {t.watermarkColorLabel}
          </span>
          <div className="flex items-center gap-2">
            {WATERMARK_COLORS.map((c) => {
              const selected = watermarkOptions.color.toLowerCase() === c.hex.toLowerCase();
              return (
                <button
                  key={c.id}
                  type="button"
                  aria-label={`${t.watermarkColorLabel}: ${c.id}`}
                  aria-pressed={selected}
                  onClick={() => setWatermarkOptions({ color: c.hex })}
                  className={`w-6 h-6 rounded-full border-2 transition-transform cursor-pointer focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-mint-500 ${
                    selected ? 'border-mint-500 scale-110 ring-2 ring-mint-500/30' : 'border-slate-300 dark:border-slate-600'
                  }`}
                  style={{ backgroundColor: c.hex }}
                />
              );
            })}
          </div>
        </div>
      </div>

      {/* Output settings */}
      <div className="p-3.5 rounded-2xl bg-white/70 dark:bg-slate-800/40 border border-slate-200 dark:border-slate-800 space-y-2">
        {mode === 'pdf' ? (
          <>
            <span className="text-[10px] uppercase font-bold tracking-wider text-slate-500 dark:text-slate-400 block">
              {t.watermarkPdfDpiLabel}
            </span>
            <div className="grid grid-cols-2 gap-1.5">
              {[150, 200].map((dpi) => (
                <button
                  key={dpi}
                  type="button"
                  onClick={() => setWatermarkOptions({ pdfDpi: dpi })}
                  className={`py-1.5 rounded-xl border text-[11px] font-mono font-bold transition-all cursor-pointer ${
                    watermarkOptions.pdfDpi === dpi
                      ? 'border-mint-500 bg-mint-500/15 text-mint-700 dark:text-mint-300'
                      : 'border-slate-200 dark:border-slate-700 text-slate-600 dark:text-slate-400 hover:border-slate-300'
                  }`}
                >
                  {dpi} DPI
                </button>
              ))}
            </div>
          </>
        ) : (
          <>
            <span className="text-[10px] uppercase font-bold tracking-wider text-slate-500 dark:text-slate-400 block">
              {t.watermarkImageFormatLabel}
            </span>
            <div className="grid grid-cols-3 gap-1.5">
              {(['jpg', 'png', 'webp'] as WatermarkImageFormat[]).map((fmt) => (
                <button
                  key={fmt}
                  type="button"
                  onClick={() => setWatermarkOptions({ imageFormat: fmt })}
                  className={`py-1.5 rounded-xl border text-[11px] font-mono font-bold uppercase transition-all cursor-pointer ${
                    watermarkOptions.imageFormat === fmt
                      ? 'border-mint-500 bg-mint-500/15 text-mint-700 dark:text-mint-300'
                      : 'border-slate-200 dark:border-slate-700 text-slate-600 dark:text-slate-400 hover:border-slate-300'
                  }`}
                >
                  {fmt}
                </button>
              ))}
            </div>
          </>
        )}
      </div>

      {/* Security / flattening note */}
      <div className="p-3 rounded-xl bg-slate-100 dark:bg-slate-800/60 text-[11px] text-slate-600 dark:text-slate-300 flex items-start gap-2 leading-snug">
        <ShieldCheck className="w-4 h-4 text-mint-500 shrink-0 mt-0.5" aria-hidden="true" />
        <span>{t.watermarkFlattenedNote}</span>
      </div>
    </div>
  );
};
