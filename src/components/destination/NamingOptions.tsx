import { useFileMintStore } from '../../store/useFileMintStore';
import { formatPreviewName } from '../../utils/formatPreviewName';

export function NamingOptions() {
  const {
    files, activePreviewIndex, pdfToolMode, pdfToImageOptions, activePdfTotalPages, imageOptions,
    pdfOptions, videoOptions, preview, language, destinationConfig, setDestinationConfig, t,
  } = useFileMintStore();
  const sample = files[activePreviewIndex];
  const pdf = sample?.fileType === 'pdf';
  const video = sample?.fileType === 'video';
  const batch = files.filter((file) => file.fileType === sample?.fileType);
  const hasIndex = batch.length > 1;
  const pattern = destinationConfig.naming_pattern ?? '{nom}';
  const setPattern = (value: string) => setDestinationConfig({ naming_pattern: value });
  const presets = [
    '{nom}', ...(pdf || video ? ['{nom}_{profil}', '{nom}_opt'] : ['{nom}_{largeur}x{hauteur}', '{nom}_q{qualite}']),
    hasIndex ? '{date}_{nom}_{index}' : '{date}_{nom}',
  ];
  const tags = new Map([['{nom}', t.tagOriginalName]]);
  if (sample?.fileType === 'image') {
    tags.set('{largeur}', t.tagWidth).set('{hauteur}', t.tagHeight)
      .set('{qualite}', t.tagQuality).set('{format}', t.tagFormat);
  }
  if (pdf || video) tags.set('{profil}', video ? t.videoProfileLabel : t.tagPdfProfile);
  tags.set('{date}', t.tagDate);
  if (hasIndex) tags.set('{index}', t.tagIndex);

  const first = '1'.padStart(Math.max(2, String(activePdfTotalPages).length), '0');
  const filename = pdf && pdfToolMode === 'to_image'
    ? `${sample.name.replace(/\.pdf$/i, '')}_page_${first}.${pdfToImageOptions.format}`
    : formatPreviewName(pattern, sample, imageOptions, pdfOptions, preview, batch.indexOf(sample) + 1, language, videoOptions);

  return (
    <fieldset className="mt-6 space-y-3">
      <legend className="mb-3 font-semibold">{t.namingPatternTitle}</legend>
      <input
        className="w-full"
        aria-label={t.namingPatternTitle}
        value={pattern}
        placeholder={pdf ? t.namingPatternPdfPlaceholder : t.namingPatternPlaceholder}
        onChange={(e) => setPattern(e.target.value)}
      />
      <div className="fm-naming-chips">
        {presets.map((value) => (
          <button key={value} aria-pressed={pattern === value} onClick={() => setPattern(value)}>
            {value}
          </button>
        ))}
      </div>
      <div className="fm-naming-chips">
        <span className="text-(--fm-sub)">{t.namingVariablesLabel}</span>
        {Array.from(tags, ([tag, label]) => (
          <button key={tag} title={label} onClick={() => setPattern(pattern + tag)}>+ {tag}</button>
        ))}
      </div>
      <p className="flex justify-between gap-4 rounded-xl bg-(--fm-bg) p-3 text-(--fm-sub)">
        <span className="shrink-0">{t.namingPatternPreview}</span>
        <b className="truncate text-(--fm-accent)" title={filename}>{filename}</b>
      </p>
    </fieldset>
  );
}
