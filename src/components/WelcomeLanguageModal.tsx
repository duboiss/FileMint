import React, { useRef, useState } from 'react';
import { useFileMintStore } from '../store/useFileMintStore';
import { getSystemLanguage, Language, translations } from '../i18n/translations';
import { ThemeMode, ContextMenuMode } from '../types';
import { getPlatformOS } from '../utils/platform';
import { useFocusTrap } from '../hooks/useFocusTrap';
import {
  Languages,
  ShieldCheck,
  Zap,
  Monitor,
  Sun,
  Moon,
  Sparkles,
  Copy,
  Check,
} from 'lucide-react';

export const WelcomeLanguageModal: React.FC = () => {
  const {
    showWelcomeModal,
    setWelcomeModalOpen,
    language,
    setLanguage,
    theme,
    setTheme,
    contextMenuMode,
    setContextMenuMode,
  } = useFileMintStore();
  const systemLang = getSystemLanguage();
  const platform = getPlatformOS();
  const [selectedLang, setSelectedLang] = useState<Language>(language);
  const [selectedTheme, setSelectedTheme] = useState<ThemeMode>(theme || 'system');
  const [selectedContextMenu, setSelectedContextMenu] = useState<ContextMenuMode>(
    contextMenuMode === 'disabled' ? 'disabled' : contextMenuMode || 'modern'
  );
  const [copiedGatekeeper, setCopiedGatekeeper] = useState(false);
  const dialogRef = useRef<HTMLDivElement>(null);
  useFocusTrap(dialogRef, showWelcomeModal);

  if (!showWelcomeModal) return null;

  const wt = translations[selectedLang];

  const handleCopyGatekeeperCommand = async () => {
    try {
      await navigator.clipboard.writeText('xattr -cr /Applications/FileMint.app');
      setCopiedGatekeeper(true);
      setTimeout(() => setCopiedGatekeeper(false), 2500);
    } catch {}
  };

  const handleThemeSelect = (mode: ThemeMode) => {
    setSelectedTheme(mode);
    setTheme(mode);
  };

  const handleConfirm = () => {
    setTheme(selectedTheme);
    setLanguage(selectedLang);
    // Dismiss modal immediately for a frictionless startup experience
    setWelcomeModalOpen(false);

    // Only register Windows context menu when running on Windows
    if (platform === 'windows') {
      setContextMenuMode(selectedContextMenu).catch((err) => {
        console.warn('Background context menu setup error:', err);
      });
    }
  };

  const langOptions: Array<{ code: Language; label: string }> = [
    { code: 'fr', label: wt.french },
    { code: 'en', label: wt.english },
    { code: 'es', label: wt.spanish },
    { code: 'de', label: wt.german },
  ];

  return (
    <div className="fixed inset-0 z-50 flex items-center justify-center bg-slate-950/80 backdrop-blur-md animate-fadeIn select-none p-4">
      <div
        ref={dialogRef}
        tabIndex={-1}
        role="dialog"
        aria-modal="true"
        aria-labelledby="welcome-modal-title"
        className="w-full max-w-lg max-h-[92vh] overflow-y-auto rounded-3xl bg-white dark:bg-slate-900 border border-slate-200 dark:border-slate-800 shadow-2xl p-6 sm:p-7 text-slate-800 dark:text-slate-100 flex flex-col items-center text-center"
      >
        <div className="h-12 w-12 rounded-2xl bg-gradient-to-tr from-mint-500/20 to-emerald-500/20 text-mint-500 flex items-center justify-center mb-3 shadow-inner">
          <Languages className="w-6 h-6" />
        </div>

        <h2 id="welcome-modal-title" className="text-xl font-extrabold tracking-tight mb-1">
          {wt.welcomeTitle}
        </h2>
        <p className="text-xs text-slate-500 dark:text-slate-400 mb-4 leading-relaxed">
          {wt.tagline}. {wt.welcomeSubtitle}
        </p>

        {/* 1. Language */}
        <div className="w-full text-left space-y-1.5 mb-4">
          <label htmlFor="welcome-language-select" className="text-xs font-semibold text-slate-700 dark:text-slate-300 block">
            {wt.chooseLanguage}
          </label>
          <div className="relative">
            <select
              id="welcome-language-select"
              value={selectedLang}
              onChange={(e) => setSelectedLang(e.target.value as Language)}
              className="w-full py-2 px-3 pr-10 rounded-xl border border-slate-300 dark:border-slate-700 bg-slate-50 dark:bg-slate-800/80 text-sm font-medium focus:outline-none focus:border-mint-500 transition-colors cursor-pointer appearance-none text-slate-800 dark:text-slate-100"
            >
              {langOptions.map((opt) => (
                <option key={opt.code} value={opt.code}>
                  {opt.label}
                  {systemLang === opt.code ? ` • (${translations[opt.code].systemLanguage})` : ''}
                </option>
              ))}
            </select>
            <div className="pointer-events-none absolute inset-y-0 right-0 flex items-center px-3 text-slate-500 dark:text-slate-400">
              <svg className="w-4 h-4 fill-current" viewBox="0 0 20 20">
                <path d="M5.293 7.293a1 1 0 011.414 0L10 10.586l3.293-3.293a1 1 0 111.414 1.414l-4 4a1 1 0 01-1.414 0l-4-4a1 1 0 010-1.414z" />
              </svg>
            </div>
          </div>
        </div>

        {/* 2. Theme */}
        <div className="w-full text-left space-y-1.5 mb-4">
          <label className="text-xs font-semibold text-slate-700 dark:text-slate-300 block">
            {wt.chooseTheme}
          </label>
          <div className="grid grid-cols-3 gap-2 text-xs font-semibold">
            <button
              type="button"
              onClick={() => handleThemeSelect('system')}
              className={`p-2 rounded-xl border transition-all flex flex-col items-center gap-1 cursor-pointer ${
                selectedTheme === 'system'
                  ? 'border-mint-500 bg-mint-500/10 text-mint-600 dark:text-mint-400 shadow-sm'
                  : 'border-slate-200 dark:border-slate-700 bg-slate-50 dark:bg-slate-800/60 text-slate-600 dark:text-slate-400 hover:border-slate-300 dark:hover:border-slate-600'
              }`}
            >
              <Monitor className="w-4 h-4" />
              <div className="flex flex-col items-center leading-tight">
                <span>{wt.themeSystem}</span>
                <span className="text-[9px] font-normal text-slate-400 dark:text-slate-500">
                  {platform === 'macos' ? wt.osBadgeMac : platform === 'linux' ? wt.osBadgeLinux : wt.osBadgeWindows}
                </span>
              </div>
            </button>

            <button
              type="button"
              onClick={() => handleThemeSelect('light')}
              className={`p-2 rounded-xl border transition-all flex flex-col items-center gap-1 cursor-pointer ${
                selectedTheme === 'light'
                  ? 'border-mint-500 bg-mint-500/10 text-mint-600 dark:text-mint-400 shadow-sm'
                  : 'border-slate-200 dark:border-slate-700 bg-slate-50 dark:bg-slate-800/60 text-slate-600 dark:text-slate-400 hover:border-slate-300 dark:hover:border-slate-600'
              }`}
            >
              <Sun className="w-4 h-4" />
              <div className="flex flex-col items-center leading-tight">
                <span>{wt.themeLight}</span>
              </div>
            </button>

            <button
              type="button"
              onClick={() => handleThemeSelect('dark')}
              className={`p-2 rounded-xl border transition-all flex flex-col items-center gap-1 cursor-pointer ${
                selectedTheme === 'dark'
                  ? 'border-mint-500 bg-mint-500/10 text-mint-600 dark:text-mint-400 shadow-sm'
                  : 'border-slate-200 dark:border-slate-700 bg-slate-50 dark:bg-slate-800/60 text-slate-600 dark:text-slate-400 hover:border-slate-300 dark:hover:border-slate-600'
              }`}
            >
              <Moon className="w-4 h-4" />
              <div className="flex flex-col items-center leading-tight">
                <span>{wt.themeDark}</span>
              </div>
            </button>
          </div>
        </div>

        {/* 3. OS Integration Section */}
        {platform === 'windows' ? (
          <div className="w-full text-left space-y-1.5 mb-4">
            <label htmlFor="welcome-context-menu-select" className="text-xs font-semibold text-slate-700 dark:text-slate-300 block">
              {wt.contextMenuWelcomeTitle}
            </label>
            <div className="relative">
              <select
                id="welcome-context-menu-select"
                value={selectedContextMenu}
                onChange={(e) => setSelectedContextMenu(e.target.value as ContextMenuMode)}
                className="w-full py-2 px-3 pr-10 rounded-xl border border-slate-300 dark:border-slate-700 bg-slate-50 dark:bg-slate-800/80 text-sm font-medium focus:outline-none focus:border-mint-500 transition-colors cursor-pointer appearance-none text-slate-800 dark:text-slate-100"
              >
                <option value="modern">
                  {wt.contextMenuModern} • {wt.contextMenuBadgeRecommended}
                </option>
                <option value="classic">{wt.contextMenuClassic}</option>
                <option value="disabled">{wt.contextMenuDisabled}</option>
              </select>
              <div className="pointer-events-none absolute inset-y-0 right-0 flex items-center px-3 text-slate-500 dark:text-slate-400">
                <svg className="w-4 h-4 fill-current" viewBox="0 0 20 20">
                  <path d="M5.293 7.293a1 1 0 011.414 0L10 10.586l3.293-3.293a1 1 0 111.414 1.414l-4 4a1 1 0 01-1.414 0l-4-4a1 1 0 010-1.414z" />
                </svg>
              </div>
            </div>
            <span className="text-[11px] text-slate-500 dark:text-slate-400 block">
              {selectedContextMenu === 'modern' && wt.contextMenuModernDesc}
              {selectedContextMenu === 'classic' && wt.contextMenuClassicDesc}
              {selectedContextMenu === 'disabled' && wt.contextMenuDisabledDesc}
            </span>
          </div>
        ) : platform === 'macos' ? (
          <div className="w-full text-left space-y-2 mb-4 p-3 rounded-2xl bg-slate-50 dark:bg-slate-800/60 border border-slate-200 dark:border-slate-700/60">
            <div className="flex items-center gap-2">
              <Sparkles className="w-4 h-4 text-mint-500 shrink-0" />
              <span className="text-xs font-semibold text-slate-700 dark:text-slate-200">
                {wt.macOSIntegrationTitle}
              </span>
            </div>
            <ul className="text-[11px] text-slate-600 dark:text-slate-400 space-y-1 list-disc list-inside">
              <li>{wt.macOSDockFeature}</li>
              <li>{wt.macOSWatchFolderFeature}</li>
            </ul>
            <div className="pt-1.5 border-t border-slate-200/60 dark:border-slate-700/60 flex items-center justify-between text-[11px] gap-2">
              <span className="text-slate-500 dark:text-slate-400 text-[10px]">
                {wt.macOSGatekeeperTip}
              </span>
              <button
                type="button"
                onClick={handleCopyGatekeeperCommand}
                className="inline-flex items-center gap-1 px-2 py-0.5 rounded bg-slate-200 dark:bg-slate-700 hover:bg-slate-300 dark:hover:bg-slate-600 text-[10px] font-mono text-slate-700 dark:text-slate-300 transition-colors cursor-pointer shrink-0"
                title="xattr -cr /Applications/FileMint.app"
              >
                {copiedGatekeeper ? (
                  <>
                    <Check className="w-3 h-3 text-mint-500" />
                    <span className="text-mint-600 dark:text-mint-400 font-sans">
                      {wt.macOSCopied}
                    </span>
                  </>
                ) : (
                  <>
                    <Copy className="w-3 h-3" />
                    <span>xattr -cr</span>
                  </>
                )}
              </button>
            </div>
          </div>
        ) : (
          <div className="w-full text-left space-y-2 mb-4 p-3 rounded-2xl bg-slate-50 dark:bg-slate-800/60 border border-slate-200 dark:border-slate-700/60">
            <div className="flex items-center gap-2">
              <Sparkles className="w-4 h-4 text-mint-500 shrink-0" />
              <span className="text-xs font-semibold text-slate-700 dark:text-slate-200">
                {wt.linuxIntegrationTitle}
              </span>
            </div>
            <ul className="text-[11px] text-slate-600 dark:text-slate-400 space-y-1 list-disc list-inside">
              <li>{wt.linuxDesktopFeature}</li>
              <li>{wt.linuxWatchFolderFeature}</li>
              <li>{wt.linuxCliFeature}</li>
            </ul>
          </div>
        )}

        {/* 4. Privacy */}
        <div className="w-full p-2.5 rounded-2xl bg-mint-500/10 border border-mint-500/20 text-mint-700 dark:text-mint-400 text-xs flex items-center gap-2 mb-4 text-left">
          <ShieldCheck className="w-4 h-4 shrink-0" />
          <span className="text-[11px]">{wt.noTelemetryShort}</span>
        </div>

        {/* 5. Confirm */}
        <button
          onClick={handleConfirm}
          className="w-full py-2.5 rounded-xl bg-mint-500 hover:bg-mint-600 text-slate-950 font-bold text-sm shadow-lg shadow-mint-500/25 transition-all hover:scale-[1.01] active:scale-[0.99] flex items-center justify-center gap-2 cursor-pointer"
        >
          <Zap className="w-4 h-4 fill-slate-950" />
          <span>{wt.getStarted}</span>
        </button>
      </div>
    </div>
  );
};
