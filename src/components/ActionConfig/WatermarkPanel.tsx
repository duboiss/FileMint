import React, { useEffect, useState } from 'react';
import { useFileMintStore } from '../../store/useFileMintStore';
import {
  WATERMARK_COLORS,
  appendDateToWatermarkText,
} from '../../utils/watermarkRenderer';
import type { ImageWatermarkOptions, WatermarkOptions } from '../../types';
import { Stamp, Calendar, ShieldCheck, Grid3X3, AlignCenter, Info, Palette } from 'lucide-react';

interface WatermarkPanelProps {
  mode: 'image' | 'pdf';
}

export const WatermarkPanel: React.FC<WatermarkPanelProps> = ({ mode }) => {
  const {
    watermarkOptions,
    setWatermarkOptions,
    imageOptions,
    setImageOptions,
    defaultWatermarkText,
    language,
    t,
  } = useFileMintStore();

  const isImageMode = mode === 'image';
  const activeImageWm = imageOptions.watermark ?? null;
  const isImageEnabled = Boolean(activeImageWm);

  // Unified view of current fields depending on PDF (separate flatten pipeline) vs Image (unified Rust pipeline)
  const currentText = isImageMode ? (activeImageWm?.text ?? watermarkOptions.text) : watermarkOptions.text;
  const currentMode = isImageMode ? (activeImageWm?.mode ?? watermarkOptions.mode) : watermarkOptions.mode;
  const currentOpacity = isImageMode ? (activeImageWm?.opacity ?? watermarkOptions.opacity) : watermarkOptions.opacity;
  const currentFontSize = isImageMode ? (activeImageWm?.font_size ?? watermarkOptions.fontSize) : watermarkOptions.fontSize;
  const currentAngle = isImageMode ? (activeImageWm?.angle ?? watermarkOptions.angle) : watermarkOptions.angle;
  const currentSpacing = isImageMode ? (activeImageWm?.spacing ?? watermarkOptions.spacing) : watermarkOptions.spacing;
  const currentColor = isImageMode ? (activeImageWm?.color ?? watermarkOptions.color) : watermarkOptions.color;
  const normalizedHex = /^#[0-9a-fA-F]{6}$/.test(currentColor) ? currentColor.toLowerCase() : '#475569';
  const isCustomColor = !WATERMARK_COLORS.some((c) => c.hex.toLowerCase() === normalizedHex);
  const [hexDraft, setHexDraft] = useState(normalizedHex);

  useEffect(() => {
    setHexDraft(normalizedHex);
  }, [normalizedHex]);

  const buildImageWm = (patch: Partial<ImageWatermarkOptions>): ImageWatermarkOptions => ({
    text: activeImageWm?.text ?? (watermarkOptions.text || defaultWatermarkText),
    mode: activeImageWm?.mode ?? watermarkOptions.mode,
    opacity: activeImageWm?.opacity ?? watermarkOptions.opacity,
    font_size: activeImageWm?.font_size ?? watermarkOptions.fontSize,
    angle: activeImageWm?.angle ?? watermarkOptions.angle,
    spacing: activeImageWm?.spacing ?? watermarkOptions.spacing,
    color: activeImageWm?.color ?? watermarkOptions.color,
    ...patch,
  });

  const updateFields = (patch: Partial<WatermarkOptions>) => {
    setWatermarkOptions(patch);
    if (isImageMode && isImageEnabled) {
      const imgPatch: Partial<ImageWatermarkOptions> = {};
      if (patch.text !== undefined) imgPatch.text = patch.text;
      if (patch.mode !== undefined) imgPatch.mode = patch.mode;
      if (patch.opacity !== undefined) imgPatch.opacity = patch.opacity;
      if (patch.fontSize !== undefined) imgPatch.font_size = patch.fontSize;
      if (patch.angle !== undefined) imgPatch.angle = patch.angle;
      if (patch.spacing !== undefined) imgPatch.spacing = patch.spacing;
      if (patch.color !== undefined) imgPatch.color = patch.color;
      setImageOptions({ watermark: buildImageWm(imgPatch) });
    }
  };

  const toggleImageWatermark = () => {
    if (isImageEnabled) {
      setImageOptions({ watermark: null });
    } else {
      const text = watermarkOptions.text.trim() ? watermarkOptions.text : defaultWatermarkText;
      setImageOptions({ watermark: buildImageWm({ text }) });
    }
  };

  const handleAddDate = () => {
    updateFields({ text: appendDateToWatermarkText(currentText, language) });
  };

  const controlsDisabled = isImageMode && !isImageEnabled;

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

      {/* Explicit enable toggle for unified image pipeline */}
      {isImageMode && (
        <div className="p-3 rounded-2xl bg-white/70 dark:bg-slate-800/40 border border-slate-200 dark:border-slate-800 flex items-center justify-between gap-3">
          <span className="font-semibold text-slate-800 dark:text-slate-100">
            {t.watermarkEnableLabel}
          </span>
          <button
            type="button"
            role="switch"
            aria-checked={isImageEnabled}
            aria-label={t.watermarkEnableLabel}
            onClick={toggleImageWatermark}
            className={`relative inline-flex h-5 w-9 shrink-0 cursor-pointer rounded-full border-2 border-transparent transition-colors duration-200 ease-in-out focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-mint-500 ${
              isImageEnabled ? 'bg-mint-500' : 'bg-slate-300 dark:bg-slate-700'
            }`}
          >
            <span
              className={`pointer-events-none inline-block h-4 w-4 transform rounded-full bg-white shadow-sm ring-0 transition duration-200 ease-in-out ${
                isImageEnabled ? 'translate-x-4' : 'translate-x-0'
              }`}
            />
          </button>
        </div>
      )}

      <div className={controlsDisabled ? 'space-y-4 opacity-50 pointer-events-none' : 'space-y-4'}>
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
              disabled={controlsDisabled}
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
            disabled={controlsDisabled}
            value={currentText}
            onChange={(e) => updateFields({ text: e.target.value })}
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
              disabled={controlsDisabled}
              onClick={() => updateFields({ mode: 'tiled' })}
              className={`py-1.5 px-2 rounded-lg text-[11px] font-semibold flex items-center justify-center gap-1.5 transition-all cursor-pointer ${
                currentMode === 'tiled'
                  ? 'bg-white dark:bg-slate-900 text-slate-900 dark:text-white shadow-sm'
                  : 'text-slate-600 dark:text-slate-400 hover:text-slate-800 dark:hover:text-slate-200'
              }`}
            >
              <Grid3X3 className="w-3.5 h-3.5 text-mint-500" aria-hidden="true" />
              <span>{t.watermarkModeTiled}</span>
            </button>
            <button
              type="button"
              disabled={controlsDisabled}
              onClick={() => updateFields({ mode: 'center' })}
              className={`py-1.5 px-2 rounded-lg text-[11px] font-semibold flex items-center justify-center gap-1.5 transition-all cursor-pointer ${
                currentMode === 'center'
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
              <span className="font-mono font-bold text-mint-600 dark:text-mint-400">{currentOpacity}%</span>
            </div>
            <input
              type="range"
              aria-label={t.watermarkOpacityLabel}
              disabled={controlsDisabled}
              min={10}
              max={80}
              step={2}
              value={currentOpacity}
              onChange={(e) => updateFields({ opacity: Number(e.target.value) })}
              className="w-full accent-mint-500 cursor-pointer"
            />
          </div>

          {/* Font size */}
          <div className="space-y-1">
            <div className="flex justify-between text-[11px]">
              <span className="font-medium text-slate-600 dark:text-slate-300">{t.watermarkSizeLabel}</span>
              <span className="font-mono font-bold text-mint-600 dark:text-mint-400">{currentFontSize}</span>
            </div>
            <input
              type="range"
              aria-label={t.watermarkSizeLabel}
              disabled={controlsDisabled}
              min={12}
              max={56}
              step={1}
              value={currentFontSize}
              onChange={(e) => updateFields({ fontSize: Number(e.target.value) })}
              className="w-full accent-mint-500 cursor-pointer"
            />
          </div>

          {/* Angle */}
          <div className="space-y-1">
            <div className="flex justify-between text-[11px]">
              <span className="font-medium text-slate-600 dark:text-slate-300">{t.watermarkAngleLabel}</span>
              <span className="font-mono font-bold text-mint-600 dark:text-mint-400">{currentAngle}°</span>
            </div>
            <input
              type="range"
              aria-label={t.watermarkAngleLabel}
              disabled={controlsDisabled}
              min={-60}
              max={60}
              step={5}
              value={currentAngle}
              onChange={(e) => updateFields({ angle: Number(e.target.value) })}
              className="w-full accent-mint-500 cursor-pointer"
            />
          </div>

          {/* Spacing (tiled only) */}
          {currentMode === 'tiled' && (
            <div className="space-y-1">
              <div className="flex justify-between text-[11px]">
                <span className="font-medium text-slate-600 dark:text-slate-300">{t.watermarkSpacingLabel}</span>
                <span className="font-mono font-bold text-mint-600 dark:text-mint-400">{currentSpacing}%</span>
              </div>
              <input
                type="range"
                aria-label={t.watermarkSpacingLabel}
                disabled={controlsDisabled}
                min={60}
                max={200}
                step={5}
                value={currentSpacing}
                onChange={(e) => updateFields({ spacing: Number(e.target.value) })}
                className="w-full accent-mint-500 cursor-pointer"
              />
            </div>
          )}

          {/* Color swatches + full palette picker + hex input */}
          <div className="space-y-2 pt-1.5 border-t border-slate-200/70 dark:border-slate-700/60">
            <div className="flex items-center justify-between gap-2">
              <span className="text-[11px] font-medium text-slate-600 dark:text-slate-300">
                {t.watermarkColorLabel}
              </span>
              <div className="flex items-center gap-1.5">
                {WATERMARK_COLORS.map((c) => {
                  const selected = normalizedHex === c.hex.toLowerCase();
                  return (
                    <button
                      key={c.id}
                      type="button"
                      disabled={controlsDisabled}
                      aria-label={`${t.watermarkColorLabel}: ${c.id}`}
                      aria-pressed={selected}
                      onClick={() => updateFields({ color: c.hex })}
                      className={`w-6 h-6 rounded-full border-2 transition-transform cursor-pointer focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-mint-500 ${
                        selected ? 'border-mint-500 scale-110 ring-2 ring-mint-500/30' : 'border-slate-300 dark:border-slate-600'
                      }`}
                      style={{ backgroundColor: c.hex }}
                    />
                  );
                })}
                <label
                  title={t.watermarkCustomColorLabel}
                  className={`relative w-6 h-6 rounded-full border-2 flex items-center justify-center transition-transform overflow-hidden ${
                    controlsDisabled ? 'cursor-not-allowed' : 'cursor-pointer'
                  } ${
                    isCustomColor
                      ? 'border-mint-500 scale-110 ring-2 ring-mint-500/30'
                      : 'border-slate-300 dark:border-slate-600 hover:scale-105'
                  }`}
                  style={
                    isCustomColor
                      ? { backgroundColor: normalizedHex }
                      : {
                          background:
                            'conic-gradient(#ef4444, #f59e0b, #10b981, #3b82f6, #8b5cf6, #ec4899, #ef4444)',
                        }
                  }
                >
                  <Palette
                    className="w-3 h-3 text-white drop-shadow-[0_1px_1px_rgba(0,0,0,0.65)] pointer-events-none"
                    aria-hidden="true"
                  />
                  <input
                    type="color"
                    aria-label={t.watermarkCustomColorLabel}
                    disabled={controlsDisabled}
                    value={normalizedHex}
                    onChange={(e) => {
                      const next = e.target.value.toLowerCase();
                      setHexDraft(next);
                      updateFields({ color: next });
                    }}
                    className="sr-only"
                  />
                </label>
              </div>
            </div>
            <div className="flex items-center justify-end gap-1.5">
              <span
                className="w-3.5 h-3.5 rounded-full border border-slate-300 dark:border-slate-600 shrink-0"
                style={{ backgroundColor: normalizedHex }}
                aria-hidden="true"
              />
              <input
                type="text"
                aria-label="Hex"
                disabled={controlsDisabled}
                maxLength={7}
                spellCheck={false}
                value={hexDraft.toUpperCase()}
                onChange={(e) => {
                  const raw = e.target.value.trim();
                  const prefixed = raw.startsWith('#') ? raw : `#${raw}`;
                  const cleaned = `#${prefixed.slice(1).replace(/[^0-9a-fA-F]/g, '').slice(0, 6)}`;
                  setHexDraft(cleaned);
                  if (/^#[0-9a-fA-F]{6}$/.test(cleaned)) {
                    updateFields({ color: cleaned.toLowerCase() });
                  }
                }}
                onBlur={() => {
                  if (!/^#[0-9a-fA-F]{6}$/.test(hexDraft)) {
                    setHexDraft(normalizedHex);
                  }
                }}
                className="w-[74px] px-2 py-0.5 rounded-lg border border-slate-200 dark:border-slate-700 bg-white dark:bg-slate-900 text-slate-700 dark:text-slate-200 font-mono text-[10px] uppercase text-center focus:outline-none focus:ring-2 focus:ring-mint-500/40"
              />
            </div>
          </div>
        </div>
      </div>

      {/* PDF-only DPI selector OR unified image pipeline hint */}
      {mode === 'pdf' ? (
        <div className="p-3.5 rounded-2xl bg-white/70 dark:bg-slate-800/40 border border-slate-200 dark:border-slate-800 space-y-2">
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
        </div>
      ) : (
        <div className="p-3 rounded-xl bg-mint-500/5 border border-mint-500/20 text-[11px] text-slate-600 dark:text-slate-300 flex items-start gap-2 leading-snug">
          <Info className="w-4 h-4 text-mint-500 shrink-0 mt-0.5" aria-hidden="true" />
          <span>{t.watermarkUnifiedFormatNote}</span>
        </div>
      )}

      {/* Security / flattening note */}
      <div className="p-3 rounded-xl bg-slate-100 dark:bg-slate-800/60 text-[11px] text-slate-600 dark:text-slate-300 flex items-start gap-2 leading-snug">
        <ShieldCheck className="w-4 h-4 text-mint-500 shrink-0 mt-0.5" aria-hidden="true" />
        <span>{t.watermarkFlattenedNote}</span>
      </div>
    </div>
  );
};
