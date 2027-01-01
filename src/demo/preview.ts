import type { FileItem, ImageTransformOptions, PreviewResult } from '../types';

export function estimateDemoImage(
  activeFile: FileItem,
  imageOptions: ImageTransformOptions
): PreviewResult {
  const isRotated = (imageOptions.rotation || 0) % 180 !== 0;
  const rawW = activeFile.width || 1920;
  const rawH = activeFile.height || 1080;
  const origW = isRotated ? rawH : rawW;
  const origH = isRotated ? rawW : rawH;

  let targetW = origW;
  let targetH = origH;

  if (imageOptions.resize_mode.Percentage?.percent) {
    const p = imageOptions.resize_mode.Percentage.percent / 100;
    targetW = Math.max(1, Math.round(origW * p));
    targetH = Math.max(1, Math.round(origH * p));
  } else if (imageOptions.resize_mode.MaxBounds) {
    const maxW = Math.min(16384, Math.max(1, imageOptions.resize_mode.MaxBounds.max_width || 1920));
    const maxH = Math.min(16384, Math.max(1, imageOptions.resize_mode.MaxBounds.max_height || 1080));
    const factorW = maxW / origW;
    const factorH = maxH / origH;
    const factor = Math.min(factorW, factorH);
    if (!imageOptions.do_not_upscale || factor < 1.0) {
      targetW = Math.min(16384, Math.max(1, Math.round(origW * factor)));
      targetH = Math.min(16384, Math.max(1, Math.round(origH * factor)));
    }
  } else if (imageOptions.resize_mode.Exact) {
    targetW = Math.min(16384, Math.max(1, imageOptions.resize_mode.Exact.width || origW));
    targetH = Math.min(16384, Math.max(1, imageOptions.resize_mode.Exact.height || origH));
  }

  const isCompressionDisabled = imageOptions.compress === false;

  let estimatedBytes: number;
  let savedPercentage: number;

  if (imageOptions.target_size_kb && imageOptions.target_size_kb > 0 && !isCompressionDisabled) {
    const targetBytes = imageOptions.target_size_kb * 1024;
    estimatedBytes = Math.min(activeFile.sizeBytes, targetBytes);
    savedPercentage = activeFile.sizeBytes > 0
      ? Math.max(0, Math.round(((activeFile.sizeBytes - estimatedBytes) / activeFile.sizeBytes) * 100))
      : 0;
  } else if (!isCompressionDisabled) {
    const scale = Math.sqrt(targetW * targetH / (origW * origH));
    estimatedBytes = Math.round(activeFile.sizeBytes * Math.min(1, scale * (imageOptions.quality / 115)));
    savedPercentage = Math.round((1 - estimatedBytes / activeFile.sizeBytes) * 100);
  } else {
    estimatedBytes = activeFile.sizeBytes;
    savedPercentage = 0;
  }
  const isJpegWithAlpha = imageOptions.format === 'Jpeg' && activeFile.format === 'PNG';

  return {
    data_url: activeFile.path,
    original_data_url: activeFile.path,
    original_width: origW,
    original_height: origH,
    new_width: targetW,
    new_height: targetH,
    original_bytes: activeFile.sizeBytes,
    estimated_bytes: estimatedBytes,
    saved_percentage: savedPercentage,
    transparency_loss_warning: isJpegWithAlpha,
  };
}

export async function generateDemoPreview(
  activeFile: FileItem,
  imageOptions: ImageTransformOptions
): Promise<PreviewResult> {
  const preview = estimateDemoImage(activeFile, imageOptions);
  const { new_width: targetW, new_height: targetH } = preview;
  const isRotated = (imageOptions.rotation || 0) % 180 !== 0;
  let dataUrl = activeFile.path;
  if (typeof Image !== 'undefined' && typeof Image.prototype.decode === 'function') {
    const image = new Image();
    image.src = activeFile.path;
    await image.decode();
    const canvas = document.createElement('canvas');
    const scale = Math.min(1, 1152 / Math.max(targetW, targetH));
    canvas.width = Math.max(1, Math.round(targetW * scale));
    canvas.height = Math.max(1, Math.round(targetH * scale));
    const ctx = canvas.getContext('2d');
    if (ctx) {
      const filters = {
        grayscale: 'grayscale(1)', sepia: 'sepia(1)', invert: 'invert(1)',
        binarize: 'grayscale(1) contrast(50)', none: 'none',
      };
      ctx.filter = filters[imageOptions.color_filter || (imageOptions.grayscale ? 'grayscale' : 'none')];
      ctx.translate(canvas.width / 2, canvas.height / 2);
      ctx.scale(imageOptions.flip_horizontal ? -1 : 1, imageOptions.flip_vertical ? -1 : 1);
      ctx.rotate((imageOptions.rotation || 0) * Math.PI / 180);
      const w = isRotated ? canvas.height : canvas.width;
      const h = isRotated ? canvas.width : canvas.height;
      ctx.drawImage(image, -w / 2, -h / 2, w, h);
      dataUrl = canvas.toDataURL('image/webp', imageOptions.quality / 100);
    }
  }

  return { ...preview, data_url: dataUrl };
}
