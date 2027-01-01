import type { TranslationDictionary } from '../../i18n/translations';
import { useFileMintStore } from '../../store/useFileMintStore';
import { Monitor, Moon, Sun } from '../icons';
import { AlpineScene } from './AlpineScene';
import './theme-picker.css';

const modes = [
  ['dark', 'themeDark', Moon],
  ['light', 'themeLight', Sun],
  ['system', 'themeSystem', Monitor],
] as const;

export function ThemePicker({ labels }: { labels?: TranslationDictionary }) {
  const { theme, setTheme, t: current } = useFileMintStore();
  const t = labels ?? current;
  return (
    <fieldset className="fm-themes">
      <legend>{t.appearance}</legend>
      {modes.map(([mode, name, Icon]) => (
        <button key={mode} type="button" aria-pressed={theme === mode} onClick={() => setTheme(mode)}>
          <span className="fm-landscape">
            <AlpineScene mode={mode} />
          </span>
          <span className="mt-3 flex items-center justify-center gap-2"><Icon size={16} />{t[name]}</span>
        </button>
      ))}
    </fieldset>
  );
}
