import { hasActiveImageChanges, type FileMintState } from '../../store/useFileMintStore';
import { hasVideoEncoder } from '../../store/videoFormats';

interface ExportAction {
  label: string;
  enabled: boolean;
  disabledReason?: string;
  run: () => unknown;
  confirmOverwrite?: boolean;
}

export function isPdfCompressionImpossible(
  state: Pick<FileMintState, 'files' | 'activePreviewIndex' | 'pdfToolMode' | 'pdfOptions' | 'preview' | 'previewLoading'>,
): boolean {
  const active = state.files[state.activePreviewIndex];
  if (!active || active.fileType !== 'pdf' || state.pdfToolMode !== 'compress') return false;
  if (!state.pdfOptions.optimize_structure && !state.pdfOptions.recompress_images) return true;
  const pdfCount = state.files.filter((file) => file.fileType === 'pdf').length;
  if (pdfCount !== 1 || state.previewLoading || !state.preview) return false;
  return (
    state.preview.original_bytes === active.sizeBytes &&
    state.preview.estimated_bytes >= state.preview.original_bytes
  );
}

function pdfAction(state: FileMintState): ExportAction | null {
  const {
    t, files, pdfToolMode, pdfSplitAction, selectedPdfPages, activePdfTotalPages,
    pdfSecurityOptions, pdfToImageOptions, pdfOrganizePages, watermarkOptions,
  } = state;
  const count = selectedPdfPages.length;
  const pages = (n: number) => `${n} ${n === 1 ? t.pageWord : t.pagesWord}`;
  switch (pdfToolMode) {
    case 'merge': {
      const n = files.filter((file) => file.fileType === 'pdf').length;
      return { label: `${t.pdfMergeButton} (${n})`, enabled: n >= 2, run: state.executePdfMerge };
    }
    case 'split':
      return pdfSplitAction === 'single_pdf'
        ? { label: `${t.pdfExtractButton} (${pages(count)})`, enabled: count > 0, run: state.executePdfSplit }
        : { label: `${t.pdfSplitAllButton} (${activePdfTotalPages} ${t.filesWord})`,
            enabled: activePdfTotalPages > 0, run: state.executePdfSplit };
    case 'organize': {
      const n = pdfOrganizePages.filter((page) => !page.deleted).length;
      return { label: `${t.pdfOrganizeButton} (${pages(n)})`, enabled: n > 0, run: state.executePdfOrganize };
    }
    case 'metadata':
      return { label: t.pdfMetadataStripButton, enabled: true, run: state.executePdfMetadataStrip };
    case 'security': {
      const { action, password, confirmPassword } = pdfSecurityOptions;
      const protect = action === 'protect';
      return {
        label: protect ? t.pdfSecurityProtectButton : t.pdfSecurityUnlockButton,
        enabled: Boolean(password && (!protect || password === confirmPassword)),
        run: state.executePdfSecurity,
      };
    }
    case 'watermark':
      return { label: t.watermarkApplyButton, enabled: !!watermarkOptions.text.trim(), run: state.executePdfWatermark };
    case 'to_image':
      return {
        label: `${t.pdfToImageButton} ${pdfToImageOptions.format.toUpperCase()} (${pages(count)})`,
        enabled: count > 0,
        run: state.executePdfToImage,
      };
    default:
      return null;
  }
}

export function exportAction(state: FileMintState): ExportAction {
  const { t, files, activePreviewIndex, activeImageTab, imageOptions, destinationConfig } = state;
  const type = files[activePreviewIndex]?.fileType;
  const batch = files.filter((file) => file.fileType === type);
  if (type === 'pdf') {
    const action = pdfAction(state);
    // Dedicated document tools use the foreground progress screen.
    if (action) return { ...action, enabled: action.enabled && !state.batchRunning };
  } else if (type === 'image' && activeImageTab === 'to_pdf') {
    const count = state.imagesToPdfScope === 'current'
      ? 1
      : batch.filter((file) => !state.imagesToPdfExcluded.includes(file.path)).length;
    return {
      label: `${t.imagesToPdfButton} (${count})`,
      enabled: count > 0 && !state.batchRunning,
      run: state.executeImagesToPdf,
    };
  }

  const image = type === 'image';
  const pdfNoGain = type === 'pdf' && isPdfCompressionImpossible(state);
  const enabled = image ? hasActiveImageChanges(imageOptions, batch)
    : type === 'video' ? Boolean(state.ffmpegStatus?.available)
      && hasVideoEncoder(state.ffmpegStatus, state.videoOptions.output_format)
    : type === 'pdf' && !pdfNoGain;
  const disabledReason = pdfNoGain ? t.pdfAlreadyOptimal : undefined;
  const label = batch.length === 1
    ? (image ? t.exportImage : t.exportFile)
    : (image ? t.exportImages : t.exportFiles).replace('{count}', String(batch.length));
  const pattern = destinationConfig.naming_pattern?.trim();
  const confirmOverwrite = destinationConfig.mode === 'SameAsOriginal'
    && !destinationConfig.custom_suffix?.trim() && (!pattern || pattern === '{nom}');

  return {
    label, enabled, disabledReason, confirmOverwrite,
    run: () => state.startBatch({ overwrite: confirmOverwrite }),
  };
}
