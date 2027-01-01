import { useFileMintStore } from '../store/useFileMintStore';
import { ProgressDisplay } from './results/ProgressDisplay';

export const BatchProgress = () => {
  const title = useFileMintStore((state) => state.t.processingTitle);
  const count = useFileMintStore((state) => state.files.length);
  const cancel = useFileMintStore((state) => state.cancelBatch);

  return (
    <div className="fm-batch flex min-h-0 flex-1">
      <ProgressDisplay title={title} fileCount={count} onCancel={() => cancel()} />
    </div>
  );
};
