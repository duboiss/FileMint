import { useRef, useState } from 'react';
import { useFileMintStore } from '../store/useFileMintStore';
import { translations, type Language } from '../i18n/translations';
import { type ContextMenuMode } from '../types';
import { getPlatformOS } from '../utils/platform';
import { useFocusTrap } from '../hooks/useFocusTrap';
import { ArrowRight, ShieldCheck, ChevronDown } from './icons';
import { ThemePicker } from './settings/ThemePicker';
import { BrandMark } from './shell/Brand';
import { WelcomePlatform } from './settings/WelcomePlatform';

const languages = [['fr', 'french'], ['en', 'english'], ['es', 'spanish'], ['de', 'german']] as const;
export function WelcomeLanguageModal() {
  const {
    showWelcomeModal, setWelcomeModalOpen, language, setLanguage,
    theme, setTheme, contextMenuMode, setContextMenuMode,
    trayEnabled, setTrayEnabled,
  } = useFileMintStore();
  const [lang, setLang] = useState<Language>(language);
  const [menu, setMenu] = useState<ContextMenuMode>(contextMenuMode || 'modern');
  const [enableTray, setEnableTray] = useState<boolean>(trayEnabled);
  const dialog = useRef<HTMLDivElement>(null);
  useFocusTrap(dialog, showWelcomeModal);
  if (!showWelcomeModal) return null;
  const t = translations[lang];

  function confirm() {
    setLanguage(lang);
    setTheme(theme);
    setTrayEnabled(enableTray);
    setWelcomeModalOpen(false);
    if (getPlatformOS() === 'windows') {
      void setContextMenuMode(menu).catch((err) => console.warn('Context menu setup failed:', err));
    }
  }

  return (
    <div className="fixed inset-0 z-50 grid place-items-center bg-black/55 p-5 backdrop-blur-md">
      <div
        ref={dialog}
        tabIndex={-1}
        role="dialog"
        aria-modal="true"
        aria-labelledby="welcome-title"
        className="animate-fadeIn max-h-full w-full max-w-[484px] overflow-auto rounded-[22px] border border-(--fm-line) bg-(--fm-panel) p-7 shadow-2xl"
      >
        <BrandMark size={45} />
        <h1 id="welcome-title" className="mt-3 font-display text-[28px] font-bold tracking-[-.05em]">
          {t.welcomeTitle}
        </h1>
        <p className="mb-6 text-sm text-(--fm-sub)">{t.tagline}</p>
        <label className="block text-[13px] font-semibold">
          {t.languageSection}
          <select
            className="mt-2 w-full rounded-xl border border-(--fm-line) bg-(--fm-field) p-3 text-sm"
            value={lang}
            onChange={(e) => setLang(e.target.value as Language)}
          >
            {languages.map(([code, name]) => <option key={code} value={code}>{translations[code][name]}</option>)}
          </select>
        </label>
        <div className="mt-4"><ThemePicker labels={t} /></div>
        {getPlatformOS() === 'windows' ? (
          <WelcomePlatform wt={t} selectedContextMenu={menu} setSelectedContextMenu={setMenu} />
        ) : (
          <details className="group mb-4 text-xs text-(--fm-sub)">
            <summary className="mb-2 flex cursor-pointer items-center justify-between">{getPlatformOS() === 'macos' ? t.macOSIntegrationTitle : t.linuxIntegrationTitle}<ChevronDown size={14} className="transition-transform group-open:rotate-180" /></summary>
            <WelcomePlatform wt={t} selectedContextMenu={menu} setSelectedContextMenu={setMenu} />
          </details>
        )}
        <label className="mb-4 flex cursor-pointer items-center justify-between gap-3 rounded-xl border border-(--fm-line) bg-(--fm-field) px-3.5 py-2.5">
          <span className="min-w-0">
            <span className="block text-[13px] font-semibold">{t.trayEnableLabel}</span>
            <span className="block text-[11px] text-(--fm-sub)">{t.trayEnableDesc}</span>
          </span>
          <input
            className="fm-switch shrink-0"
            type="checkbox"
            role="switch"
            checked={enableTray}
            onChange={(e) => setEnableTray(e.target.checked)}
          />
        </label>
        <button className="fm-primary h-12 w-full" onClick={confirm}>{t.getStarted}<ArrowRight /></button>
        <p title={t.noTelemetryShort} className="mt-4 flex items-center justify-center gap-2 text-xs text-(--fm-sub)">
          <ShieldCheck size={16} className="text-(--fm-accent)" />{t.privacyBadgeShort}
        </p>
      </div>
    </div>
  );
}
