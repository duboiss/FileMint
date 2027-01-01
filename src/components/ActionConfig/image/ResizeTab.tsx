import { ArrowRight } from '../../icons';
import { useFileMintStore } from '../../../store/useFileMintStore';
import type { ImageTransformOptions } from '../../../types';
import { CheckOption } from '../Controls';
import { RangeControl } from '../RangeControl';
import { changeDimension, clampDimension, estimateDimensions, fitBounds, MAX_DIMENSION, MIN_DIMENSION } from './helpers';
import type { Dimensions } from './helpers';

export function ResizeTab() {
  const { imageOptions, setImageOptions, files, activePreviewIndex, preview, t } = useFileMintStore();
  const file = files[activePreviewIndex];
  const rotated = (imageOptions.rotation || 0) % 180 !== 0;
  const rawWidth = file?.width || preview?.original_width || 0;
  const rawHeight = file?.height || preview?.original_height || 0;
  const base = rotated ? { width: rawHeight, height: rawWidth } : { width: rawWidth, height: rawHeight };
  const { Percentage, MaxBounds, Exact } = imageOptions.resize_mode;
  const estimated = estimateDimensions(imageOptions, base);
  const width = preview?.new_width ? clampDimension(preview.new_width) : estimated.width;
  const height = preview?.new_height ? clampDimension(preview.new_height) : estimated.height;
  const changed = base.width > 0 && base.height > 0 && (width !== base.width || height !== base.height);
  const bounds = base.width && base.height
    ? fitBounds(base, { width: 1920, height: 1920 }, true)
    : { width: 1920, height: 1080 };
  const current = MaxBounds ? { width: MaxBounds.max_width, height: MaxBounds.max_height } : Exact;
  const fallback = MaxBounds
    ? { width: Math.min(1920, base.width || 1920), height: Math.min(1080, base.height || 1080) }
    : { width: base.width || 1200, height: base.height || 800 };

  function update({ width, height }: Dimensions, maintain = imageOptions.maintain_aspect_ratio) {
    setImageOptions({
      maintain_aspect_ratio: maintain,
      resize_mode: MaxBounds
        ? { MaxBounds: { max_width: width, max_height: height } }
        : { Exact: { width, height } },
    });
  }

  function change(key: keyof Dimensions, rawValue: string) {
    if (!current) return;
    const value = rawValue === '' ? 0 : clampDimension(Math.trunc(Number(rawValue)));
    update(changeDimension(current, key, value, base, imageOptions.maintain_aspect_ratio));
  }

  function setRatio(maintain: boolean) {
    if (maintain && current && base.width && base.height) {
      update(changeDimension(current, 'width', current.width || base.width, base, true), true);
    } else {
      setImageOptions({ maintain_aspect_ratio: maintain });
    }
  }

  function scale(percent: number) {
    setImageOptions({ resize_mode: { Percentage: { percent } } });
  }

  const modes: Array<{ label: string; mode: ImageTransformOptions['resize_mode'] }> = [
    { label: t.resizeNone, mode: { None: null } },
    { label: t.resizePercentage, mode: { Percentage: { percent: 50 } } },
    { label: t.resizeMaxBounds, mode: { MaxBounds: { max_width: bounds.width, max_height: bounds.height } } },
    { label: t.resizeExact, mode: { Exact: { width: width || 1200, height: height || 800 } } },
  ];

  return (
    <div className="space-y-4">
      <fieldset className="grid grid-cols-2 gap-1.5">
        <legend className="fm-label mb-2">{t.resizeMode}</legend>
        {modes.map(({ label, mode }) => (
          <button
            key={label}
            type="button"
            className="fm-option"
            aria-pressed={Object.keys(mode)[0] in imageOptions.resize_mode}
            onClick={() => setImageOptions({ resize_mode: mode })}
          >
            {label}
          </button>
        ))}
      </fieldset>

      {width > 0 && height > 0 && (
        <div className="rounded-lg bg-(--fm-field) p-2.5">
          <span className="fm-note">{t.previewDimensions}</span>
          <div className="mt-1 flex flex-wrap items-center gap-1.5 text-[12px] tabular-nums">
            {changed && (
              <>
                <span>{base.width} × {base.height}</span>
                <ArrowRight size={13} className="text-(--fm-sub)" aria-hidden="true" />
              </>
            )}
            <strong className="text-(--fm-accent)">{width} × {height} px</strong>
            {changed && <span className="ml-auto">{Math.round(width / base.width * 100)}%</span>}
          </div>
        </div>
      )}

      {Percentage && (
        <div>
          <RangeControl label={t.targetPercentage} step={5} value={Percentage.percent} onChange={scale} />
          <div className="flex justify-between text-[11px] tabular-nums">
            {[10, 25, 50, 75, 100].map((value) => (
              <button
                type="button"
                key={value}
                onClick={() => scale(value)}
                aria-pressed={value === Percentage.percent}
                className="min-h-6 rounded px-1 text-(--fm-sub) hover:bg-(--fm-hover) aria-pressed:text-(--fm-accent)"
              >
                {value}%
              </button>
            ))}
          </div>
        </div>
      )}

      {current && (
        <fieldset>
          <legend className="fm-label mb-2">{MaxBounds ? t.maxDimensions : t.exactDimensions}</legend>
          <div className="grid grid-cols-2 items-end gap-3">
            {(['width', 'height'] as const).map((key) => (
              <label key={key} className="text-xs text-(--fm-sub)">
                {key === 'width' ? (MaxBounds ? t.maxWidth : t.width) : (MaxBounds ? t.maxHeight : t.height)}
                <input
                  type="number"
                  className="fm-input mt-1 tabular-nums"
                  min={MIN_DIMENSION}
                  max={MAX_DIMENSION}
                  value={current[key] || ''}
                  onChange={(event) => change(key, event.target.value)}
                  onBlur={() => { if (!current[key]) change(key, String(fallback[key])); }}
                />
              </label>
            ))}
          </div>
          <p className="fm-note mt-1">{t.pixelLimitHint}</p>
        </fieldset>
      )}

      <div className="fm-section space-y-3">
        <CheckOption label={t.maintainAspect} checked={imageOptions.maintain_aspect_ratio} onChange={setRatio} />
        <CheckOption label={t.doNotUpscale} checked={imageOptions.do_not_upscale} onChange={(do_not_upscale) => setImageOptions({ do_not_upscale })} />
      </div>
    </div>
  );
}
