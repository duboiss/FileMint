import React, { useState } from 'react';
import { useFileMintStore, isTauriEnv } from '../../store/useFileMintStore';
import { getSystemLanguage } from '../../i18n/translations';
import { getPlatformOS } from '../../utils/platform';
import { ContextMenuMode } from '../../types';
import {
  Sliders,
  Languages,
  Palette,
  Monitor,
  Sun,
  Moon,
  MousePointer,
  Loader2,
  Check,
  Sparkles,
  Copy,
} from 'lucide-react';

export const GeneralSection: React.FC = () => {
  const {
    contextMenuEnabled,
    contextMenuMode,
    contextMenuLoading,
    setContextMenuMode,
    language,
    setLanguage,
    theme,
    setTheme,
    autoSwitchToFile,
    setAutoSwitchToFile,
    t,
  } = useFileMintStore();

  const platform = getPlatformOS();
  const systemLang = getSystemLanguage();
  const [copiedGatekeeper, setCopiedGatekeeper] = useState(false);

  const handleCopyGatekeeperCommand = async () => {
    try {
      await navigator.clipboard.writeText('xattr -cr /Applications/FileMint.app');
      setCopiedGatekeeper(true);
      setTimeout(() => setCopiedGatekeeper(false), 2500);
    } catch {}
  };

  return (
    <div className="space-y-1.5">
      <h4 className="font-bold uppercase tracking-wider text-[10px] text-slate-400 dark:text-slate-500 flex items-center gap-1.5 px-1">
        <Sliders className="w-3 h-3 text-mint-500" />
        <span>{t.generalSection}</span>
      </h4>
      <div className="p-3 rounded-2xl border border-slate-200 dark:border-slate-800 bg-slate-50 dark:bg-slate-800/40 divide-y divide-slate-200/70 dark:divide-slate-800/70">
        
        <div className="flex flex-col sm:flex-row sm:items-center justify-between gap-2.5 pb-2.5">
          <div className="flex items-center gap-2.5 min-w-0">
            <div className="w-7 h-7 rounded-lg bg-mint-500/10 text-mint-500 flex items-center justify-center shrink-0">
              <Languages className="w-3.5 h-3.5" />
            </div>
            <div className="min-w-0">
              <span className="font-semibold text-slate-800 dark:text-slate-200 text-xs block">
                {t.languageSection}
              </span>
              <span className="text-[11px] text-slate-500 dark:text-slate-400 block truncate">
                {language === 'fr'
                  ? t.french
                  : language === 'es'
                  ? t.spanish
                  : language === 'de'
                  ? t.german
                  : t.english}
                {systemLang === language && ` • ${t.systemLanguage}`}
              </span>
            </div>
          </div>

          <div className="grid grid-cols-2 sm:grid-cols-4 gap-0.5 rounded-xl bg-slate-200/70 dark:bg-slate-800 p-0.5 border border-slate-200 dark:border-slate-700/80 shrink-0">
            {(
              [
                { code: 'fr', label: t.french },
                { code: 'en', label: t.english },
                { code: 'es', label: t.spanish },
                { code: 'de', label: t.german },
              ] as const
            ).map((item) => (
              <button
                key={item.code}
                type="button"
                onClick={() => setLanguage(item.code)}
                className={`px-2.5 py-1 rounded-lg text-xs font-semibold transition-all cursor-pointer whitespace-nowrap ${
                  language === item.code
                    ? 'border border-slate-200/50 dark:border-slate-600 bg-white dark:bg-slate-700 text-mint-600 dark:text-mint-400 shadow-xs'
                    : 'text-slate-600 dark:text-slate-400 hover:text-slate-900 dark:hover:text-slate-200'
                }`}
              >
                {item.label}
              </button>
            ))}
          </div>
        </div>

        <div className="flex items-center justify-between gap-3 py-2.5">
          <div className="flex items-center gap-2.5 min-w-0">
            <div className="w-7 h-7 rounded-lg bg-mint-500/10 text-mint-500 flex items-center justify-center shrink-0">
              <Palette className="w-3.5 h-3.5" />
            </div>
            <div className="min-w-0">
              <span className="font-semibold text-slate-800 dark:text-slate-200 text-xs block">
                {t.appearance}
              </span>
              <span className="text-[11px] text-slate-500 dark:text-slate-400 block truncate">
                {theme === 'system' ? t.themeSystem : theme === 'light' ? t.themeLight : t.themeDark}
              </span>
            </div>
          </div>

          <div className="flex items-center rounded-xl bg-slate-200/70 dark:bg-slate-800 p-0.5 border border-slate-200 dark:border-slate-700/80 shrink-0">
            <button
              type="button"
              onClick={() => setTheme('system')}
              className={`px-2.5 py-1 rounded-lg text-xs font-semibold transition-all flex items-center gap-1.5 cursor-pointer ${
                theme === 'system'
                  ? 'border border-slate-200/50 dark:border-slate-600 bg-white dark:bg-slate-700 text-mint-600 dark:text-mint-400 shadow-xs'
                  : 'text-slate-600 dark:text-slate-400 hover:text-slate-900 dark:hover:text-slate-200'
              }`}
              title={t.themeSystem}
            >
              <Monitor className="w-3 h-3 shrink-0" />
              <span>{t.themeSystem}</span>
            </button>
            <button
              type="button"
              onClick={() => setTheme('light')}
              className={`px-2.5 py-1 rounded-lg text-xs font-semibold transition-all flex items-center gap-1.5 cursor-pointer ${
                theme === 'light'
                  ? 'border border-slate-200/50 dark:border-slate-600 bg-white dark:bg-slate-700 text-mint-600 dark:text-mint-400 shadow-xs'
                  : 'text-slate-600 dark:text-slate-400 hover:text-slate-900 dark:hover:text-slate-200'
              }`}
              title={t.themeLight}
            >
              <Sun className="w-3 h-3 shrink-0" />
              <span>{t.themeLight}</span>
            </button>
            <button
              type="button"
              onClick={() => setTheme('dark')}
              className={`px-2.5 py-1 rounded-lg text-xs font-semibold transition-all flex items-center gap-1.5 cursor-pointer ${
                theme === 'dark'
                  ? 'border border-slate-200/50 dark:border-slate-600 bg-white dark:bg-slate-700 text-mint-600 dark:text-mint-400 shadow-xs'
                  : 'text-slate-600 dark:text-slate-400 hover:text-slate-900 dark:hover:text-slate-200'
              }`}
              title={t.themeDark}
            >
              <Moon className="w-3 h-3 shrink-0" />
              <span>{t.themeDark}</span>
            </button>
          </div>
        </div>

        <div className="flex items-center justify-between gap-3 py-2.5">
          <div className="flex items-center gap-2.5 min-w-0">
            <div className="w-7 h-7 rounded-lg bg-mint-500/10 text-mint-500 flex items-center justify-center shrink-0">
              <MousePointer className="w-3.5 h-3.5" />
            </div>
            <div className="min-w-0 pr-2">
              <span className="font-semibold text-slate-800 dark:text-slate-200 text-xs block">
                {t.autoSwitchToFileLabel}
              </span>
              <span className="text-[11px] text-slate-500 dark:text-slate-400 block truncate" title={t.autoSwitchToFileDesc}>
                {t.autoSwitchToFileDesc}
              </span>
            </div>
          </div>

          <label className="flex items-center cursor-pointer shrink-0">
            <input
              type="checkbox"
              checked={autoSwitchToFile}
              onChange={(e) => setAutoSwitchToFile(e.target.checked)}
              className="w-4 h-4 rounded text-mint-500 accent-mint-500 cursor-pointer"
            />
          </label>
        </div>

        {isTauriEnv() && (
          platform === 'windows' ? (
            <div className="pt-2.5 space-y-1.5">
              <div className="flex items-center justify-between gap-3">
                <div className="flex items-center gap-2.5 min-w-0">
                  <div className="w-7 h-7 rounded-lg bg-mint-500/10 text-mint-500 flex items-center justify-center shrink-0">
                    <MousePointer className="w-3.5 h-3.5" />
                  </div>
                  <div className="flex items-center gap-1.5 min-w-0">
                    <span className="font-semibold text-slate-800 dark:text-slate-200 text-xs block">
                      {t.contextMenuLabel}
                    </span>
                    {contextMenuLoading && (
                      <Loader2 className="w-3 h-3 animate-spin text-mint-500 shrink-0" />
                    )}
                  </div>
                </div>

                <div className="relative shrink-0">
                  <select
                    aria-label={t.contextMenuWelcomeTitle}
                    disabled={contextMenuLoading}
                    value={!contextMenuEnabled || contextMenuMode === 'disabled' ? 'disabled' : contextMenuMode}
                    onChange={(e) => setContextMenuMode(e.target.value as ContextMenuMode)}
                    className="py-1.5 pl-3 pr-8 rounded-xl border border-slate-200 dark:border-slate-700 bg-white/80 dark:bg-slate-800 text-xs font-semibold text-slate-800 dark:text-slate-100 focus:outline-none focus:border-mint-500 transition-colors cursor-pointer appearance-none shadow-xs"
                  >
                    <option value="modern">
                      {t.contextMenuModern}
                    </option>
                    <option value="classic">
                      {t.contextMenuClassic}
                    </option>
                    <option value="disabled">
                      {t.contextMenuDisabled}
                    </option>
                  </select>
                  <div className="pointer-events-none absolute inset-y-0 right-0 flex items-center px-2.5 text-slate-500 dark:text-slate-400">
                    <svg className="w-3.5 h-3.5 fill-current" viewBox="0 0 20 20">
                      <path d="M5.293 7.293a1 1 0 011.414 0L10 10.586l3.293-3.293a1 1 0 111.414 1.414l-4 4a1 1 0 01-1.414 0l-4-4a1 1 0 010-1.414z" />
                    </svg>
                  </div>
                </div>
              </div>

              <div className="pl-9 space-y-0.5 text-[11px] text-slate-500 dark:text-slate-400 leading-normal">
                <p>
                  {(!contextMenuEnabled || contextMenuMode === 'disabled') && t.contextMenuDisabledDesc}
                  {contextMenuEnabled && contextMenuMode === 'modern' && t.contextMenuModernDesc}
                  {contextMenuEnabled && contextMenuMode === 'classic' && t.contextMenuClassicDesc}
                </p>

                {contextMenuEnabled && contextMenuMode !== 'disabled' && (
                  <span className="text-[10px] text-slate-400 dark:text-slate-500 italic block">
                    {t.contextMenuRefreshNotice}
                  </span>
                )}
              </div>
            </div>
          ) : platform === 'macos' ? (
            <div className="pt-2.5 space-y-2">
              <div className="flex items-center gap-2.5">
                <div className="w-7 h-7 rounded-lg bg-mint-500/10 text-mint-500 flex items-center justify-center shrink-0">
                  <Sparkles className="w-3.5 h-3.5" />
                </div>
                <span className="font-semibold text-slate-800 dark:text-slate-200 text-xs">
                  {t.macOSIntegrationTitle}
                </span>
              </div>

              <div className="pl-9 space-y-1.5 text-[11px] text-slate-600 dark:text-slate-400">
                <p>{t.macOSIntegrationDesc}</p>
                <ul className="list-disc list-inside space-y-0.5 text-slate-500 dark:text-slate-400">
                  <li>{t.macOSDockFeature}</li>
                  <li>{t.macOSWatchFolderFeature}</li>
                </ul>
                <div className="pt-1.5 flex items-center justify-between gap-2 border-t border-slate-200/50 dark:border-slate-700/50">
                  <span className="text-[10px] text-slate-400 dark:text-slate-500">
                    {t.macOSGatekeeperTip}
                  </span>
                  <button
                    type="button"
                    onClick={handleCopyGatekeeperCommand}
                    className="inline-flex items-center gap-1 px-2 py-0.5 rounded bg-slate-100 dark:bg-slate-700 hover:bg-slate-200 dark:hover:bg-slate-600 text-[10px] font-mono text-slate-700 dark:text-slate-300 transition-colors cursor-pointer shrink-0"
                    title="xattr -cr /Applications/FileMint.app"
                  >
                    {copiedGatekeeper ? (
                      <>
                        <Check className="w-3 h-3 text-mint-500" />
                        <span className="text-mint-600 dark:text-mint-400 font-sans">
                          {t.macOSCopied}
                        </span>
                      </>
                    ) : (
                      <>
                        <Copy className="w-3 h-3" />
                        <span>{t.macOSCopyCommand}</span>
                      </>
                    )}
                  </button>
                </div>
              </div>
            </div>
          ) : (
            <div className="pt-2.5 space-y-2">
              <div className="flex items-center gap-2.5">
                <div className="w-7 h-7 rounded-lg bg-mint-500/10 text-mint-500 flex items-center justify-center shrink-0">
                  <Sparkles className="w-3.5 h-3.5" />
                </div>
                <span className="font-semibold text-slate-800 dark:text-slate-200 text-xs">
                  {t.linuxIntegrationTitle}
                </span>
              </div>

              <div className="pl-9 space-y-1.5 text-[11px] text-slate-600 dark:text-slate-400">
                <p>{t.linuxIntegrationDesc}</p>
                <ul className="list-disc list-inside space-y-0.5 text-slate-500 dark:text-slate-400">
                  <li>{t.linuxDesktopFeature}</li>
                  <li>{t.linuxWatchFolderFeature}</li>
                  <li>{t.linuxCliFeature}</li>
                </ul>
              </div>
            </div>
          )
        )}
      </div>
    </div>
  );
};
