import { open as openDialog } from '@tauri-apps/plugin-dialog';
import { useFileMintStore } from '../../store/useFileMintStore';
import { FolderOpen } from '../icons';
import { FolderTree } from './output/FolderTree';
import './output/output.css';

export function DestinationSection() {
  const { destinationConfig, setDestinationConfig, t } = useFileMintStore();
  const { mode, subfolder_name } = destinationConfig;
  const subfolder = subfolder_name?.trim() || 'FileMint';
  const custom = typeof mode === 'object';

  async function chooseFolder() {
    try {
      const path = await openDialog({ directory: true, multiple: false });
      if (typeof path === 'string' && path) setDestinationConfig({ mode: { Custom: path } });
    } catch (error) {
      console.error(error);
    }
  }

  return (
    <section className="fm-settings-output">
      <h3 id="settings-output-title">{t.exportLocationSection}</h3>
      <div className="fm-output-layout">
        <div role="group" aria-labelledby="settings-output-title">
          <div className="fm-output-choice">
            <button
              type="button"
              aria-pressed={mode === 'FileMintSubfolder'}
              onClick={() => setDestinationConfig({ mode: 'FileMintSubfolder' })}
            >
              <span>
                {t.modeSubfolder}
                <small>{t.modeSubfolderDesc.replace('FileMint', () => subfolder)}</small>
              </span>
            </button>
            {mode === 'FileMintSubfolder' && (
              <label className="fm-output-subfolder">
                <span aria-hidden="true">./</span>
                <input
                  type="text"
                  aria-label={t.defaultSubfolderName}
                  value={subfolder_name ?? 'FileMint'}
                  onChange={(event) => setDestinationConfig({ subfolder_name: event.target.value })}
                  placeholder={t.subfolderNamePlaceholder}
                />
              </label>
            )}
          </div>
          <div className="fm-output-choice">
            <button
              type="button"
              aria-pressed={mode === 'SameAsOriginal'}
              onClick={() => setDestinationConfig({ mode: 'SameAsOriginal' })}
            >
              <span>{t.modeSame}<small>{t.modeSameDesc}</small></span>
            </button>
          </div>
          <div className="fm-output-choice">
            <button type="button" aria-pressed={custom} onClick={chooseFolder}>
              <span>
                {t.defaultCustomFolder}
                {custom && <small className="fm-output-path">{mode.Custom}</small>}
              </span>
              <span className="fm-output-browse"><FolderOpen size={16} />{t.chooseCustom}</span>
            </button>
          </div>
        </div>
        <FolderTree mode={mode} subfolder={subfolder} />
      </div>
    </section>
  );
}
