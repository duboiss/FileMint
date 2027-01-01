import { useFileMintStore, isTauriEnv } from '../../store/useFileMintStore';
import { getSystemLanguage, translations } from '../../i18n/translations';
import { Check, Languages, MousePointer } from '../icons';
import { ThemePicker } from './ThemePicker';
import { PlatformSettings } from './PlatformSettings';

const languages = [['fr', 'french'], ['en', 'english'], ['es', 'spanish'], ['de', 'german']] as const;

export function GeneralSection() {
  const { language, setLanguage, autoSwitchToFile, setAutoSwitchToFile, t } = useFileMintStore();
  const system = getSystemLanguage();

  return (
    <>
      <ThemePicker />
      <div className="fm-preference">
        <span><Languages size={20} />{t.languageSection}</span>
        <div className="fm-language" role="group" aria-label={t.languageSection}>
          {languages.map(([code, key]) => (
            <button
              key={code}
              lang={code}
              aria-pressed={language === code}
              title={system === code ? t.systemLanguage : undefined}
              onClick={() => setLanguage(code)}
            >
              {language === code && <Check size={14} strokeWidth={2.5} />}
              {translations[code][key]}
            </button>
          ))}
        </div>
      </div>
      <label className="fm-preference cursor-pointer" title={t.autoSwitchToFileDesc}>
        <span><MousePointer size={20} />{t.autoSwitchToFileLabel}</span>
        <input className="fm-switch" type="checkbox" role="switch" checked={autoSwitchToFile}
          onChange={(event) => setAutoSwitchToFile(event.target.checked)} />
      </label>
      {isTauriEnv() && <PlatformSettings />}
    </>
  );
}
