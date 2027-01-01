import { Plus } from '../icons';
import { useFileMintStore } from '../../store/useFileMintStore';
import { pickFiles } from '../../utils/pickFiles';
import { getPlatformOS } from '../../utils/platform';

export const AddFiles = ({ compact = false }: { compact?: boolean }) => {
  const type = useFileMintStore((state) => state.quickDropType);
  const t = useFileMintStore((state) => state.t);

  return (
    <button
      type="button"
      onClick={() => pickFiles(type ?? undefined)}
      aria-keyshortcuts="Control+O Meta+O"
      className={compact ? 'fm-batch-secondary' : 'fm-primary min-h-[52px] px-5'}
    >
      <Plus className="size-5" aria-hidden="true" />
      {t.quickDropAddFiles}
      {!compact && (
        <kbd aria-hidden="true" className="ml-2 rounded-[5px] bg-(--fm-ink)/10 px-1.5 py-1 font-sans text-xs font-semibold">
          {getPlatformOS() === 'macos' ? '⌘ O' : 'Ctrl O'}
        </kbd>
      )}
    </button>
  );
};
