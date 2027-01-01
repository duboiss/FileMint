import type { FileItem, ImageTransformOptions, PdfCompressionOptions, PreviewResult, VideoCompressionOptions } from '../types';

export const formatPreviewName = (
  pattern: string,
  sampleFile: FileItem | undefined,
  imageOptions: ImageTransformOptions,
  pdfOptions: PdfCompressionOptions,
  preview: PreviewResult | null,
  index: number = 1,
  language: string = 'fr',
  video?: Pick<VideoCompressionOptions, 'output_format' | 'profile'>
): string => {
  const isPdf = sampleFile?.fileType === 'pdf';
  const isVideo = sampleFile?.fileType === 'video';
  const stem = sampleFile?.name.replace(/\.[^/.]+$/, '') ?? 'Photo-2026';
  const imageFormat = imageOptions.format === 'Original' ? sampleFile?.format ?? 'webp' : imageOptions.format;
  const ext = isPdf ? 'pdf'
    : isVideo ? (video?.output_format === 'webm_vp9' ? 'webm' : 'mp4')
    : sampleFile ? imageFormat.toLowerCase().replace(/^jpeg$/, 'jpg') : 'webp';

  const now = new Date();
  const dateStr = now.toISOString().slice(0, 10);
  const yearStr = String(now.getFullYear());
  const monthStr = String(now.getMonth() + 1).padStart(2, '0');
  const dayStr = String(now.getDate()).padStart(2, '0');

  let res = pattern || '{nom}';

  if (isPdf || isVideo) {
    // Documents and video use a profile instead of image dimensions and quality.
    res = res.replace(/_?\{largeur\}x\{hauteur\}/g, '');
    res = res.replace(/_?\{width\}x\{height\}/g, '');
    res = res.replace(/_?\{largeur\}/g, '');
    res = res.replace(/_?\{hauteur\}/g, '');
    res = res.replace(/_?\{width\}/g, '');
    res = res.replace(/_?\{height\}/g, '');
    res = res.replace(/_?q\{qualite\}/g, '');
    res = res.replace(/_?q\{quality\}/g, '');
    res = res.replace(/_?\{qualite\}/g, '');
    res = res.replace(/_?\{quality\}/g, '');
    res = res.replace(/_?\{format\}/g, '');
    res = res.replace(/_?\{ext\}/g, '');

    const profileSlug = pdfOptions.profile === 'Readable'
      ? (language === 'fr' ? 'lisible' : language === 'es' ? 'legible' : language === 'de' ? 'lesbar' : 'readable')
      : pdfOptions.profile === 'Balanced'
      ? (language === 'fr' ? 'equilibre' : language === 'es' ? 'equilibrado' : language === 'de' ? 'ausgewogen' : 'balanced')
      : 'compact';

    const profile = isVideo ? video?.profile ?? 'balanced' : profileSlug;
    res = res.split('{profil}').join(isVideo && profile === 'balanced' ? 'equilibre' : profile);
    res = res.split('{profile}').join(profile);
  } else {
    // Clean up PDF-specific placeholders for images
    res = res.replace(/_?\{profil\}/g, '');
    res = res.replace(/_?\{profile\}/g, '');

    const w = preview ? preview.new_width : sampleFile?.width || 1920;
    const h = preview ? preview.new_height : sampleFile?.height || 1080;
    const q = imageOptions.quality || 80;

    res = res.split('{largeur}').join(String(w));
    res = res.split('{width}').join(String(w));
    res = res.split('{w}').join(String(w));
    res = res.split('{hauteur}').join(String(h));
    res = res.split('{height}').join(String(h));
    res = res.split('{h}').join(String(h));
    res = res.split('{qualite}').join(String(q));
    res = res.split('{qualité}').join(String(q));
    res = res.split('{quality}').join(String(q));
    res = res.split('{q}').join(String(q));
  }

  const index_2 = String(index).padStart(2, '0');
  const index_3 = String(index).padStart(3, '0');

  const replacements: [string, string][] = [
    ['{nom}', stem],
    ['{name}', stem],
    ['{index3}', index_3],
    ['{compteur3}', index_3],
    ['{index}', index_2],
    ['{compteur}', index_2],
    ['{count}', index_2],
    ['{i}', String(index)],
    ['{date}', dateStr],
    ['{annee}', yearStr],
    ['{année}', yearStr],
    ['{year}', yearStr],
    ['{mois}', monthStr],
    ['{month}', monthStr],
    ['{jour}', dayStr],
    ['{day}', dayStr],
    ['{format}', ext],
    ['{ext}', ext],
  ];

  for (const [key, val] of replacements) {
    res = res.split(key).join(val);
  }

  // Sanitize forbidden filename characters and clean adjacent separators
  res = res.replace(/[/\\:*?"<>|]/g, '_');
  res = res.replace(/__+/g, '_').replace(/--+/g, '-').replace(/^[-_.]+|[-_.]+$/g, '').trim();
  if (!res) res = stem;

  return `${res}.${ext}`;
};
