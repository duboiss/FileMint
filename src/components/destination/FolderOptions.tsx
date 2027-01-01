import { open } from '@tauri-apps/plugin-dialog';
import { useFileMintStore } from '../../store/useFileMintStore';
import { Folder, FolderOpen, FolderPlus } from '../icons';

export function FolderOptions() {
  const { destinationConfig, setDestinationConfig, t } = useFileMintStore();
  const { mode, subfolder_name } = destinationConfig;

  async function chooseFolder() {
    try {
      const folder = await open({ directory: true, multiple: false });
      if (typeof folder === 'string' && folder) setDestinationConfig({ mode: { Custom: folder } });
    } catch (error) {
      if (import.meta.env.DEV) console.warn(error);
    }
  }

  return (
    <fieldset>
      <legend className="mb-3 font-semibold">{t.destinationFolder}</legend>
      <div className="fm-folder-options">
        <button
          aria-pressed={mode === 'FileMintSubfolder'}
          onClick={() => setDestinationConfig({ mode: 'FileMintSubfolder' })}
          title={t.modeSubfolderDesc}
        >
          <FolderPlus />{t.modeSubfolder}
        </button>
        <button
          aria-pressed={mode === 'SameAsOriginal'}
          onClick={() => setDestinationConfig({ mode: 'SameAsOriginal' })}
          title={t.modeSameDesc}
        >
          <Folder />{t.modeSame}
        </button>
        <button aria-pressed={typeof mode === 'object'} onClick={chooseFolder} title={t.chooseCustom}>
          <FolderOpen />{t.modeCustom}
        </button>
      </div>
      {mode === 'FileMintSubfolder' && (
        <label className="mt-3 flex items-center gap-4">
          {t.subfolderNameLabel}
          <input
            className="min-w-0 flex-1"
            value={subfolder_name ?? 'FileMint'}
            onChange={(e) => setDestinationConfig({ subfolder_name: e.target.value })}
            placeholder={t.subfolderNamePlaceholder}
          />
        </label>
      )}
      {typeof mode === 'object' && <p className="mt-3 truncate" title={mode.Custom}>{mode.Custom}</p>}
    </fieldset>
  );
}
