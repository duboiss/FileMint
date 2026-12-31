import React, { useState, useEffect, useRef } from 'react';
import {
  useFileMintStore,
  APP_VERSION,
  formatResizeSummary,
  createProfilesExportJson,
  validateAndSanitizeProfiles,
  isTauriEnv,
  getProfileDisplayName,
} from '../store/useFileMintStore';
import { X, Shield, Upload, AlertTriangle } from 'lucide-react';
import { save as saveDialog } from '@tauri-apps/plugin-dialog';
import { writeTextFile } from '@tauri-apps/plugin-fs';
import { CustomProfile } from '../types';
import { GeneralSection } from './settings/GeneralSection';
import { ProfilesSection } from './settings/ProfilesSection';
import { DestinationSection } from './settings/DestinationSection';
import { WatchFoldersSection } from './settings/WatchFoldersSection';
import { FfmpegSection } from './settings/FfmpegSection';
import { PrivacySection } from './settings/PrivacySection';
import { useFocusTrap } from '../hooks/useFocusTrap';

export const SettingsModal: React.FC = () => {
  const { settingsOpen, setSettingsOpen, customProfiles, importCustomProfiles, t } =
    useFileMintStore();

  const isDev = Boolean(import.meta.env.DEV);
  const [pendingImportProfiles, setPendingImportProfiles] = useState<CustomProfile[] | null>(null);
  const [toastMessage, setToastMessage] = useState<string | null>(null);
  const [errorMessage, setErrorMessage] = useState<string | null>(null);
  const fileInputRef = useRef<HTMLInputElement | null>(null);
  const dialogRef = useRef<HTMLDivElement>(null);
  useFocusTrap(dialogRef, settingsOpen);

  const handleExport = async () => {
    const jsonString = createProfilesExportJson(customProfiles);
    const fileName = `filemint-profiles-${new Date().toISOString().slice(0, 10)}.json`;

    let savedViaTauri = false;
    try {
      const filePath = await saveDialog({
        defaultPath: fileName,
        filters: [{ name: 'JSON (*.json)', extensions: ['json'] }],
      });
      if (filePath) {
        await writeTextFile(filePath, jsonString);
        savedViaTauri = true;
      } else {
        return;
      }
    } catch {
      // Fallback for non-Tauri or scope restrictions
    }

    if (!savedViaTauri && !isTauriEnv()) {
      const blob = new Blob([jsonString], { type: 'application/json' });
      const url = URL.createObjectURL(blob);
      const link = document.createElement('a');
      link.href = url;
      link.download = fileName;
      document.body.appendChild(link);
      link.click();
      document.body.removeChild(link);
      URL.revokeObjectURL(url);
    }

    setToastMessage(t.exportSuccess);
    setTimeout(() => setToastMessage(null), 3000);
  };

  const handleTriggerImport = () => {
    setErrorMessage(null);
    setToastMessage(null);
    fileInputRef.current?.click();
  };

  const handleFileInputChange = async (e: React.ChangeEvent<HTMLInputElement>) => {
    const file = e.target.files?.[0];
    if (!file) return;
    try {
      const text = await file.text();
      const parsed = JSON.parse(text);
      const valid = validateAndSanitizeProfiles(parsed);
      if (!valid || valid.length === 0) {
        setErrorMessage(t.importErrorNoValidProfiles);
        setTimeout(() => setErrorMessage(null), 4000);
        return;
      }
      setPendingImportProfiles(valid);
    } catch {
      setErrorMessage(t.importErrorInvalidJson);
      setTimeout(() => setErrorMessage(null), 4000);
    } finally {
      e.target.value = '';
    }
  };

  const handleConfirmImport = () => {
    if (!pendingImportProfiles) return;
    const success = importCustomProfiles(pendingImportProfiles);
    setPendingImportProfiles(null);
    if (success) {
      setToastMessage(t.importSuccess);
      setTimeout(() => setToastMessage(null), 3000);
    }
  };

  useEffect(() => {
    if (!settingsOpen) return;
    const handleKeyDown = (e: KeyboardEvent) => {
      if (e.key === 'Escape') {
        setSettingsOpen(false);
      }
    };
    window.addEventListener('keydown', handleKeyDown);
    return () => window.removeEventListener('keydown', handleKeyDown);
  }, [settingsOpen, setSettingsOpen]);

  if (!settingsOpen) return null;

  return (
    <div
      onClick={() => setSettingsOpen(false)}
      className="fixed inset-0 bg-slate-950/60 backdrop-blur-sm z-50 flex items-center justify-center p-4 select-none cursor-pointer"
    >
      <div
        ref={dialogRef}
        tabIndex={-1}
        role="dialog"
        aria-modal="true"
        aria-labelledby="settings-modal-title"
        onClick={(e) => e.stopPropagation()}
        className="relative max-w-xl w-full bg-white dark:bg-slate-900 border border-slate-200 dark:border-slate-800 rounded-3xl shadow-2xl overflow-hidden flex flex-col max-h-[85vh] cursor-default"
      >
        {pendingImportProfiles && (
          <div className="absolute inset-0 bg-white/95 dark:bg-slate-900/95 backdrop-blur-md z-50 rounded-3xl p-6 flex flex-col justify-between">
            <div className="space-y-4">
              <div className="flex items-center gap-2.5 text-amber-500">
                <AlertTriangle className="w-5 h-5 shrink-0" />
                <h4 className="font-extrabold text-sm text-slate-900 dark:text-white">
                  {t.importConfirmTitle}
                </h4>
              </div>

              <div className="p-3.5 rounded-2xl bg-amber-500/10 border border-amber-500/30 text-amber-800 dark:text-amber-200 text-xs space-y-1.5">
                <p className="font-bold flex items-center gap-1.5">
                  <AlertTriangle className="w-3.5 h-3.5 shrink-0 text-amber-600 dark:text-amber-400" />
                  <span>{t.importOverwriteWarning}</span>
                </p>
                <p className="text-[11px] text-amber-700 dark:text-amber-300 leading-relaxed">
                  {t.importConfirmMessage.replace('{count}', String(pendingImportProfiles.length))}
                </p>
              </div>

              <div className="space-y-1.5">
                <span className="text-[11px] font-bold uppercase tracking-wider text-slate-500 dark:text-slate-400 block">
                  {t.detectedProfilesInFile} ({pendingImportProfiles.length})
                </span>
                <div className="max-h-44 overflow-y-auto space-y-1.5 pr-1">
                  {pendingImportProfiles.map((p, idx) => {
                    const filterType = p.options.color_filter || (p.options.grayscale ? 'grayscale' : 'none');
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
                      (p.options.rotation || 0) % 360 !== 0 ? `${(p.options.rotation || 0) % 360}°` : null,
                      p.options.flip_horizontal || p.options.flip_vertical ? t.mirrorSummary : null,
                      filterLabel,
                    ].filter(Boolean);
                    const desc = [
                      ...retouche,
                      formatResizeSummary(p.options),
                      p.options.compress === false ? t.noCompression : `Q${p.options.quality}`,
                      p.options.metadata_policy === 'RemoveGps' ? t.noGpsSummary : p.options.metadata_policy === 'RemoveAll' ? t.noExifSummary : null,
                      p.options.format === 'Original' ? t.keepOriginal : p.options.format,
                    ].filter(Boolean).join(' • ');

                    return (
                      <div
                        key={p.id || idx}
                        className="p-2.5 rounded-xl border border-slate-200 dark:border-slate-800 bg-slate-50 dark:bg-slate-800/60 flex items-center justify-between text-xs"
                      >
                        <span className="font-semibold text-slate-800 dark:text-slate-200 truncate">
                          {getProfileDisplayName(p, t)}
                        </span>
                        <span className="text-[10px] font-mono px-2 py-0.5 rounded bg-mint-500/10 text-mint-600 dark:text-mint-400 font-semibold shrink-0">
                          {desc}
                        </span>
                      </div>
                    );
                  })}
                </div>
              </div>
            </div>

            <div className="pt-4 border-t border-slate-200 dark:border-slate-800 flex items-center justify-end gap-2.5">
              <button
                type="button"
                onClick={() => setPendingImportProfiles(null)}
                className="px-4 py-2 rounded-xl border border-slate-300 dark:border-slate-700 text-slate-700 dark:text-slate-300 hover:bg-slate-100 dark:hover:bg-slate-800 font-bold text-xs cursor-pointer transition-colors"
              >
                {t.cancel}
              </button>
              <button
                type="button"
                onClick={handleConfirmImport}
                className="px-4 py-2 rounded-xl bg-red-600 hover:bg-red-700 text-white font-bold text-xs cursor-pointer transition-colors shadow-sm flex items-center gap-1.5"
              >
                <Upload className="w-3.5 h-3.5" />
                <span>{t.importConfirmButton}</span>
              </button>
            </div>
          </div>
        )}

        <div className="p-5 px-6 border-b border-slate-200 dark:border-slate-800 flex items-center justify-between">
          <div className="flex items-center gap-2.5">
            <Shield className="w-5 h-5 text-mint-500" />
            <h3 id="settings-modal-title" className="font-extrabold text-base text-slate-800 dark:text-slate-100">
              {t.settingsTitle}
            </h3>
          </div>
          <button
            type="button"
            onClick={() => setSettingsOpen(false)}
            aria-label={t.close}
            className="p-1 rounded-lg text-slate-500 dark:text-slate-400 hover:text-slate-600 dark:hover:text-slate-200 hover:bg-slate-100 dark:hover:bg-slate-800 cursor-pointer focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-mint-500"
          >
            <X className="w-4 h-4" />
          </button>
        </div>

        <div className="p-5 space-y-4 overflow-y-auto text-xs">
          <GeneralSection />
          <ProfilesSection
            onExport={handleExport}
            onTriggerImport={handleTriggerImport}
            fileInputRef={fileInputRef}
            onFileInputChange={handleFileInputChange}
            toastMessage={toastMessage}
            errorMessage={errorMessage}
          />
          <DestinationSection />
          <WatchFoldersSection onError={setErrorMessage} />
          <FfmpegSection />
          <PrivacySection />
        </div>

        <div className="relative p-4 px-6 border-t border-slate-200 dark:border-slate-800 bg-slate-50 dark:bg-slate-900/80 flex items-center justify-end">
          <div className="absolute left-1/2 -translate-x-1/2 text-xs font-medium text-slate-400 dark:text-slate-500 select-none">
            FileMint v{APP_VERSION}{isDev ? ' Local' : ''}
          </div>
          <button
            type="button"
            onClick={() => setSettingsOpen(false)}
            className="px-5 py-2 rounded-xl bg-slate-800 dark:bg-slate-100 hover:bg-slate-900 dark:hover:bg-white text-white dark:text-slate-950 font-bold text-xs transition-colors cursor-pointer"
          >
            {t.close}
          </button>
        </div>
      </div>
    </div>
  );
};
