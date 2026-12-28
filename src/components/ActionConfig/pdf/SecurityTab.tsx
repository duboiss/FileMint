import React, { useEffect, useState } from 'react';
import { useFileMintStore, isTauriEnv } from '../../../store/useFileMintStore';
import { invoke } from '@tauri-apps/api/core';
import { Lock, Unlock, Eye, EyeOff, ShieldCheck } from 'lucide-react';

export const SecurityTab: React.FC = () => {
  const {
    files,
    activePreviewIndex,
    pdfSecurityOptions,
    setPdfSecurityOptions,
    t,
  } = useFileMintStore();

  const activeFile = files[activePreviewIndex];
  const activeFilePath = activeFile?.path;
  const activeFileType = activeFile?.fileType;
  const [showPassword, setShowPassword] = useState(false);
  const [detectedEncrypted, setDetectedEncrypted] = useState<boolean | null>(null);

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

  const isProtect = pdfSecurityOptions.action === 'protect';
  const passwordsMismatch =
    isProtect &&
    pdfSecurityOptions.confirmPassword.length > 0 &&
    pdfSecurityOptions.password !== pdfSecurityOptions.confirmPassword;

  return (
    <div className="space-y-4 text-xs">
      {/* Header */}
      <div className="flex items-start gap-2.5 p-3 rounded-2xl bg-mint-500/5 dark:bg-mint-500/10 border border-mint-500/20">
        {isProtect ? (
          <Lock className="w-4 h-4 text-mint-500 shrink-0 mt-0.5" aria-hidden="true" />
        ) : (
          <Unlock className="w-4 h-4 text-amber-500 shrink-0 mt-0.5" aria-hidden="true" />
        )}
        <div>
          <h3 className="font-bold text-slate-800 dark:text-slate-100">{t.pdfSecurityTitle}</h3>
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
    </div>
  );
};
