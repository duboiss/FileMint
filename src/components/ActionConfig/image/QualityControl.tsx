import { ChevronDown } from '../../icons';
import { useFileMintStore } from '../../../store/useFileMintStore';
import { Range } from '../RangeControl';
import { CompressTab } from './CompressTab';

interface QualityControlProps {
  expanded: boolean;
  onToggle: () => void;
}

export function QualityControl({ expanded, onToggle }: QualityControlProps) {
  const { imageOptions, setImageOptions, files, activePreviewIndex, preview, language, t } = useFileMintStore();
  const enabled = imageOptions.compress !== false;
  const activeFormat = (files[activePreviewIndex]?.format || '').toUpperCase();
  const isLosslessFormat =
    imageOptions.format === 'Png' ||
    (imageOptions.format === 'Original' && activeFormat === 'PNG') ||
    (imageOptions.format === 'Webp' && imageOptions.lossless);
  const autoQuality = !enabled && !isLosslessFormat ? preview?.effective_quality ?? null : null;
  const target = enabled && imageOptions.target_size_kb;
  const targetLabel = target && (target < 1024
    ? `${target} ${t.kbUnit}`
    : `${(target / 1024).toLocaleString(language, { maximumFractionDigits: 2 })} ${t.mbUnit}`);

  return (
    <div className="fm-config-quality">
      <button
        type="button"
        data-section="compress"
        className="fm-config-disclosure"
        aria-expanded={expanded}
        aria-controls="image-compression-options"
        title={autoQuality !== null ? t.noCompressionDesc : t.configCompressionOptions}
        onClick={onToggle}
      >
        {target ? t.compressionModeTargetSize : t.tabCompress}
        <ChevronDown className="fm-chevron" size={13} aria-hidden="true" />
        <span className="fm-value ml-auto">
          {targetLabel || (!enabled
            ? (autoQuality !== null
              ? `${t.sourceQualityShort} · ~${autoQuality}%`
              : (!isLosslessFormat && imageOptions.format !== 'Original' ? t.noCompressionBadge : t.noCompression))
            : isLosslessFormat ? t.losslessShort : (
              <>{imageOptions.quality}<span className="text-(--fm-sub)">%</span></>
            ))}
        </span>
      </button>
      {enabled && !target && !isLosslessFormat && (
        <Range
          label={t.tabCompress}
          value={imageOptions.quality}
          onChange={(quality) => setImageOptions({ quality, compress: true, lossless: false, target_size_kb: null })}
          showTicks
        />
      )}
      <div id="image-compression-options" hidden={!expanded}>
        {expanded && <CompressTab />}
      </div>
    </div>
  );
}
