import { lazy, Suspense, useEffect, useRef, useState } from 'react';
import { useFileMintStore } from '../../store/useFileMintStore';
import { PreviewStage } from './PreviewStage';
import { PreviewStatus } from './PreviewStatus';
import { PreviewToolbar } from './PreviewToolbar';
import { previewDetails, type PreviewDetails } from './previewDetails';
import { usePreviewControls } from './usePreviewControls';
import './preview.css';

const LargePreviewModal = lazy(() =>
  import('./LargePreviewModal').then((m) => ({ default: m.LargePreviewModal }))
);
const PdfPageGrid = lazy(() =>
  import('./PdfPageGrid').then((m) => ({ default: m.PdfPageGrid }))
);
const OrganizePageGrid = lazy(() =>
  import('./OrganizePageGrid').then((m) => ({ default: m.OrganizePageGrid }))
);
const WatermarkPreview = lazy(() =>
  import('./WatermarkPreview').then((m) => ({ default: m.WatermarkPreview }))
);

function StudioPreview({ details }: { details: PreviewDetails }) {
  const controls = usePreviewControls(details);
  const [expanded, setExpanded] = useState(false);
  const enlarge = () => setExpanded(true);

  return (
    <>
      <PreviewToolbar details={details} controls={controls} onToggleFullscreen={enlarge} />
      <PreviewStage details={details} controls={controls} onEnlarge={enlarge} />
      <PreviewStatus details={details} controls={controls} />
      {expanded && (
        <Suspense fallback={null}>
          <LargePreviewModal
            details={details} initialMode={controls.mode} onClose={() => setExpanded(false)}
          />
        </Suspense>
      )}
    </>
  );
}

export function SideBySidePreview() {
  const state = useFileMintStore();
  const { files, activePreviewIndex, preview, previewLoading, pdfToolMode, t } = state;
  const file = files[activePreviewIndex];
  const isPdf = file?.fileType === 'pdf';
  // While switching files, don't pair the previous preview with the new filename.
  const loadedPath = useRef<string>();
  useEffect(() => {
    if (!previewLoading) loadedPath.current = file?.path;
  }, [file?.path, previewLoading]);
  const current = previewLoading && loadedPath.current !== file?.path ? null : preview;

  return (
    <div className="fm-preview flex flex-1 min-h-0 min-w-0 flex-col">
      <Suspense fallback={<div className="m-auto text-xs text-(--fm-sub)">{t.previewLoading}</div>}>
        {!file ? (
          <div className="m-auto text-xs text-(--fm-sub)">{t.noFileSelected}</div>
        ) : isPdf && pdfToolMode === 'watermark' ? (
          <WatermarkPreview key={file.path} preview={current} />
        ) : isPdf && pdfToolMode === 'organize' ? (
          <OrganizePageGrid key={file.path} file={file} />
        ) : isPdf && (pdfToolMode === 'split' || pdfToolMode === 'to_image') ? (
          <PdfPageGrid key={file.path} file={file} />
        ) : (
          <StudioPreview details={previewDetails(file, current, state)} />
        )}
      </Suspense>
    </div>
  );
}
