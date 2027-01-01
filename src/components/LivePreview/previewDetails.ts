import type { Language, TranslationDictionary } from '../../i18n/translations';
import { formatFileSize, hasActiveImageChanges, type FileMintState } from '../../store/useFileMintStore';
import type { FileItem, PdfProfile, PreviewResult } from '../../types';

export type PreviewMode = 'split' | 'sideBySide' | 'single';

export function profileName(profile: PdfProfile, t: TranslationDictionary) {
  return { Readable: t.profileReadable, Balanced: t.profileBalanced, Compact: t.profileCompact }[profile];
}

function displayFormat(format: string) {
  const name = format.toUpperCase();
  if (name === 'WEBP') return 'WebP';
  return name === 'JPG' ? 'JPEG' : name;
}

function sizeLabel(bytes: number, language: Language) {
  const size = formatFileSize(bytes, language);
  return language === 'en' ? size : size.replace('.', ',');
}

function dimensions(width: number | undefined, height: number | undefined, language: Language) {
  if (!width || !height) return '';
  return `${width.toLocaleString(language)} × ${height.toLocaleString(language)} px`;
}

type PreviewSettings = Pick<FileMintState, 'imageOptions' | 'pdfOptions' | 'pdfToolMode' | 'language' | 't'>;

export function previewDetails(
  file: FileItem,
  preview: PreviewResult | null,
  { imageOptions, pdfOptions, pdfToolMode, language, t }: PreviewSettings,
) {
  const isPdf = file.fileType === 'pdf';
  // A PDF estimate uses the original page. Only compare distinct rasters.
  const canCompare = isPdf
    ? Boolean(preview?.original_data_url && preview.original_data_url !== preview.data_url)
    : hasActiveImageChanges(imageOptions, file);
  const pdfCompression = isPdf && pdfToolMode === 'compress';
  const target = isPdf
    ? pdfCompression && pdfOptions.target_size_kb
    : imageOptions.compress !== false && imageOptions.target_size_kb;
  const targetBytes = target && target > 0 ? target * 1024 : null;
  // Only an explicit PDF target can give an estimate before the engine responds.
  const estimate = preview?.estimated_bytes ??
    (pdfCompression && targetBytes ? Math.min(file.sizeBytes, targetBytes) : null);
  const showEstimate = isPdf ? pdfCompression : canCompare && (estimate !== file.sizeBytes || targetBytes !== null);
  const resultBytes = showEstimate && estimate !== null ? estimate : null;

  let delta: number | null = null;
  if (resultBytes !== null && file.sizeBytes > 0) {
    // The encoder reports zero savings for a larger output. Show the increase explicitly.
    const difference = (resultBytes - file.sizeBytes) / file.sizeBytes * 100;
    delta = difference > 0 ? Math.round(difference) : -Math.round(preview?.saved_percentage ?? -difference);
  }
  const change = delta !== null
    ? (delta / 100).toLocaleString(language, { style: 'percent', signDisplay: 'exceptZero' }).replace('-', '−')
    : null;

  const srcFmt = file.format.toUpperCase();
  const isSameJpeg =
    !isPdf &&
    (srcFmt === 'JPEG' || srcFmt === 'JPG') &&
    (imageOptions.format === 'Original' || imageOptions.format === 'Jpeg');
  const showReencodeHint =
    isSameJpeg &&
    imageOptions.compress === false &&
    canCompare &&
    delta !== null &&
    Math.abs(delta) >= 10;

  const larger = delta !== null && delta > 0;
  const hintText = showReencodeHint
    ? t.previewReencodeHint
    : larger
    ? t.previewLargerHint
    : null;

  return {
    file,
    preview,
    isPdf,
    canCompare,
    sourceSize: sizeLabel(file.sizeBytes, language),
    resultSize: resultBytes !== null ? sizeLabel(resultBytes, language) : null,
    change,
    smaller: delta !== null && delta < 0,
    larger,
    showReencodeHint,
    hintText,
    targetSize: targetBytes ? sizeLabel(targetBytes, language).replace(/[.,]0+ /, ' ') : null,
    sourceDimensions: isPdf ? '' : dimensions(
      file.width ?? preview?.original_width, file.height ?? preview?.original_height, language,
    ),
    resultDimensions: !isPdf && preview ? dimensions(preview.new_width, preview.new_height, language) : '',
    resultFormat: isPdf ? 'PDF' : displayFormat(imageOptions.format === 'Original' ? file.format : imageOptions.format),
    profile: pdfCompression ? profileName(pdfOptions.profile, t) : null,
    removeGps: imageOptions.metadata_policy !== 'KeepAll',
  };
}

export type PreviewDetails = ReturnType<typeof previewDetails>;
