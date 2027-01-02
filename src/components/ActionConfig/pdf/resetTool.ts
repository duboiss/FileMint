import { useFileMintStore } from '../../../store/useFileMintStore';

export function resetPdfTool() {
  const state = useFileMintStore.getState();
  const defaults = useFileMintStore.getInitialState();
  state.setPdfOutputName(state.pdfToolMode, undefined);
  switch (state.pdfToolMode) {
    case 'compress':
      state.setPdfOptions({ ...defaults.pdfOptions, target_size_kb: null });
      break;
    case 'merge':
      state.setPdfMergeOrder(state.files.filter((file) => file.fileType === 'pdf').map((file) => file.path));
      state.setPdfMergeOutputName(defaults.pdfMergeOutputName);
      break;
    case 'split':
      state.setPdfSplitAction(defaults.pdfSplitAction);
      state.selectAllPdfPages();
      break;
    case 'organize':
      state.resetPdfOrganizePages();
      break;
    case 'to_image':
      state.setPdfToImageOptions(defaults.pdfToImageOptions);
      state.selectAllPdfPages();
      break;
    case 'watermark':
      state.setWatermarkOptions({ ...defaults.watermarkOptions, text: state.defaultWatermarkText });
      break;
    case 'security':
      state.setPdfSecurityOptions({ ...defaults.pdfSecurityOptions, action: state.pdfSecurityOptions.action });
      break;
    case 'metadata':
      state.setPdfMetadataStripOptions(defaults.pdfMetadataStripOptions);
      break;
  }
}
