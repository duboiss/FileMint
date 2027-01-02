import { useEffect, useState } from 'react';
import { useFileMintStore, isTauriEnv } from '../../../store/useFileMintStore';
import { invoke } from '@tauri-apps/api/core';
import { Lock, Unlock, Eye, EyeOff } from '../../icons';
import { CheckOption, SafetyNote, Segments, ToolIntro } from '../Controls';
import { PdfOutputNameField } from './PdfOutputNameField';


export function SecurityTab() {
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
  const [checkingEncrypted, setCheckingEncrypted] = useState(false);

  useEffect(() => {
    let cancelled = false;
    setDetectedEncrypted(null);
    setCheckingEncrypted(false);

    if (!activeFilePath || activeFileType !== 'pdf' || !isTauriEnv()) return;

    setCheckingEncrypted(true);
    invoke<boolean>('check_pdf_encrypted', { path: activeFilePath })
      .then((encrypted) => {
        if (cancelled) return;
        setDetectedEncrypted(encrypted);
        setCheckingEncrypted(false);
        setPdfSecurityOptions({
          action: encrypted ? 'unlock' : 'protect',
        });
      })
      .catch(() => {
        if (!cancelled) {
          setDetectedEncrypted(null);
          setCheckingEncrypted(false);
        }
      });

    return () => {
      cancelled = true;
    };
  }, [activeFilePath, activeFileType, setPdfSecurityOptions]);

  const effectiveAction =
    detectedEncrypted === null
      ? pdfSecurityOptions.action
      : detectedEncrypted
        ? 'unlock'
        : 'protect';
  const isProtect = effectiveAction === 'protect';
  const passwordsMismatch =
    isProtect &&
    pdfSecurityOptions.confirmPassword.length > 0 &&
    pdfSecurityOptions.password !== pdfSecurityOptions.confirmPassword;

  return (
    <div className="space-y-3.5">
      <ToolIntro title={t.pdfSecurityTitle} description={t.pdfSecuritySubtitle} />
      {detectedEncrypted !== null ? (
        <p className="fm-note flex items-center gap-2 rounded-lg bg-(--fm-field) px-2.5 py-2">
          {detectedEncrypted ? <Lock size={15} className="shrink-0" aria-hidden="true" /> : <Unlock size={15} className="shrink-0" aria-hidden="true" />}
          <span>{detectedEncrypted ? t.pdfSecurityDetectedEncrypted : t.pdfSecurityDetectedUnencrypted}</span>
        </p>
      ) : !checkingEncrypted && (
        <Segments
          label={t.pdfSecurityTitle}
          value={pdfSecurityOptions.action}
          onChange={(action) => setPdfSecurityOptions({ action })}
          options={[
            { value: 'protect', label: t.pdfSecurityProtectAction },
            { value: 'unlock', label: t.pdfSecurityUnlockAction },
          ]}
        />
      )}

      <div className="space-y-1.5">
        <label htmlFor="pdf-security-password" className="fm-label">{t.pdfSecurityPasswordLabel}</label>
        <div className="relative">
          <input
            id="pdf-security-password"
            type={showPassword ? 'text' : 'password'}
            value={pdfSecurityOptions.password}
            onChange={(event) => setPdfSecurityOptions({ password: event.target.value })}
            placeholder={t.pdfSecurityPasswordPlaceholder}
            autoComplete="off"
            className="fm-input pr-10!"
          />
          <button
            type="button"
            onClick={() => setShowPassword((shown) => !shown)}
            aria-label={showPassword ? t.pdfSecurityHidePassword : t.pdfSecurityShowPassword}
            aria-pressed={showPassword}
            className="fm-icon-button absolute top-1/2 right-1 -translate-y-1/2"
          >
            {showPassword ? <EyeOff size={15} aria-hidden="true" /> : <Eye size={15} aria-hidden="true" />}
          </button>
        </div>
      </div>
      {isProtect && (
        <>
          <div className="space-y-1.5">
            <label htmlFor="pdf-security-confirm" className="fm-label">{t.pdfSecurityConfirmLabel}</label>
            <input
              id="pdf-security-confirm"
              type={showPassword ? 'text' : 'password'}
              value={pdfSecurityOptions.confirmPassword}
              onChange={(event) => setPdfSecurityOptions({ confirmPassword: event.target.value })}
              placeholder={t.pdfSecurityConfirmPlaceholder}
              autoComplete="off"
              className="fm-input"
              aria-invalid={passwordsMismatch}
              aria-describedby={passwordsMismatch ? 'pdf-password-mismatch' : undefined}
            />
            {passwordsMismatch && (
              <p id="pdf-password-mismatch" role="status" className="text-[12px] text-red-700 dark:text-red-400">
                {t.pdfSecurityMismatchError}
              </p>
            )}
          </div>

          <fieldset className="fm-section space-y-2.5">
            <legend className="fm-label">{t.pdfSecurityPermissionsLabel}</legend>
            <CheckOption
              label={t.pdfSecurityAllowPrint}
              checked={pdfSecurityOptions.allow_print}
              onChange={(allow_print) => setPdfSecurityOptions({ allow_print })}
            />
            <CheckOption
              label={t.pdfSecurityAllowCopy}
              checked={pdfSecurityOptions.allow_copy}
              onChange={(allow_copy) => setPdfSecurityOptions({ allow_copy })}
            />
            <CheckOption
              label={t.pdfSecurityAllowModify}
              checked={pdfSecurityOptions.allow_modify}
              onChange={(allow_modify) => setPdfSecurityOptions({ allow_modify })}
            />
          </fieldset>
        </>
      )}
      <PdfOutputNameField
        mode="security"
        defaultValue={isProtect ? '{nom}_protege.pdf' : '{nom}_deverrouille.pdf'}
      />
      <SafetyNote>{t.pdfSecuritySafetyNote}</SafetyNote>
    </div>
  );
}
