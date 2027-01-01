import { open } from '@tauri-apps/plugin-dialog';
import { Folder } from '../icons';
import { useFileMintStore } from '../../store/useFileMintStore';

export const ExpressDestination = () => {
  const destinationConfig = useFileMintStore((state) => state.destinationConfig);
  const setDestinationConfig = useFileMintStore((state) => state.setDestinationConfig);
  const t = useFileMintStore((state) => state.t);
  const { mode, subfolder_name } = destinationConfig;
  const path = typeof mode === 'object'
    ? mode.Custom
    : mode === 'FileMintSubfolder' ? `./${subfolder_name || 'FileMint'}` : './';

  const chooseFolder = async () => {
    try {
      const folder = await open({ directory: true, multiple: false });
      if (typeof folder === 'string' && folder) setDestinationConfig({ mode: { Custom: folder } });
    } catch {
      // The web demo has no native folder picker.
    }
  };

  return (
    <div role="group" aria-label={t.quickDropDestinationLabel}>
      <div className="fm-express-label">
        <Folder className="size-[17px] shrink-0" aria-hidden="true" />
        <span className="shrink-0 text-(--fm-sub)">{t.quickDropDestinationLabel}</span>
        <span className="truncate" title={path} dir="auto">{path}</span>
      </div>
      <div className="fm-express-choices fm-express-location">
        <button
          type="button"
          aria-pressed={mode === 'FileMintSubfolder'}
          onClick={() => setDestinationConfig({ mode: 'FileMintSubfolder' })}
        >
          {t.quickDropDestSubfolder}
        </button>
        <button
          type="button"
          aria-pressed={mode === 'SameAsOriginal'}
          onClick={() => setDestinationConfig({ mode: 'SameAsOriginal' })}
        >
          {t.quickDropDestSameFolder}
        </button>
        <button type="button" aria-pressed={typeof mode === 'object'} onClick={chooseFolder}>
          {t.quickDropDestCustom}
        </button>
      </div>
    </div>
  );
};
