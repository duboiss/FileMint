import type { Language, TranslationDictionary } from '../../../i18n/translations';
import type { ImageTransformOptions } from '../../../types';

export function dimensionSummary(
  { resize_mode: mode }: ImageTransformOptions,
  t: TranslationDictionary,
  language: Language
) {
  const format = new Intl.NumberFormat(language, { useGrouping: true });
  const dimensions = (width: number, height: number) =>
    `${format.format(width)} × ${format.format(height)}`;
  if (mode.MaxBounds) {
    const size = dimensions(mode.MaxBounds.max_width, mode.MaxBounds.max_height);
    return t.configMaxDimensions.replace('{size}', size);
  }
  if (mode.Exact) return dimensions(mode.Exact.width, mode.Exact.height);
  if (mode.Percentage) return `${mode.Percentage.percent} %`;
  return t.configOriginal;
}

export function transformSummary(options: ImageTransformOptions, t: TranslationDictionary) {
  const filter = options.color_filter || (options.grayscale ? 'grayscale' : 'none');
  const effects = {
    none: '',
    grayscale: t.bwSummary,
    sepia: t.sepiaSummary,
    invert: t.invertSummary,
    binarize: t.binarizeSummary,
  };

  return [
    options.rotation % 360 ? `${options.rotation % 360}°` : '',
    options.flip_horizontal || options.flip_vertical ? t.mirrorSummary : '',
    effects[filter],
  ].filter(Boolean).join(' · ');
}
