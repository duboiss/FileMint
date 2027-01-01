import { isLossyOutputFormat } from '../../../store/helpers';
import { useFileMintStore } from '../../../store/useFileMintStore';
import { CheckOption, Segments } from '../Controls';
import { TargetSize } from '../TargetSize';

export function CompressTab() {
  const { imageOptions, setImageOptions, files, activePreviewIndex, t } = useFileMintStore();
  const { quality, target_size_kb: target, compress, lossless } = imageOptions;
  const isLossyFormat = isLossyOutputFormat(imageOptions.format);
  const enabled = isLossyFormat || compress !== false;
  const activeFormat = (files[activePreviewIndex]?.format || '').toUpperCase();
  const isPng =
    imageOptions.format === 'Png' ||
    (imageOptions.format === 'Original' && activeFormat === 'PNG');
  const isWebpTarget =
    imageOptions.format === 'Webp' ||
    (imageOptions.format === 'Original' && activeFormat === 'WEBP');
  const isLosslessFormat = isPng || (isWebpTarget && lossless);

  return (
    <div className="mt-3 space-y-3.5">
      {!isLossyFormat && (
        <div className="flex items-center gap-3">
          <div className="min-w-0 flex-1">
            <span id="image-compression-label" className="fm-label">{t.enableCompression}</span>
            <p className="fm-note mt-1">{enabled ? t.enableCompressionDesc : t.noCompressionDesc}</p>
          </div>
          <button
            type="button"
            role="switch"
            aria-labelledby="image-compression-label"
            aria-checked={enabled}
            className="inline-flex h-6 w-10 shrink-0 items-center rounded-full bg-(--fm-hover) p-1 aria-checked:bg-(--fm-accent)"
            onClick={() => {
              // Re-enabling from preset_none at 100 would inflate JPEGs above the default cap
              // and keep WebP stuck in lossless mode if lossless was carried over.
              if (enabled) setImageOptions({ compress: false });
              else {
                setImageOptions({
                  compress: true,
                  quality: quality >= 100 ? 82 : quality,
                  ...(lossless && quality >= 100 ? { lossless: false } : {}),
                });
              }
            }}
          >
            <span className={`size-4 rounded-full transition-transform ${enabled ? 'translate-x-4 bg-(--fm-ink)' : 'bg-(--fm-sub)'}`} />
          </button>
        </div>
      )}

      {enabled && (
        <>
          <Segments
            label={t.configCompressionOptions}
            value={target ? 'target' : 'quality'}
            options={[
              { value: 'quality', label: t.compressionModeQuality },
              { value: 'target', label: t.compressionModeTargetSize },
            ]}
            onChange={(mode) => setImageOptions({ target_size_kb: mode === 'target' ? target || 500 : null })}
          />
          {target ? (
            <TargetSize mode="image" value={target} onChange={(target_size_kb) => setImageOptions({ target_size_kb })} />
          ) : isLosslessFormat ? (
            <p className="fm-note">{t.losslessDesc}</p>
          ) : (
            <div className="grid grid-cols-4 gap-1" role="group" aria-label={t.encodingQuality}>
              {[
                { value: 10, label: '10' },
                { value: 50, label: t.qualityLight },
                { value: 75, label: t.qualityBalanced },
                { value: 100, label: t.qualityMax },
              ].map(({ value, label }) => (
                <button
                  key={value}
                  type="button"
                  aria-pressed={quality === value}
                  className="fm-option tabular-nums"
                  title={label}
                  onClick={() => setImageOptions({ quality: value })}
                >
                  {value}%
                </button>
              ))}
            </div>
          )}
          {isWebpTarget && (
            <CheckOption label={t.lossless} help={t.losslessDesc} checked={lossless} onChange={(lossless) => setImageOptions({ lossless })} />
          )}
        </>
      )}
      <p className="fm-note">{t.compressionExplanationNote}</p>
    </div>
  );
}
