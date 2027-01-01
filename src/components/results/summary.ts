import { invoke } from '@tauri-apps/api/core';
import type { TranslationDictionary } from '../../i18n/types';
import type { BatchSummary, ItemSummary } from '../../types';

export const hasMultipleOutputFolders = (items: Pick<ItemSummary, 'output_path'>[]): boolean => {
  const dirs = new Set<string>();
  for (const item of items) {
    if (!item.output_path) continue;
    const normalized = item.output_path.replace(/\\/g, '/');
    const lastSlash = normalized.lastIndexOf('/');
    const dir = lastSlash >= 0 ? normalized.slice(0, lastSlash) : '.';
    const windows = /^[a-z]:\//i.test(normalized) || normalized.startsWith('//');
    dirs.add(windows ? dir.toLowerCase() : dir);
    if (dirs.size > 1) return true;
  }
  return false;
};

export const firstOutput = (summary: BatchSummary) => {
  if (!summary.success_count) return undefined;
  return summary.items.find((item) => item.success && item.output_path)?.output_path;
};

export const revealOutput = (path: string) => {
  invoke('open_path_in_explorer', { path }).catch((error) =>
    console.warn('Could not open folder in explorer:', error)
  );
};

export const resultTitle = (summary: BatchSummary, t: TranslationDictionary) => {
  if (summary.cancelled) return t.batchCancelled;
  if (!summary.success_count) return t.batchFailed;
  if (summary.failure_count) return t.batchPartial;
  return t.batchExported;
};

export const resultSubtitle = (summary: BatchSummary, t: TranslationDictionary) => {
  const count = summary.success_count;
  if (count === 0) return '';
  switch (summary.operation) {
    case 'pdf_to_image':
      return `${count} ${t.pdfToImageResultSubtitle}`;
    case 'watermark':
      return `${count} ${t.watermarkResultSubtitle}`;
    case 'images_to_pdf':
      return `${count} ${t.imagesToPdfResultSubtitle}`;
    case 'pdf_security':
      return summary.items[0]?.file_name.includes('_deverrouille')
        ? t.pdfSecurityResultUnlocked
        : t.pdfSecurityResultProtected;
    case 'pdf_organize':
      return `${count} ${t.pdfOrganizeResultSubtitle}`;
    case 'pdf_metadata':
      return t.pdfMetadataResultSubtitle;
    default:
      return `${count} ${count === 1 ? t.lifetimePillFilesSingle : t.lifetimePillFiles}`;
  }
};
