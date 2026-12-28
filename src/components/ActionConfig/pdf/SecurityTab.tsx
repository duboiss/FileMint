import React, { useEffect, useState } from 'react';
import { useFileMintStore, isTauriEnv } from '../../../store/useFileMintStore';
import { invoke } from '@tauri-apps/api/core';
import type { PdfMetadataSummary } from '../../../types';
import {
  Lock,
  Unlock,
  Eye,
  EyeOff,
  ShieldCheck,
  Eraser,
  Loader2,
  KeyRound,
} from 'lucide-react';

export const SecurityTab: React.FC = () => {
  const {
    files,
    activePreviewIndex,
    pdfSecurityTabMode,
    setPdfSecurityTabMode,
    pdfSecurityOptions,
    setPdfSecurityOptions,
    pdfMetadataStripOptions,
    setPdfMetadataStripOptions,
    t,
  } = useFileMintStore();

  const activeFile = files[activePreviewIndex];
  const activeFilePath = activeFile?.path;
  const activeFileType = activeFile?.fileType;
  const [showPassword, setShowPassword] = useState(false);
  const [detectedEncrypted, setDetectedEncrypted] = useState<boolean | null>(null);
  const [metadataSummary, setMetadataSummary] = useState<PdfMetadataSummary | null>(null);
  const [metadataLoading, setMetadataLoading] = useState(false);

  useEffect(() => {
    let cancelled = false;
    setDetectedEncrypted(null);

    if (!activeFilePath || activeFileType !== 'pdf' || !isTauriEnv()) return;

    invoke<boolean>('check_pdf_encrypted', { path: activeFilePath })
      .then((encrypted) => {
        if (cancelled) return;
        setDetectedEncrypted(encrypted);
        setPdfSecurityOptions({
          action: encrypted ? 'unlock' : 'protect',
        });
      })
      .catch(() => {
        if (!cancelled) setDetectedEncrypted(null);
      });

    return () => {
      cancelled = true;
    };
  }, [activeFilePath, activeFileType, setPdfSecurityOptions]);

  useEffect(() => {
    let cancelled = false;
    setMetadataSummary(null);

    if (
      pdfSecurityTabMode !== 'metadata' ||
      !activeFilePath ||
      activeFileType !== 'pdf'
    ) {
      return;
    }

    if (!isTauriEnv()) {
      setMetadataSummary({
        is_encrypted: false,
        info_fields: [
          { key: 'Author', value: 'Demo User' },
          { key: 'Creator', value: 'FileMint Demo' },
        ],
        has_xmp_metadata: true,
        thumbnail_count: 1,
        annotation_count: 0,
      });
      return;
    }

    setMetadataLoading(true);
    invoke<PdfMetadataSummary>('get_pdf_metadata_summary', { path: activeFilePath })
      .then((summary) => {
        if (!cancelled) {
          setMetadataSummary(summary);
          setMetadataLoading(false);
        }
      })
      .catch(() => {
        if (!cancelled) {
          setMetadataSummary(null);
          setMetadataLoading(false);
        }
      });

    return () => {
      cancelled = true;
    };
  }, [pdfSecurityTabMode, activeFilePath, activeFileType]);

  const isPasswordMode = pdfSecurityTabMode === 'password';
  const isProtect = pdfSecurityOptions.action === 'protect';
  const passwordsMismatch =
    isProtect &&
    pdfSecurityOptions.confirmPassword.length > 0 &&
    pdfSecurityOptions.password !== pdfSecurityOptions.confirmPassword;

  const hasAnyMetadata =
    metadataSummary &&
    !metadataSummary.is_encrypted &&
    (metadataSummary.info_fields.length > 0 ||
      metadataSummary.has_xmp_metadata ||
      metadataSummary.thumbnail_count > 0 ||
      metadataSummary.annotation_count > 0);

  return (
    <div className="space-y-4 text-xs">
      {/* Sub-mode switcher: Password (AES-256) | Metadata Cleanup */}
      <div className="grid grid-cols-2 gap-1.5 p-1 bg-slate-200/60 dark:bg-slate-800/70 rounded-xl border border-slate-300/40 dark:border-slate-700/50">
        <button
          type="button"
          onClick={() => setPdfSecurityTabMode('password')}
          className={`py-2 px-2 rounded-lg text-[11px] font-semibold flex items-center justify-center gap-1.5 transition-all cursor-pointer ${
            isPasswordMode
              ? 'bg-white dark:bg-slate-900 text-slate-900 dark:text-white shadow-sm'
              : 'text-slate-600 dark:text-slate-400 hover:text-slate-800 dark:hover:text-slate-200'
          }`}
        >
          <KeyRound className="w-3.5 h-3.5 text-emerald-500" aria-hidden="true" />
          <span>{t.pdfSecurityModePassword}</span>
        </button>
        <button
          type="button"
          onClick={() => setPdfSecurityTabMode('metadata')}
          className={`py-2 px-2 rounded-lg text-[11px] font-semibold flex items-center justify-center gap-1.5 transition-all cursor-pointer ${
            !isPasswordMode
              ? 'bg-white dark:bg-slate-900 text-slate-900 dark:text-white shadow-sm'
              : 'text-slate-600 dark:text-slate-400 hover:text-slate-800 dark:hover:text-slate-200'
          }`}
        >
          <Eraser className="w-3.5 h-3.5 text-indigo-500" aria-hidden="true" />
          <span>{t.pdfSecurityModeMetadata}</span>
        </button>
      </div>

      {isPasswordMode ? (
        <>
          {/* Header */}
          <div className="flex items-start gap-2.5 p-3 rounded-2xl bg-mint-500/5 dark:bg-mint-500/10 border border-mint-500/20">
            {isProtect ? (
              <Lock className="w-4 h-4 text-mint-500 shrink-0 mt-0.5" aria-hidden="true" />
            ) : (
              <Unlock className="w-4 h-4 text-amber-500 shrink-0 mt-0.5" aria-hidden="true" />
            )}
            <div>
              <h3 className="font-bold text-slate-800 dark:text-slate-100">
                {t.pdfSecurityTitle}
              </h3>
              <p className="text-[11px] text-slate-500 dark:text-slate-400 mt-0.5 leading-snug">
                {t.pdfSecuritySubtitle}
              </p>
            </div>
          </div>

          {/* Auto-detected encryption status */}
          {detectedEncrypted !== null && (
            <div
              className={`px-3 py-2 rounded-xl border text-[11px] font-medium flex items-center gap-2 ${
                detectedEncrypted
                  ? 'border-amber-500/30 bg-amber-500/10 text-amber-700 dark:text-amber-300'
                  : 'border-emerald-500/30 bg-emerald-500/10 text-emerald-700 dark:text-emerald-300'
              }`}
            >
              {detectedEncrypted ? (
                <Lock className="w-3.5 h-3.5 shrink-0" aria-hidden="true" />
              ) : (
                <Unlock className="w-3.5 h-3.5 shrink-0" aria-hidden="true" />
              )}
              <span>
                {detectedEncrypted
                  ? t.pdfSecurityDetectedEncrypted
                  : t.pdfSecurityDetectedUnencrypted}
              </span>
            </div>
          )}

          {/* Mode toggle: Protect / Unlock */}
          <div className="grid grid-cols-2 gap-1.5 p-1 bg-slate-200/60 dark:bg-slate-800/70 rounded-xl border border-slate-300/40 dark:border-slate-700/50">
            <button
              type="button"
              onClick={() => setPdfSecurityOptions({ action: 'protect' })}
              className={`py-2 px-2 rounded-lg text-[11px] font-semibold flex items-center justify-center gap-1.5 transition-all cursor-pointer ${
                isProtect
                  ? 'bg-white dark:bg-slate-900 text-slate-900 dark:text-white shadow-sm'
                  : 'text-slate-600 dark:text-slate-400 hover:text-slate-800 dark:hover:text-slate-200'
              }`}
            >
              <Lock className="w-3.5 h-3.5 text-mint-500" aria-hidden="true" />
              <span>{t.pdfSecurityProtectAction}</span>
            </button>
            <button
              type="button"
              onClick={() => setPdfSecurityOptions({ action: 'unlock' })}
              className={`py-2 px-2 rounded-lg text-[11px] font-semibold flex items-center justify-center gap-1.5 transition-all cursor-pointer ${
                !isProtect
                  ? 'bg-white dark:bg-slate-900 text-slate-900 dark:text-white shadow-sm'
                  : 'text-slate-600 dark:text-slate-400 hover:text-slate-800 dark:hover:text-slate-200'
              }`}
            >
              <Unlock className="w-3.5 h-3.5 text-amber-500" aria-hidden="true" />
              <span>{t.pdfSecurityUnlockAction}</span>
            </button>
          </div>

          {/* Password fields */}
          <div className="p-3.5 rounded-2xl bg-white/70 dark:bg-slate-800/40 border border-slate-200 dark:border-slate-800 space-y-3">
            <div className="space-y-1.5">
              <label
                htmlFor="pdf-security-password"
                className="text-[10px] uppercase font-bold tracking-wider text-slate-500 dark:text-slate-400 block"
              >
                {t.pdfSecurityPasswordLabel}
              </label>
              <div className="relative">
                <input
                  id="pdf-security-password"
                  type={showPassword ? 'text' : 'password'}
                  value={pdfSecurityOptions.password}
                  onChange={(e) => setPdfSecurityOptions({ password: e.target.value })}
                  placeholder={t.pdfSecurityPasswordPlaceholder}
                  autoComplete="off"
                  className="w-full pl-3 pr-9 py-2 rounded-xl border border-slate-200 dark:border-slate-700 bg-white dark:bg-slate-900 text-slate-800 dark:text-slate-100 text-xs focus:outline-none focus:ring-2 focus:ring-mint-500/40"
                />
                <button
                  type="button"
                  onClick={() => setShowPassword((s) => !s)}
                  aria-label={showPassword ? t.pdfSecurityHidePassword : t.pdfSecurityShowPassword}
                  className="absolute right-2 top-1/2 -translate-y-1/2 p-1 rounded-lg text-slate-500 dark:text-slate-400 hover:text-slate-700 dark:hover:text-slate-200 cursor-pointer"
                >
                  {showPassword ? (
                    <EyeOff className="w-3.5 h-3.5" aria-hidden="true" />
                  ) : (
                    <Eye className="w-3.5 h-3.5" aria-hidden="true" />
                  )}
                </button>
              </div>
            </div>

            {isProtect && (
              <div className="space-y-1.5">
                <label
                  htmlFor="pdf-security-confirm"
                  className="text-[10px] uppercase font-bold tracking-wider text-slate-500 dark:text-slate-400 block"
                >
                  {t.pdfSecurityConfirmLabel}
                </label>
                <input
                  id="pdf-security-confirm"
                  type={showPassword ? 'text' : 'password'}
                  value={pdfSecurityOptions.confirmPassword}
                  onChange={(e) => setPdfSecurityOptions({ confirmPassword: e.target.value })}
                  placeholder={t.pdfSecurityConfirmPlaceholder}
                  autoComplete="off"
                  className={`w-full px-3 py-2 rounded-xl border bg-white dark:bg-slate-900 text-slate-800 dark:text-slate-100 text-xs focus:outline-none focus:ring-2 ${
                    passwordsMismatch
                      ? 'border-red-500 focus:ring-red-500/30'
                      : 'border-slate-200 dark:border-slate-700 focus:ring-mint-500/40'
                  }`}
                />
                {passwordsMismatch && (
                  <p className="text-[11px] text-red-500 font-medium">
                    {t.pdfSecurityMismatchError}
                  </p>
                )}
              </div>
            )}
          </div>

          {/* Permissions (protect mode only) */}
          {isProtect && (
            <div className="p-3.5 rounded-2xl bg-white/70 dark:bg-slate-800/40 border border-slate-200 dark:border-slate-800 space-y-2.5">
              <span className="text-[10px] uppercase font-bold tracking-wider text-slate-500 dark:text-slate-400 block">
                {t.pdfSecurityPermissionsLabel}
              </span>
              <label className="flex items-center gap-2.5 cursor-pointer">
                <input
                  type="checkbox"
                  checked={pdfSecurityOptions.allow_print}
                  onChange={(e) => setPdfSecurityOptions({ allow_print: e.target.checked })}
                  className="rounded accent-mint-500"
                />
                <span className="text-slate-700 dark:text-slate-200 font-medium">
                  {t.pdfSecurityAllowPrint}
                </span>
              </label>
              <label className="flex items-center gap-2.5 cursor-pointer">
                <input
                  type="checkbox"
                  checked={pdfSecurityOptions.allow_copy}
                  onChange={(e) => setPdfSecurityOptions({ allow_copy: e.target.checked })}
                  className="rounded accent-mint-500"
                />
                <span className="text-slate-700 dark:text-slate-200 font-medium">
                  {t.pdfSecurityAllowCopy}
                </span>
              </label>
              <label className="flex items-center gap-2.5 cursor-pointer">
                <input
                  type="checkbox"
                  checked={pdfSecurityOptions.allow_modify}
                  onChange={(e) => setPdfSecurityOptions({ allow_modify: e.target.checked })}
                  className="rounded accent-mint-500"
                />
                <span className="text-slate-700 dark:text-slate-200 font-medium">
                  {t.pdfSecurityAllowModify}
                </span>
              </label>
            </div>
          )}

          {/* Safety note */}
          <div className="p-3 rounded-xl bg-slate-100 dark:bg-slate-800/60 text-[11px] text-slate-600 dark:text-slate-300 flex items-start gap-2 leading-snug">
            <ShieldCheck className="w-4 h-4 text-mint-500 shrink-0 mt-0.5" aria-hidden="true" />
            <span>{t.pdfSecuritySafetyNote}</span>
          </div>
        </>
      ) : (
        <>
          {/* Metadata cleanup header */}
          <div className="flex items-start gap-2.5 p-3 rounded-2xl bg-indigo-500/5 dark:bg-indigo-500/10 border border-indigo-500/20">
            <Eraser className="w-4 h-4 text-indigo-500 shrink-0 mt-0.5" aria-hidden="true" />
            <div>
              <h3 className="font-bold text-slate-800 dark:text-slate-100">
                {t.pdfMetadataTitle}
              </h3>
              <p className="text-[11px] text-slate-500 dark:text-slate-400 mt-0.5 leading-snug">
                {t.pdfMetadataSubtitle}
              </p>
            </div>
          </div>

          {/* Detected metadata summary */}
          <div className="p-3.5 rounded-2xl bg-white/70 dark:bg-slate-800/40 border border-slate-200 dark:border-slate-800 space-y-2">
            {metadataLoading ? (
              <div className="flex items-center gap-2 text-[11px] text-slate-500 dark:text-slate-400">
                <Loader2 className="w-3.5 h-3.5 animate-spin text-mint-500" aria-hidden="true" />
                <span>{t.pdfMetadataScanning}</span>
              </div>
            ) : metadataSummary?.is_encrypted ? (
              <p className="text-[11px] text-amber-600 dark:text-amber-400 font-medium">
                {t.pdfMetadataEncryptedHint}
              </p>
            ) : hasAnyMetadata ? (
              <div className="space-y-1.5 text-[11px]">
                {metadataSummary.info_fields.map((field) => (
                  <div
                    key={field.key}
                    className="flex items-center justify-between gap-2 py-0.5 border-b border-slate-100 dark:border-slate-800 last:border-b-0"
                  >
                    <span className="font-mono font-bold text-slate-500 dark:text-slate-400 shrink-0">
                      {field.key}
                    </span>
                    <span className="text-slate-700 dark:text-slate-200 truncate text-right">
                      {field.value}
                    </span>
                  </div>
                ))}
                <div className="flex flex-wrap gap-1.5 pt-1">
                  {metadataSummary.has_xmp_metadata && (
                    <span className="px-2 py-0.5 rounded-md bg-indigo-500/10 text-indigo-700 dark:text-indigo-300 font-semibold text-[10px]">
                      {t.pdfMetadataXmpDetected}
                    </span>
                  )}
                  {metadataSummary.thumbnail_count > 0 && (
                    <span className="px-2 py-0.5 rounded-md bg-amber-500/10 text-amber-700 dark:text-amber-300 font-semibold text-[10px]">
                      {metadataSummary.thumbnail_count} {t.pdfMetadataThumbsCount}
                    </span>
                  )}
                  {metadataSummary.annotation_count > 0 && (
                    <span className="px-2 py-0.5 rounded-md bg-rose-500/10 text-rose-700 dark:text-rose-300 font-semibold text-[10px]">
                      {metadataSummary.annotation_count} {t.pdfMetadataAnnotsCount}
                    </span>
                  )}
                </div>
              </div>
            ) : (
              <p className="text-[11px] text-emerald-600 dark:text-emerald-400 font-medium">
                {t.pdfMetadataNoneFound}
              </p>
            )}
          </div>

          {/* Strip options */}
          <div className="p-3.5 rounded-2xl bg-white/70 dark:bg-slate-800/40 border border-slate-200 dark:border-slate-800 space-y-2.5">
            <label className="flex items-center gap-2.5 cursor-pointer">
              <input
                type="checkbox"
                checked={pdfMetadataStripOptions.strip_info}
                onChange={(e) => setPdfMetadataStripOptions({ strip_info: e.target.checked })}
                className="rounded accent-mint-500"
              />
              <span className="text-slate-700 dark:text-slate-200 font-medium">
                {t.pdfMetadataStripInfo}
              </span>
            </label>
            <label className="flex items-center gap-2.5 cursor-pointer">
              <input
                type="checkbox"
                checked={pdfMetadataStripOptions.strip_xmp}
                onChange={(e) => setPdfMetadataStripOptions({ strip_xmp: e.target.checked })}
                className="rounded accent-mint-500"
              />
              <span className="text-slate-700 dark:text-slate-200 font-medium">
                {t.pdfMetadataStripXmp}
              </span>
            </label>
            <label className="flex items-center gap-2.5 cursor-pointer">
              <input
                type="checkbox"
                checked={pdfMetadataStripOptions.strip_thumbnails}
                onChange={(e) =>
                  setPdfMetadataStripOptions({ strip_thumbnails: e.target.checked })
                }
                className="rounded accent-mint-500"
              />
              <span className="text-slate-700 dark:text-slate-200 font-medium">
                {t.pdfMetadataStripThumbnails}
              </span>
            </label>
            <label className="flex items-center gap-2.5 cursor-pointer">
              <input
                type="checkbox"
                checked={pdfMetadataStripOptions.strip_annotations}
                onChange={(e) =>
                  setPdfMetadataStripOptions({ strip_annotations: e.target.checked })
                }
                className="rounded accent-mint-500"
              />
              <span className="text-slate-700 dark:text-slate-200 font-medium">
                {t.pdfMetadataStripAnnotations}
              </span>
            </label>
          </div>

          {/* Safety note */}
          <div className="p-3 rounded-xl bg-slate-100 dark:bg-slate-800/60 text-[11px] text-slate-600 dark:text-slate-300 flex items-start gap-2 leading-snug">
            <ShieldCheck className="w-4 h-4 text-mint-500 shrink-0 mt-0.5" aria-hidden="true" />
            <span>{t.pdfMetadataSafetyNote}</span>
          </div>
        </>
      )}
    </div>
  );
};
