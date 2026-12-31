import React, { useState } from 'react';
import { useFileMintStore } from '../../../store/useFileMintStore';
import {
  Sliders,
  Target,
  Shield,
  MapPin,
  MapPinOff,
  Camera,
  Info,
} from 'lucide-react';

export const CompressTab: React.FC = () => {
  const { imageOptions, setImageOptions, files, activePreviewIndex, t } = useFileMintStore();
  const [imageTargetUnit, setImageTargetUnit] = useState<'kb' | 'mb'>('kb');
  const activeFile = files[activePreviewIndex];

  return (
    <div className="space-y-4">
      <div className="flex items-center justify-between h-7 min-h-[28px]">
        <div className="flex items-center gap-2 text-xs font-bold uppercase tracking-wider text-slate-500 dark:text-slate-400">
          <Sliders className="w-3.5 h-3.5 text-mint-500 shrink-0" />
          <span>{t.compressionLevel}</span>
        </div>
      </div>

      {/* Main compression toggle */}
      <div className="p-3.5 rounded-2xl bg-white/70 dark:bg-slate-800/40 border border-slate-200 dark:border-slate-800 flex items-center justify-between gap-4">
        <div className="flex items-center gap-3 min-w-0 pr-1">
          <div
            className={`p-2 rounded-xl shrink-0 transition-colors ${
              imageOptions.compress !== false
                ? 'bg-mint-500/15 text-mint-600 dark:text-mint-400'
                : 'bg-slate-100 dark:bg-slate-800 text-slate-500 dark:text-slate-400'
            }`}
          >
            <Sliders className="w-4 h-4" />
          </div>
          <div className="min-w-0">
            <div className="text-xs font-semibold text-slate-800 dark:text-slate-100 flex items-center gap-2">
              <span>{t.enableCompression}</span>
            </div>
            <p className="text-[11px] text-slate-500 dark:text-slate-400 mt-0.5 leading-snug">
              {imageOptions.compress !== false ? t.enableCompressionDesc : t.noCompressionDesc}
            </p>
          </div>
        </div>

        <button
          type="button"
          role="switch"
          aria-checked={imageOptions.compress !== false}
          onClick={() => {
            const enabling = imageOptions.compress === false;
            if (enabling) {
              // Avoid silently jumping from the !compress JPEG cap (Q=92) up to Q=100
              // left over from preset_none, which would inflate file size unexpectedly.
              setImageOptions({
                compress: true,
                ...(imageOptions.quality >= 100 ? { quality: 82 } : {}),
              });
            } else {
              setImageOptions({ compress: false });
            }
          }}
          className={`relative inline-flex h-6 w-11 shrink-0 cursor-pointer rounded-full border-2 border-transparent transition-colors duration-200 ease-in-out focus:outline-none ml-2 ${
            imageOptions.compress !== false ? 'bg-mint-500' : 'bg-slate-300 dark:bg-slate-700'
          }`}
        >
          <span
            className={`pointer-events-none inline-block h-5 w-5 transform rounded-full bg-white shadow-lg ring-0 transition duration-200 ease-in-out ${
              imageOptions.compress !== false ? 'translate-x-5' : 'translate-x-0'
            }`}
          />
        </button>
      </div>

      {/* Informative note explaining structural optimization */}
      <div className="p-3 rounded-2xl bg-slate-100/70 dark:bg-slate-800/30 border border-slate-200/60 dark:border-slate-800/60 text-[11px] text-slate-500 dark:text-slate-400 leading-relaxed flex items-start gap-2.5">
        <Info className="w-4 h-4 text-mint-500 shrink-0 mt-0.5" />
        <span>{t.compressionExplanationNote}</span>
      </div>

      {imageOptions.compress !== false && (
        <>
          {/* Mode switch: Manual quality vs Target size */}
          <div className="grid grid-cols-2 p-1 bg-slate-200/50 dark:bg-slate-800/60 rounded-2xl border border-slate-300/40 dark:border-slate-700/50 text-[11px] font-semibold shadow-inner">
            <button
              type="button"
              onClick={() => setImageOptions({ target_size_kb: null, compress: true })}
              className={`py-2 px-3 rounded-xl transition-all cursor-pointer flex items-center justify-center gap-1.5 ${
                !imageOptions.target_size_kb
                  ? 'bg-white dark:bg-slate-900 text-slate-900 dark:text-white shadow-sm ring-1 ring-slate-200 dark:ring-slate-800 font-bold'
                  : 'text-slate-500 hover:text-slate-700 dark:hover:text-slate-300'
              }`}
            >
              <span>{t.compressionModeQuality}</span>
            </button>
            <button
              type="button"
              onClick={() =>
                setImageOptions({
                  target_size_kb: imageOptions.target_size_kb || 500,
                  compress: true,
                })
              }
              className={`py-2 px-3 rounded-xl transition-all cursor-pointer flex items-center justify-center gap-1.5 ${
                imageOptions.target_size_kb
                  ? 'bg-white dark:bg-slate-900 text-slate-900 dark:text-white shadow-sm ring-1 ring-slate-200 dark:ring-slate-800 font-bold'
                  : 'text-slate-500 hover:text-slate-700 dark:hover:text-slate-300'
              }`}
            >
              <span>{t.compressionModeTargetSize}</span>
            </button>
          </div>

          {/* Target Size mode card */}
          {imageOptions.target_size_kb ? (
            <div className="p-4 rounded-2xl bg-white/70 dark:bg-slate-800/40 border border-slate-200 dark:border-slate-800 space-y-4">
              <div className="flex justify-between items-center text-xs font-medium">
                <span className="text-slate-600 dark:text-slate-300 font-semibold flex items-center gap-1.5">
                  <Target className="w-4 h-4 text-mint-500" />
                  <span>{t.targetSizeTitle}</span>
                </span>
                <span className="font-mono font-bold text-mint-500 text-sm bg-mint-500/10 px-2.5 py-0.5 rounded-lg border border-mint-500/20">
                  ≤ {(imageOptions.target_size_kb || 500) >= 1024
                    ? `${((imageOptions.target_size_kb || 500) / 1024).toFixed(
                        (imageOptions.target_size_kb || 500) % 1024 === 0 ? 0 : 1
                      )} ${t.mbUnit}`
                    : `${imageOptions.target_size_kb || 500} ${t.kbUnit}`}
                </span>
              </div>

              {/* Quick pills */}
              <div className="space-y-1.5">
                <span className="text-[10px] uppercase font-bold tracking-wider text-slate-500 dark:text-slate-400">
                  {t.targetSizeQuickPills}
                </span>
                <div className="grid grid-cols-5 gap-1.5">
                  {[
                    { label: `200 ${t.kbUnit}`, kb: 200 },
                    { label: `500 ${t.kbUnit}`, kb: 500 },
                    { label: `1 ${t.mbUnit}`, kb: 1024 },
                    { label: `2 ${t.mbUnit}`, kb: 2048 },
                    { label: `5 ${t.mbUnit}`, kb: 5120 },
                  ].map((item) => {
                    const isSelected = imageOptions.target_size_kb === item.kb;
                    return (
                      <button
                        key={item.kb}
                        type="button"
                        onClick={() => setImageOptions({ target_size_kb: item.kb, compress: true })}
                        className={`py-2 px-1 rounded-xl text-center text-xs transition-all cursor-pointer font-medium ${
                          isSelected
                            ? 'bg-mint-500 text-slate-950 font-bold shadow-sm'
                            : 'bg-white/60 dark:bg-slate-900/40 border border-slate-200 dark:border-slate-800 text-slate-600 dark:text-slate-400 hover:border-slate-300 dark:hover:border-slate-700'
                        }`}
                      >
                        {item.label}
                      </button>
                    );
                  })}
                </div>
              </div>

              {/* Custom input */}
              <div className="space-y-1.5 pt-1">
                <label className="text-[10px] uppercase font-bold tracking-wider text-slate-500 dark:text-slate-400">
                  {t.targetSizeCustomLabel}
                </label>
                <div className="flex items-center gap-2">
                  <input
                    type="number"
                    aria-label={t.targetSizeCustomLabel}
                    min="20"
                    max="50000"
                    step={imageTargetUnit === 'mb' ? '0.1' : '50'}
                    value={
                      imageTargetUnit === 'mb'
                        ? Number(((imageOptions.target_size_kb || 500) / 1024).toFixed(2))
                        : imageOptions.target_size_kb || 500
                    }
                    onChange={(e) => {
                      const val = Math.max(1, Number(e.target.value) || 1);
                      const kb = imageTargetUnit === 'mb' ? Math.round(val * 1024) : Math.round(val);
                      setImageOptions({ target_size_kb: kb, compress: true });
                    }}
                    className="flex-1 px-3 py-2 rounded-xl border border-slate-200 dark:border-slate-700 bg-white/80 dark:bg-slate-900/60 text-slate-800 dark:text-slate-100 font-mono text-sm focus:outline-none focus:ring-2 focus:ring-mint-500/30"
                  />
                  <div className="flex items-center p-0.5 bg-slate-200/50 dark:bg-slate-800/60 rounded-xl border border-slate-300/40 dark:border-slate-700/50 text-xs font-semibold">
                    <button
                      type="button"
                      onClick={() => setImageTargetUnit('kb')}
                      className={`py-1.5 px-3 rounded-lg transition-all cursor-pointer ${
                        imageTargetUnit === 'kb'
                          ? 'bg-white dark:bg-slate-900 text-slate-900 dark:text-white shadow-sm'
                          : 'text-slate-500 dark:text-slate-400 hover:text-slate-600 dark:hover:text-slate-200'
                      }`}
                    >
                      {t.kbUnit}
                    </button>
                    <button
                      type="button"
                      onClick={() => setImageTargetUnit('mb')}
                      className={`py-1.5 px-3 rounded-lg transition-all cursor-pointer ${
                        imageTargetUnit === 'mb'
                          ? 'bg-white dark:bg-slate-900 text-slate-900 dark:text-white shadow-sm'
                          : 'text-slate-500 dark:text-slate-400 hover:text-slate-600 dark:hover:text-slate-200'
                      }`}
                    >
                      {t.mbUnit}
                    </button>
                  </div>
                </div>
              </div>

              <div className="p-3 rounded-xl bg-mint-500/10 border border-mint-500/20 text-[11px] text-slate-600 dark:text-slate-300 leading-relaxed">
                {t.targetSizeDesc}
              </div>
            </div>
          ) : (
            /* Manual Quality mode card */
            <div className="p-4 rounded-2xl bg-white/70 dark:bg-slate-800/40 border border-slate-200 dark:border-slate-800 space-y-4">
              <div className="flex justify-between items-center text-xs font-medium">
                <span className="text-slate-500">{t.encodingQuality}</span>
                <span className="font-mono font-bold text-mint-500 text-sm bg-mint-500/10 px-2.5 py-0.5 rounded-lg border border-mint-500/20">
                  {imageOptions.quality} / 100
                </span>
              </div>

              <div className="grid grid-cols-3 gap-2">
                <button
                  type="button"
                  onClick={() => setImageOptions({ quality: 50, compress: true })}
                  className={`py-2 px-2.5 rounded-xl border text-center transition-all flex flex-col items-center justify-center gap-0.5 cursor-pointer ${
                    imageOptions.quality <= 55
                      ? 'border-mint-500 bg-mint-500/15 text-mint-600 dark:text-mint-400 font-bold shadow-sm'
                      : 'border-slate-200 dark:border-slate-800 bg-white/60 dark:bg-slate-900/40 text-slate-600 dark:text-slate-400 hover:border-slate-300 dark:hover:border-slate-700 hover:bg-slate-50 dark:hover:bg-slate-800/60'
                  }`}
                >
                  <span className="text-xs font-semibold">{t.qualityLight}</span>
                  <span className="text-[10px] opacity-70 font-mono">50</span>
                </button>

                <button
                  type="button"
                  onClick={() => setImageOptions({ quality: 75, compress: true })}
                  className={`py-2 px-2.5 rounded-xl border text-center transition-all flex flex-col items-center justify-center gap-0.5 cursor-pointer ${
                    imageOptions.quality > 55 && imageOptions.quality < 90
                      ? 'border-mint-500 bg-mint-500/15 text-mint-600 dark:text-mint-400 font-bold shadow-sm'
                      : 'border-slate-200 dark:border-slate-800 bg-white/60 dark:bg-slate-900/40 text-slate-600 dark:text-slate-400 hover:border-slate-300 dark:hover:border-slate-700 hover:bg-slate-50 dark:hover:bg-slate-800/60'
                  }`}
                >
                  <span className="text-xs font-semibold">{t.qualityBalanced}</span>
                  <span className="text-[10px] opacity-70 font-mono">75</span>
                </button>

                <button
                  type="button"
                  onClick={() => setImageOptions({ quality: 100, compress: true })}
                  className={`py-2 px-2.5 rounded-xl border text-center transition-all flex flex-col items-center justify-center gap-0.5 cursor-pointer ${
                    imageOptions.quality >= 90
                      ? 'border-mint-500 bg-mint-500/15 text-mint-600 dark:text-mint-400 font-bold shadow-sm'
                      : 'border-slate-200 dark:border-slate-800 bg-white/60 dark:bg-slate-900/40 text-slate-600 dark:text-slate-400 hover:border-slate-300 dark:hover:border-slate-700 hover:bg-slate-50 dark:hover:bg-slate-800/60'
                  }`}
                >
                  <span className="text-xs font-semibold">{t.qualityMax}</span>
                  <span className="text-[10px] opacity-70 font-mono">100</span>
                </button>
              </div>

              <div className="space-y-1.5 pt-1">
                <input
                  type="range"
                  aria-label={t.compressionLevel}
                  min="10"
                  max="100"
                  value={imageOptions.quality}
                  onChange={(e) =>
                    setImageOptions({ quality: Number(e.target.value), compress: true })
                  }
                  className="w-full accent-mint-500 cursor-pointer"
                />
                <div className="relative h-4 text-[10px] text-slate-500 dark:text-slate-400 font-mono">
                  <button
                    type="button"
                    onClick={() => setImageOptions({ quality: 10, compress: true })}
                    className="absolute left-0 hover:text-mint-500 transition-colors cursor-pointer"
                    title="Qualité minimum (10)"
                  >
                    10
                  </button>
                  <button
                    type="button"
                    onClick={() => setImageOptions({ quality: 50, compress: true })}
                    className={`absolute left-[44.4%] -translate-x-1/2 hover:text-mint-500 transition-colors cursor-pointer ${
                      imageOptions.quality === 50 ? 'text-mint-500 font-bold' : ''
                    }`}
                    title="Qualité 50 (Léger)"
                  >
                    50
                  </button>
                  <button
                    type="button"
                    onClick={() => setImageOptions({ quality: 75, compress: true })}
                    className={`absolute left-[72.2%] -translate-x-1/2 hover:text-mint-500 transition-colors cursor-pointer font-medium ${
                      imageOptions.quality === 75 ? 'text-mint-500 font-bold' : ''
                    }`}
                    title="Qualité 75 (Équilibré)"
                  >
                    75
                  </button>
                  <button
                    type="button"
                    onClick={() => setImageOptions({ quality: 100, compress: true })}
                    className="absolute right-0 hover:text-mint-500 transition-colors cursor-pointer"
                    title="Qualité maximum (100)"
                  >
                    100
                  </button>
                </div>
              </div>
            </div>
          )}

          <label className="flex items-center gap-2.5 text-xs text-slate-700 dark:text-slate-300 cursor-pointer p-3 rounded-xl border border-slate-200 dark:border-slate-800 bg-white/40 dark:bg-slate-800/30">
            <input
              type="checkbox"
              checked={imageOptions.lossless}
              onChange={(e) => setImageOptions({ lossless: e.target.checked })}
              className="rounded text-mint-500 accent-mint-500"
            />
            <div>
              <span className="font-medium block">{t.lossless}</span>
              <span className="text-[11px] text-slate-500 dark:text-slate-400">{t.losslessDesc}</span>
            </div>
          </label>
        </>
      )}

      <div className="p-3.5 rounded-2xl border border-slate-200 dark:border-slate-800 bg-white/70 dark:bg-slate-800/40 space-y-3">
        <div className="flex items-center justify-between">
          <div className="flex items-center gap-2 text-xs font-semibold text-slate-800 dark:text-slate-200">
            <Shield className="w-3.5 h-3.5 text-mint-500" />
            <span>{t.metadataPrivacyTitle}</span>
          </div>
          {activeFile?.hasGps && (
            <span className="text-[10px] font-bold px-2 py-0.5 rounded-md bg-amber-500/15 text-amber-600 dark:text-amber-400 flex items-center gap-1">
              <span>📍</span>
              <span>{t.gpsDetectedBadge}</span>
            </span>
          )}
        </div>

        <p className="text-[11px] text-slate-500 dark:text-slate-400 leading-relaxed">
          {t.metadataPrivacyDesc}
        </p>

        {activeFile?.hasGps && (
          <div className="p-2.5 rounded-xl bg-amber-500/10 border border-amber-500/30 flex items-center gap-2 text-[11px] text-amber-800 dark:text-amber-200">
            <MapPin className="w-3.5 h-3.5 text-amber-500 shrink-0" />
            <span className="font-medium">{t.gpsDetectedNotice}</span>
          </div>
        )}

        <div className="grid grid-cols-1 gap-2">
          <button
            type="button"
            onClick={() => setImageOptions({ metadata_policy: 'RemoveGps' })}
            className={`p-3 rounded-xl border text-left transition-all cursor-pointer flex items-start gap-2.5 ${
              imageOptions.metadata_policy === 'RemoveGps'
                ? 'border-mint-500 bg-mint-500/10 text-slate-900 dark:text-white shadow-sm ring-1 ring-mint-500/30'
                : 'border-slate-200 dark:border-slate-800 bg-white/60 dark:bg-slate-900/40 text-slate-600 dark:text-slate-400 hover:border-slate-300 dark:hover:border-slate-700'
            }`}
          >
            <MapPinOff className="w-4 h-4 text-mint-500 shrink-0 mt-0.5" />
            <div className="flex-1 min-w-0">
              <div className="flex items-center justify-between">
                <span className="font-semibold text-xs text-slate-800 dark:text-slate-100">
                  {t.metadataRemoveGps}
                </span>
                <span className="text-[9px] uppercase font-bold tracking-wider px-1.5 py-0.5 rounded bg-mint-500/20 text-mint-600 dark:text-mint-400">
                  {t.recommended}
                </span>
              </div>
              <p className="text-[11px] text-slate-500 dark:text-slate-400 mt-0.5 leading-normal">
                {t.metadataRemoveGpsDesc}
              </p>
            </div>
          </button>

          <button
            type="button"
            onClick={() => setImageOptions({ metadata_policy: 'RemoveAll' })}
            className={`p-3 rounded-xl border text-left transition-all cursor-pointer flex items-start gap-2.5 ${
              imageOptions.metadata_policy === 'RemoveAll'
                ? 'border-mint-500 bg-mint-500/10 text-slate-900 dark:text-white shadow-sm ring-1 ring-mint-500/30'
                : 'border-slate-200 dark:border-slate-800 bg-white/60 dark:bg-slate-900/40 text-slate-600 dark:text-slate-400 hover:border-slate-300 dark:hover:border-slate-700'
            }`}
          >
            <Shield className="w-4 h-4 text-blue-500 shrink-0 mt-0.5" />
            <div className="flex-1 min-w-0">
              <span className="font-semibold text-xs text-slate-800 dark:text-slate-100 block">
                {t.metadataRemoveAll}
              </span>
              <p className="text-[11px] text-slate-500 dark:text-slate-400 mt-0.5 leading-normal">
                {t.metadataRemoveAllDesc}
              </p>
            </div>
          </button>

          <button
            type="button"
            onClick={() => setImageOptions({ metadata_policy: 'KeepAll' })}
            className={`p-3 rounded-xl border text-left transition-all cursor-pointer flex items-start gap-2.5 ${
              imageOptions.metadata_policy === 'KeepAll'
                ? 'border-mint-500 bg-mint-500/10 text-slate-900 dark:text-white shadow-sm ring-1 ring-mint-500/30'
                : 'border-slate-200 dark:border-slate-800 bg-white/60 dark:bg-slate-900/40 text-slate-600 dark:text-slate-400 hover:border-slate-300 dark:hover:border-slate-700'
            }`}
          >
            <Camera className="w-4 h-4 text-slate-500 shrink-0 mt-0.5" />
            <div className="flex-1 min-w-0">
              <span className="font-semibold text-xs text-slate-800 dark:text-slate-100 block">
                {t.metadataKeepAll}
              </span>
              <p className="text-[11px] text-slate-500 dark:text-slate-400 mt-0.5 leading-normal">
                {t.metadataKeepAllDesc}
              </p>
            </div>
          </button>
        </div>
      </div>
    </div>
  );
};
