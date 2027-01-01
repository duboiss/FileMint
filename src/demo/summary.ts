import type { BatchSummary, FileItem, PdfCompressionOptions, ProgressEventPayload } from '../types';
import type { FileMintState, StoreSet } from '../store/types';
import { formatPreviewName } from '../utils/formatPreviewName';
import { estimateDemoImage } from './preview';

export function estimateDemoPdf(bytes: number, options: PdfCompressionOptions) {
  const ratio = { Readable: .75, Balanced: .55, Compact: .35 }[options.profile];
  return options.target_size_kb
    ? Math.min(bytes, options.target_size_kb * 1024)
    : Math.round(bytes * ratio);
}

export function demoSummary(state: FileMintState): BatchSummary {
  const { files, imageOptions, pdfOptions, destinationConfig, language } = state;
  const { mode, subfolder_name, naming_pattern } = destinationConfig;
  const folder = typeof mode === 'object' ? mode.Custom :
    mode === 'SameAsOriginal' ? '/demo' : `/demo/${subfolder_name || 'FileMint'}`;

  const items = files.map((file, index) => {
    const preview = file.fileType === 'image' ? estimateDemoImage(file, imageOptions) : null;
    const name = formatPreviewName(naming_pattern || '{nom}', file, imageOptions, pdfOptions, preview, index + 1, language);
    return {
      file_name: file.name,
      original_size: file.sizeBytes,
      final_size: preview?.estimated_bytes ?? estimateDemoPdf(file.sizeBytes, pdfOptions),
      success: true,
      error: null,
      output_path: `${folder}/${name}`,
    };
  });
  const before = items.reduce((sum, item) => sum + item.original_size, 0);
  const after = items.reduce((sum, item) => sum + item.final_size, 0);
  return {
    total_items: items.length, success_count: items.length, failure_count: 0,
    total_original_bytes: before, total_final_bytes: after,
    total_saved_bytes: before - after, items, cancelled: false,
  };
}

export async function runDemoBatch(
  state: FileMintState, files: FileItem[], set: StoreSet, isCurrent: () => boolean
) {
  const summary = demoSummary({ ...state, files });
  let saved = 0;
  for (const [index, file] of files.entries()) {
    await new Promise((resolve) => setTimeout(resolve, 200));
    if (!isCurrent()) return;
    saved += file.sizeBytes - summary.items[index].final_size;
    const progress: ProgressEventPayload = {
      current_index: index + 1, total_items: files.length, current_file: file.name,
      success: true, error_message: null, saved_bytes: saved, file_progress: 1,
    };
    set((state) => ({
      batchProgress: progress,
      fileProgressMap: { ...state.fileProgressMap, [file.name]: progress },
    }));
  }
  return summary;
}
