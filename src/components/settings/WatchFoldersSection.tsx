import { useRef } from 'react';
import { open as openDialog } from '@tauri-apps/plugin-dialog';
import { isTauriEnv, useFileMintStore } from '../../store/useFileMintStore';
import { Plus } from '../icons';
import { FolderArt } from './watch/FolderArt';
import { WatchRule } from './watch/WatchRule';
import './watch/watch.css';

interface WatchFoldersSectionProps {
  onError: (msg: string) => void;
}

export function WatchFoldersSection({ onError }: WatchFoldersSectionProps) {
  const folders = useFileMintStore((state) => state.watchFolders);
  const t = useFileMintStore((state) => state.t);
  const addButton = useRef<HTMLButtonElement>(null);
  const language = useFileMintStore((state) => state.language);
  const active = folders.filter((rule) => rule.enabled && rule.watch_path).length;

  async function browse(id: string, destination = false) {
    try {
      const path = await openDialog({ directory: true, multiple: false });
      if (!path || typeof path !== 'string') return;

      const { watchFolders, updateWatchFolder } = useFileMintStore.getState();
      const rule = watchFolders.find((other) => other.id === id);
      if (!rule) return;
      const matches = (other: string | null) => other?.trim().toLowerCase() === path.trim().toLowerCase();
      if (!destination && watchFolders.some((other) => other.id !== id && matches(other.watch_path))) {
        return onError(t.duplicateWatchFolderAlert);
      }
      if (matches(destination ? rule.watch_path : rule.output_path)) {
        return onError(t.watchFolderSameAsInputError);
      }
      await updateWatchFolder(id, destination ? { output_path: path } : {
        watch_path: path,
        enabled: true,
        name: rule.name || path.split(/[\\/]/).filter(Boolean).pop() || '',
      });
    } catch (error) {
      console.error(error);
    }
  }

  async function add() {
    const id = await useFileMintStore.getState().addWatchFolder();
    if (isTauriEnv()) await browse(id);
    document.getElementById(`watch-name-${id}`)?.focus();
  }

  async function remove(id: string) {
    await useFileMintStore.getState().removeWatchFolder(id);
    addButton.current?.focus();
  }

  const addAction = (
    <button type="button" ref={addButton} className="fm-primary fm-watch-add" onClick={add}>
      <Plus size={17} /> {t.addWatchFolder}
    </button>
  );

  if (!folders.length) {
    return (
      <div className="fm-watch-empty">
        <FolderArt />
        <h2>{t.watchFolderEmpty}</h2>
        <p>{t.watchFolderEmptyDesc}</p>
        {addAction}
      </div>
    );
  }

  return (
    <div className="fm-watch">
      <div className="flex flex-wrap items-center justify-between gap-3">
        <h2 aria-live="polite">
          {active} {new Intl.PluralRules(language).select(active) === 'one'
            ? t.watchFoldersActiveSingular
            : t.watchFoldersActivePlural}
        </h2>
        {addAction}
      </div>
      {folders.map((rule, index) => (
        <WatchRule
          key={rule.id}
          rule={rule}
          index={index}
          onBrowse={(destination) => browse(rule.id, destination)}
          onRemove={() => remove(rule.id)}
        />
      ))}
    </div>
  );
}
