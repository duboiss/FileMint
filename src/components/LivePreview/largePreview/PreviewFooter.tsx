import { FileText, Sliders } from '../../icons';
import { isLossyOutputFormat } from '../../../store/helpers';
import { useFileMintStore } from '../../../store/useFileMintStore';
import { profileName } from '../previewDetails';

function PdfProfiles() {
  const { t, pdfOptions, setPdfOptions } = useFileMintStore();
  return (
    <>
      <span className="fm-preview-control-label"><FileText aria-hidden="true" />{t.pdfProfileSelected}</span>
      <div className="fm-preview-choices">
        {(['Readable', 'Balanced', 'Compact'] as const).map((profile) => (
          <button
            key={profile} type="button" aria-pressed={pdfOptions.profile === profile && !pdfOptions.target_size_kb}
            onClick={() => setPdfOptions({ profile, target_size_kb: null })}
          >
            {profileName(profile, t)}
          </button>
        ))}
      </div>
      <span className="truncate text-(--fm-muted)" title={t.pdfExplanation}>{t.pdfExplanation}</span>
    </>
  );
}

function ImageQuality({ targetSize }: { targetSize: string | null }) {
  const { t, imageOptions, setImageOptions } = useFileMintStore();
  const isLossyFormat = isLossyOutputFormat(imageOptions.format);
  if (!isLossyFormat && imageOptions.compress === false) {
    return (
      <>
        <span>{t.noCompression}</span>
        <button
          type="button"
          className="fm-preview-enable"
          onClick={() => setImageOptions({
            compress: true,
            quality: imageOptions.quality >= 100 ? 82 : imageOptions.quality,
            ...(imageOptions.lossless && imageOptions.quality >= 100 ? { lossless: false } : {}),
          })}
        >
          {t.enableCompression}
        </button>
      </>
    );
  }
  if (targetSize) {
    return <span>{t.compressionModeTargetSize} ≤ {targetSize}</span>;
  }
  if (imageOptions.lossless) {
    return (
      <>
        <span>{t.lossless}</span>
        <button type="button" className="fm-preview-enable" onClick={() => setImageOptions({ lossless: false })}>
          {t.compressionModeQuality}
        </button>
      </>
    );
  }

  const levels = [[50, t.qualityLight], [75, t.qualityBalanced], [100, t.qualityMax]] as const;
  return (
    <>
      <span className="fm-preview-control-label"><Sliders aria-hidden="true" />{t.tagQuality}</span>
      <div className="fm-preview-choices">
        {levels.map(([quality, label]) => (
          <button key={quality} type="button" aria-pressed={imageOptions.quality === quality}
            title={`${label} · ${quality}%`} onClick={() => setImageOptions({ quality })}>
            {label} <span>{quality}</span>
          </button>
        ))}
      </div>
      <label className="fm-preview-quality">
        <input
          type="range" aria-label={t.compressionLevel} min="10" max="100" step="1"
          value={imageOptions.quality} onChange={(event) => setImageOptions({ quality: event.target.valueAsNumber })}
        />
        <b>{imageOptions.quality}%</b>
      </label>
      {imageOptions.format === 'Webp' && (
        <label className="flex items-center gap-2 cursor-pointer">
          <input type="checkbox" checked={imageOptions.lossless}
            onChange={(event) => setImageOptions({ lossless: event.target.checked })} />
          {t.lossless}
        </label>
      )}
    </>
  );
}

export function PreviewFooter({ isPdf, targetSize }: { isPdf: boolean; targetSize: string | null }) {
  const { t, imageOptions } = useFileMintStore();
  const isLossyFormat = isLossyOutputFormat(imageOptions.format);
  const adjustable = !isPdf && (isLossyFormat || imageOptions.compress !== false) && !targetSize && !imageOptions.lossless;

  return (
    <>
      <div className="fm-preview-settings">
        {isPdf ? <PdfProfiles /> : <ImageQuality targetSize={targetSize} />}
      </div>
      <div className="fm-preview-shortcuts">
        <b>{t.shortcuts}</b>
        <span><kbd>Esc</kbd>{t.shortcutEsc}</span>
        <span><kbd>+</kbd><kbd>−</kbd>{t.shortcutZoom}</span>
        {adjustable && <span><kbd>[</kbd><kbd>]</kbd>{t.tagQuality}</span>}
        <span><kbd>0</kbd>{t.shortcutReset}</span>
        <span><kbd>L</kbd>{t.loupeTitle}</span>
        <span><kbd>{t.spaceKey}</kbd>200% / 400%</span>
        <span className="ml-auto" title={t.privacyBadge}>{t.privacyBadgeShort}</span>
      </div>
    </>
  );
}
