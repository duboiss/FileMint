import { fileSize } from './fileSize';
import type { ItemSummary } from '../../types';
import { useFileMintStore } from '../../store/useFileMintStore';
import { ResultList } from './ResultList';

export const ResultDetails = ({ items }: { items: ItemSummary[] }) => {
  const t = useFileMintStore((state) => state.t);
  const language = useFileMintStore((state) => state.language);
  const files = useFileMintStore((state) => state.lifetimeFilesCount);
  const sources = useFileMintStore((state) => state.files);
  const saved = useFileMintStore((state) => state.lifetimeSavedBytes);

  return (
    <aside className="flex min-h-0 w-[40%] max-w-[560px] min-w-[342px] flex-col border-l border-(--fm-line) bg-(--fm-panel)">
      <div className="mx-6 flex min-h-[66px] shrink-0 items-center justify-between gap-3 border-b border-(--fm-line)">
        <h2 className="font-display text-[20px] leading-tight font-semibold tracking-[-.045em]">
          {t.processedFilesDetails}
        </h2>
        <span className="text-[13px] font-semibold text-(--fm-muted) tabular-nums">{items.length}</span>
      </div>
      <div className="min-h-0 flex-1 overflow-y-auto px-6">
        <ResultList items={items} sources={sources} />
      </div>
      {files > 0 && (
        <footer className="border-t border-(--fm-line) px-6 py-5">
          <h3 className="text-[13px] font-semibold">{t.lifetimeMilestone}</h3>
          <div className="mt-2 flex flex-wrap justify-between gap-x-3 gap-y-1 text-xs text-(--fm-sub) tabular-nums">
            <span>{files} {files === 1 ? t.lifetimePillFilesSingle : t.lifetimePillFiles}</span>
            <span>
              <strong className="font-semibold text-(--fm-accent)">{fileSize(saved, language)}</strong>{' '}
              {t.lifetimePill}
            </span>
          </div>
        </footer>
      )}
    </aside>
  );
};
