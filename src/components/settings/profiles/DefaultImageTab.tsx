import { useId } from 'react';
import { useFileMintStore } from '../../../store/useFileMintStore';
import { Bookmark, Crop, Image, Maximize2, Sliders } from '../../icons';

export function DefaultImageTab() {
  const { defaultImageTab, setDefaultImageTab, t } = useFileMintStore();
  const name = useId();
  const choices = [
    ['presets', t.tabPresets, Bookmark],
    ['resize', t.tabResize, Maximize2],
    ['compress', t.tabCompress, Sliders],
    ['manipulate', t.tabManipulate, Crop],
    ['convert', t.tabConvert, Image],
  ] as const;

  return (
    <fieldset>
      <legend className="fm-profile-title">{t.defaultTabSection}</legend>
      <div className="fm-profile-tabs">
        {choices.map(([id, label, Icon]) => (
          <label key={id}>
            <input
              className="sr-only"
              type="radio"
              name={name}
              value={id}
              checked={defaultImageTab === id}
              onChange={() => setDefaultImageTab(id)}
            />
            <span><Icon size={16} />{label}</span>
          </label>
        ))}
      </div>
    </fieldset>
  );
}
