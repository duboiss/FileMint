import React from 'react';
import {
  useFileMintStore,
  getProfileDisplayName,
  formatResizeSummary,
} from '../../store/useFileMintStore';
import { ImageConfigTab } from '../../types';
import { FileJson, Sliders, Download, Upload, Check, AlertTriangle } from 'lucide-react';

interface ProfilesSectionProps {
  onExport: () => void;
  onTriggerImport: () => void;
  fileInputRef: React.RefObject<HTMLInputElement>;
  onFileInputChange: (e: React.ChangeEvent<HTMLInputElement>) => void;
  toastMessage: string | null;
  errorMessage: string | null;
}

export const ProfilesSection: React.FC<ProfilesSectionProps> = ({
  onExport,
  onTriggerImport,
  fileInputRef,
  onFileInputChange,
  toastMessage,
  errorMessage,
}) => {
  const {
    defaultImageTab,
    setDefaultImageTab,
    defaultImagePreset,
    setDefaultImagePreset,
    defaultWatermarkText,
    setDefaultWatermarkText,
    customProfiles,
    t,
  } = useFileMintStore();

  return (
    <div className="space-y-1.5">
      <h4 className="font-bold uppercase tracking-wider text-[10px] text-slate-400 dark:text-slate-500 flex items-center gap-1.5 px-1">
        <Sliders className="w-3 h-3 text-mint-500" />
        <span>{t.defaultTabSection}</span>
      </h4>
      <div className="p-3 rounded-2xl border border-slate-200 dark:border-slate-800 bg-slate-50 dark:bg-slate-800/40 space-y-3">
        <div>
          <span className="font-semibold block text-slate-800 dark:text-slate-200 text-xs mb-1.5">
            {t.defaultTabSection}
          </span>
          <div className="grid grid-cols-5 gap-1 text-[11px] font-semibold">
            {(
              [
                { id: 'presets', label: t.tabPresets },
                { id: 'resize', label: t.tabResize },
                { id: 'compress', label: t.tabCompress },
                { id: 'manipulate', label: t.tabManipulate },
                { id: 'convert', label: t.tabConvert },
              ] as const
            ).map((item) => (
              <button
                key={item.id}
                onClick={() => setDefaultImageTab(item.id as ImageConfigTab)}
                className={`py-1.5 px-1 rounded-xl border text-center transition-all cursor-pointer ${
                  defaultImageTab === item.id
                    ? 'border-mint-500 bg-mint-500/15 text-mint-600 dark:text-mint-400 font-bold shadow-xs'
                    : 'border-slate-200 dark:border-slate-700 bg-white/70 dark:bg-slate-800 text-slate-600 dark:text-slate-400 hover:border-slate-300 dark:hover:border-slate-600'
                }`}
                title={item.label}
              >
                <span className="truncate block">{item.label}</span>
              </button>
            ))}
          </div>
        </div>

        <div className="pt-2.5 border-t border-slate-200/70 dark:border-slate-800/70">
          <span className="font-semibold block text-slate-800 dark:text-slate-200 text-xs mb-1.5">
            {t.defaultPresetSection}
          </span>

          {customProfiles.length === 0 ? (
            <div className="text-xs text-slate-500 dark:text-slate-400 py-1">
              {t.noCustomProfiles}
            </div>
          ) : (
            <>
              <div className="grid grid-cols-2 sm:grid-cols-4 gap-1.5 text-xs font-semibold">
                {customProfiles.map((p) => {
                  const isSelected =
                    (defaultImagePreset || customProfiles[0]?.id) === p.id;
                  return (
                    <button
                      key={p.id}
                      type="button"
                      onClick={() => setDefaultImagePreset(p.id)}
                      className={`py-1.5 px-2 rounded-xl border text-center transition-all cursor-pointer ${
                        isSelected
                          ? 'border-mint-500 bg-mint-500/15 text-mint-600 dark:text-mint-400 font-bold shadow-xs'
                          : 'border-slate-200 dark:border-slate-700 bg-white/70 dark:bg-slate-800 text-slate-600 dark:text-slate-400 hover:border-slate-300 dark:hover:border-slate-600'
                      }`}
                      title={getProfileDisplayName(p, t)}
                    >
                      <span className="truncate block">{getProfileDisplayName(p, t)}</span>
                    </button>
                  );
                })}
              </div>

              {(() => {
                const selectedProfile =
                  customProfiles.find((p) => p.id === defaultImagePreset) ||
                  customProfiles[0];
                if (!selectedProfile) return null;
                const opt = selectedProfile.options;
                const filterType = opt.color_filter || (opt.grayscale ? 'grayscale' : 'none');
                const filterLabel =
                  filterType === 'sepia'
                    ? t.sepiaSummary
                    : filterType === 'invert'
                    ? t.invertSummary
                    : filterType === 'binarize'
                    ? t.binarizeSummary
                    : filterType === 'grayscale'
                    ? t.bwSummary
                    : null;
                const retouche = [
                  (opt.rotation || 0) % 360 !== 0 ? `${(opt.rotation || 0) % 360}°` : null,
                  opt.flip_horizontal || opt.flip_vertical ? t.mirrorSummary : null,
                  filterLabel,
                ].filter(Boolean);
                const summaryText = [
                  ...retouche,
                  formatResizeSummary(opt),
                  opt.compress === false ? t.noCompression : `Q${opt.quality}`,
                  opt.metadata_policy === 'RemoveGps' ? t.noGpsSummary : opt.metadata_policy === 'RemoveAll' ? t.noExifSummary : null,
                  opt.format === 'Original' ? t.keepOriginal : opt.format,
                ].filter(Boolean).join(' • ');

                return (
                  <div className="mt-2 p-2 px-3 rounded-xl bg-white/80 dark:bg-slate-900/60 border border-slate-200/80 dark:border-slate-700/60 flex items-center justify-between gap-3 text-[11px]">
                    <span className="text-slate-600 dark:text-slate-300 font-medium truncate">
                      {summaryText}
                    </span>
                    <span className="px-1.5 py-0.5 rounded bg-mint-500/10 text-mint-600 dark:text-mint-400 font-semibold font-mono text-[10px] shrink-0">
                      {opt.format === 'Original' ? t.keepOriginal : opt.format}
                    </span>
                  </div>
                );
              })()}
            </>
          )}

          {/* Profiles Export/Import */}
          <div className="pt-2.5 mt-2.5 border-t border-slate-200/70 dark:border-slate-800/70 flex items-center justify-between gap-2">
            <div className="flex items-center gap-1.5 text-xs text-slate-600 dark:text-slate-300">
              <FileJson className="w-3.5 h-3.5 text-mint-500 shrink-0" />
              <span className="font-semibold">{t.exportImportTitle}</span>
            </div>
            <div className="flex items-center gap-2">
              <button
                type="button"
                onClick={onExport}
                className="py-1 px-2.5 rounded-lg border border-slate-200 dark:border-slate-700 bg-white/70 dark:bg-slate-800 text-slate-700 dark:text-slate-300 hover:bg-slate-100 dark:hover:bg-slate-700/50 flex items-center gap-1.5 text-xs font-semibold transition-all cursor-pointer shadow-xs"
              >
                <Download className="w-3 h-3 text-mint-500" />
                <span>{t.exportProfiles}</span>
              </button>
              <button
                type="button"
                onClick={onTriggerImport}
                className="py-1 px-2.5 rounded-lg border border-slate-200 dark:border-slate-700 bg-white/70 dark:bg-slate-800 text-slate-700 dark:text-slate-300 hover:bg-slate-100 dark:hover:bg-slate-700/50 flex items-center gap-1.5 text-xs font-semibold transition-all cursor-pointer shadow-xs"
              >
                <Upload className="w-3 h-3 text-blue-500" />
                <span>{t.importProfiles}</span>
              </button>
            </div>
          </div>

          {toastMessage && (
            <div className="mt-2 p-2 rounded-xl bg-mint-500/10 border border-mint-500/30 text-mint-700 dark:text-mint-300 text-[11px] font-medium flex items-center gap-1.5 animate-fadeIn">
              <Check className="w-3.5 h-3.5 text-mint-500 shrink-0" />
              <span>{toastMessage}</span>
            </div>
          )}

          {errorMessage && (
            <div className="mt-2 p-2 rounded-xl bg-red-500/10 border border-red-500/30 text-red-600 dark:text-red-400 text-[11px] font-medium flex items-center gap-1.5 animate-fadeIn">
              <AlertTriangle className="w-3.5 h-3.5 text-red-500 shrink-0" />
              <span>{errorMessage}</span>
            </div>
          )}

          <input
            ref={fileInputRef}
            type="file"
            accept=".json,application/json"
            onChange={onFileInputChange}
            className="hidden"
          />
        </div>

        {/* Default Watermark Text */}
        <div className="pt-2.5 border-t border-slate-200/70 dark:border-slate-800/70 space-y-1.5">
          <label
            htmlFor="settings-default-watermark-text"
            className="font-semibold block text-slate-800 dark:text-slate-200 text-xs"
          >
            {t.watermarkDefaultTextLabel}
          </label>
          <input
            id="settings-default-watermark-text"
            type="text"
            maxLength={120}
            value={defaultWatermarkText}
            onChange={(e) => setDefaultWatermarkText(e.target.value)}
            placeholder="Confidentiel"
            className="w-full px-3 py-1.5 rounded-xl border border-slate-200 dark:border-slate-700 bg-white dark:bg-slate-900 text-slate-800 dark:text-slate-100 text-xs focus:outline-none focus:ring-2 focus:ring-mint-500/40"
          />
          <p className="text-[11px] text-slate-500 dark:text-slate-400">
            {t.watermarkDefaultTextHint}
          </p>
        </div>
      </div>
    </div>
  );
};
