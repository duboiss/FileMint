import { useState } from 'react';
import { useFileMintStore } from '../store/useFileMintStore';
import { useBatchEscape } from './results/useBatchEscape';
import { DropPrompt } from './quickDrop/DropPrompt';
import { ExpressOptions } from './quickDrop/ExpressOptions';
import { ExpressQueue } from './quickDrop/ExpressQueue';
import { ExpressSummary } from './quickDrop/ExpressSummary';
import { ProgressDisplay } from './results/ProgressDisplay';

export const QuickDropScreen = ({ nativeDrag = false }: { nativeDrag?: boolean }) => {
  const count = useFileMintStore((state) => state.quickDropFiles.length);
  const running = useFileMintStore((state) => state.quickDropRunning);
  const summary = useFileMintStore((state) => state.quickDropLastSummary);
  const close = useFileMintStore((state) => state.closeQuickDropMode);
  const t = useFileMintStore((state) => state.t);
  const [dragging, setDragging] = useState(false);

  useBatchEscape(!running, close);

  return (
    <div className="fm-batch flex min-h-0 flex-1">
      <div
        className={`relative flex min-h-0 min-w-0 flex-1 flex-col ${!running && (dragging || nativeDrag) ? 'fm-express-over' : ''}`}
        onDragOver={(event) => {
          event.preventDefault();
          setDragging(true);
        }}
        onDragLeave={(event) => {
          if (!event.currentTarget.contains(event.relatedTarget as Node | null)) setDragging(false);
        }}
        onDrop={(event) => {
          // App receives the actual paths through the native Tauri listener.
          event.preventDefault();
          setDragging(false);
        }}
      >
        {running ? (
          <ProgressDisplay title={t.quickDropRunningLabel} fileCount={count} />
        ) : count > 0 ? (
          <ExpressQueue />
        ) : (
          <>
            <DropPrompt />
            {summary && <ExpressSummary summary={summary} />}
          </>
        )}
      </div>
      <ExpressOptions />
    </div>
  );
};
