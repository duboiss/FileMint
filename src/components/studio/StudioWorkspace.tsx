import { lazy, Suspense } from 'react';
import { useFileMintStore } from '../../store/useFileMintStore';
import { Plus } from '../icons';
import { FileList } from '../FileList';
import { DestinationPicker } from '../DestinationPicker';

const ImageConfigPanel = lazy(() =>
  import('../ActionConfig/ImageConfigPanel').then((m) => ({ default: m.ImageConfigPanel }))
);
const PdfConfigPanel = lazy(() =>
  import('../ActionConfig/PdfConfigPanel').then((m) => ({ default: m.PdfConfigPanel }))
);
const VideoConfigPanel = lazy(() =>
  import('../ActionConfig/VideoConfigPanel').then((m) => ({ default: m.VideoConfigPanel }))
);
const VideoPreview = lazy(() =>
  import('../LivePreview/VideoPreview').then((m) => ({ default: m.VideoPreview }))
);
const SideBySidePreview = lazy(() =>
  import('../LivePreview/SideBySidePreview').then((m) => ({ default: m.SideBySidePreview }))
);

export function StudioWorkspace({ nativeDrag }: { nativeDrag: boolean }) {
  const dropTitle = useFileMintStore((state) => state.t.dropTitle);
  const type = useFileMintStore((state) => state.files[state.activePreviewIndex]?.fileType);
  const Panel = type === 'video' ? VideoConfigPanel : type === 'pdf' ? PdfConfigPanel : ImageConfigPanel;
  return (
    <div className="flex min-h-0 flex-1">
      {nativeDrag && (
        <div className="pointer-events-none absolute inset-3 z-30 flex items-center justify-center gap-3 rounded-2xl border-2 border-dashed border-(--fm-accent) bg-(--fm-bg)/80 font-display text-3xl font-semibold tracking-tight backdrop-blur-sm animate-fadeIn">
          <Plus size={28} className="text-(--fm-accent)" />{dropTitle}
        </div>
      )}
      <div className="flex min-h-0 min-w-0 flex-1 flex-col">
        <Suspense fallback={<div className="flex-1" />}>
          {type === 'video' ? <VideoPreview /> : <SideBySidePreview />}
        </Suspense>
        <FileList />
      </div>
      <aside className="fm-inspector">
        <div className="flex min-h-0 flex-1 flex-col">
          <Suspense fallback={null}>
            <Panel />
          </Suspense>
        </div>
        <DestinationPicker />
      </aside>
    </div>
  );
}
