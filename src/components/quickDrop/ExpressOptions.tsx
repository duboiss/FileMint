import { ArrowRight } from '../icons';
import { useFileMintStore } from '../../store/useFileMintStore';
import { quickDropVideoError } from '../../store/slices/quickDropSlice';
import { ExpressDestination } from './ExpressDestination';
import { ImageProfiles, PdfActions } from './ExpressProfiles';
import { VideoProfiles } from './VideoProfiles';
import './options.css';

export const ExpressOptions = () => {
  const type = useFileMintStore((state) => state.quickDropType);
  const auto = useFileMintStore((state) => state.quickDropAutoStart);
  const setAuto = useFileMintStore((state) => state.setQuickDropAutoStart);
  const count = useFileMintStore((state) => state.quickDropFiles.length);
  const running = useFileMintStore((state) => state.quickDropRunning);
  const videoError = useFileMintStore(quickDropVideoError);
  const launch = useFileMintStore((state) => state.executeQuickDrop);
  const t = useFileMintStore((state) => state.t);

  return (
    <aside className="fm-inspector fm-express-options min-h-0">
      <fieldset disabled={running} className="flex min-h-0 min-w-0 flex-1 flex-col disabled:opacity-65">
        <div className="min-h-0 flex-1 overflow-y-auto px-(--express-inset)">
          <h2 className="flex h-(--express-title) items-center font-display text-[21px] font-[650] tracking-[-.045em]">
            {t.expressOptions}
          </h2>
          <div className="space-y-6 pb-5">
            {(!type || type === 'image') && <ImageProfiles />}
            {(!type || type === 'pdf') && <PdfActions />}
            {type === 'video' && <VideoProfiles error={videoError} />}
            <label className="flex cursor-pointer items-start gap-3">
              <span className="min-w-0 flex-1">
                <span className="block text-[13px] leading-[18px] font-semibold">{t.quickDropAutoStartLabel}</span>
                <span className="mt-1.5 block text-xs leading-[18px] text-(--fm-muted)">{t.quickDropAutoStartHint}</span>
              </span>
              <input
                type="checkbox"
                className="fm-switch"
                checked={auto}
                onChange={(event) => setAuto(event.target.checked)}
              />
            </label>
          </div>
        </div>
        <div className="shrink-0 border-t border-(--fm-line) p-(--express-inset)">
          <ExpressDestination />
          {count > 0 && !auto && !running && (
            <button
              type="button"
              disabled={Boolean(videoError)}
              onClick={launch}
              className="fm-primary mt-4 min-h-12 w-full justify-between text-left"
            >
              <span>{t.quickDropLaunchButton} {count} {count === 1 ? t.fileCountSingle : t.fileCountPlural}</span>
              <ArrowRight className="size-5" aria-hidden="true" />
            </button>
          )}
        </div>
      </fieldset>
    </aside>
  );
};
