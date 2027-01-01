import { useEffect, useRef } from 'react';
import { createPortal } from 'react-dom';
import { useFocusTrap } from '../../hooks/useFocusTrap';
import { useFileMintStore } from '../../store/useFileMintStore';
import { PreviewFooter } from './largePreview/PreviewFooter';
import { PreviewStage } from './PreviewStage';
import { PreviewStatus } from './PreviewStatus';
import { PreviewToolbar } from './PreviewToolbar';
import { usePreviewControls } from './usePreviewControls';
import type { PreviewDetails, PreviewMode } from './previewDetails';
import './largePreview/modal.css';

interface LargePreviewModalProps {
  details: PreviewDetails;
  initialMode: PreviewMode;
  onClose: () => void;
}

export function LargePreviewModal({ details, initialMode, onClose }: LargePreviewModalProps) {
  const dialogRef = useRef<HTMLDivElement>(null);
  useFocusTrap(dialogRef, true);
  const controls = usePreviewControls(details, true, initialMode);
  const { setLoupe, toggleLoupe, zoomBy, resetZoom } = controls;

  useEffect(() => {
    const handleKeyDown = (event: KeyboardEvent) => {
      if (event.defaultPrevented || event.altKey || event.metaKey || event.ctrlKey) return;
      const key = event.key.toLowerCase();
      if (key === 'escape') {
        onClose();
      } else if (key === 'l') {
        toggleLoupe();
      } else if ((key === ' ' || event.code === 'Space') && controls.loupe) {
        event.preventDefault();
        setLoupe(controls.loupe === 2 ? 4 : 2);
      } else if (key === '+' || key === '=' || key === '-') {
        zoomBy(key === '-' ? -0.25 : 0.25);
      } else if (key === '0' || key === 'r') {
        resetZoom();
      } else if ((key === '[' || key === ']') && !details.isPdf) {
        const { imageOptions, setImageOptions } = useFileMintStore.getState();
        if (imageOptions.compress === false || imageOptions.target_size_kb || imageOptions.lossless) return;
        const quality = Math.max(10, Math.min(100, imageOptions.quality + (key === '[' ? -5 : 5)));
        setImageOptions({ quality });
      }
    };
    window.addEventListener('keydown', handleKeyDown);
    return () => window.removeEventListener('keydown', handleKeyDown);
  }, [controls.loupe, details.isPdf, onClose, resetZoom, setLoupe, toggleLoupe, zoomBy]);

  return createPortal(
    <div className="fm-preview-backdrop" onClick={(event) => {
      if (event.target === event.currentTarget) onClose();
    }}>
      <div
        ref={dialogRef} tabIndex={-1} role="dialog" aria-modal="true"
        aria-labelledby="large-preview-modal-title" className="fm-preview fm-preview-modal"
      >
        <PreviewToolbar details={details} controls={controls} onToggleFullscreen={onClose} />
        <PreviewStage details={details} controls={controls} />
        <PreviewStatus details={details} controls={controls} />
        <PreviewFooter isPdf={details.isPdf} targetSize={details.targetSize} />
      </div>
    </div>,
    document.body,
  );
}
