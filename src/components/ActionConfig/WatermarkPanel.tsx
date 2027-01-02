import { Calendar } from '../icons';
import { useFileMintStore } from '../../store/useFileMintStore';
import { appendDateToWatermarkText } from '../../utils/watermarkRenderer';
import type { ImageWatermarkOptions, WatermarkMode, WatermarkOptions } from '../../types';
import { CheckOption, SafetyNote, Segments, ToolIntro } from './Controls';
import { RangeControl } from './RangeControl';
import { WatermarkColor } from './WatermarkColor';
import { PdfOutputNameField } from './pdf/PdfOutputNameField';

function imageWatermark({ text, mode, opacity, fontSize, angle, spacing, color }: WatermarkOptions): ImageWatermarkOptions {
  return { text, mode, opacity, font_size: fontSize, angle, spacing, color };
}

export function WatermarkPanel({ mode }: { mode: 'image' | 'pdf' }) {
  const {
    watermarkOptions, setWatermarkOptions, imageOptions, setImageOptions, defaultWatermarkText, language, t,
  } = useFileMintStore();
  const active = mode === 'image' ? imageOptions.watermark : null;
  const options = active ? { ...watermarkOptions, ...active, fontSize: active.font_size } : watermarkOptions;

  function update(patch: Partial<WatermarkOptions>) {
    setWatermarkOptions(patch);
    if (active) setImageOptions({ watermark: imageWatermark({ ...options, ...patch }) });
  }

  function toggle(enabled: boolean) {
    const text = options.text.trim() ? options.text : defaultWatermarkText.trim() || t.watermarkDefaultValue;
    setImageOptions({ watermark: enabled ? imageWatermark({ ...options, text }) : null });
  }

  return (
    <div className="space-y-3.5">
      <ToolIntro title={t.watermarkTitle} description={t.watermarkSubtitle} />
      {mode === 'image' && (
        <CheckOption role="switch" label={t.watermarkEnableLabel} checked={!!active} onChange={toggle} />
      )}
      <fieldset disabled={mode === 'image' && !active} className="min-w-0 space-y-3.5 disabled:opacity-50">
        <div>
          <div className="mb-1 flex flex-wrap items-center justify-between gap-1">
            <label htmlFor={`watermark-text-${mode}`} className="fm-label">{t.watermarkTextLabel}</label>
            <button
              type="button"
              className="flex min-h-6 items-center gap-1 rounded px-1 text-[12px] text-(--fm-accent) hover:bg-(--fm-hover)"
              onClick={() => update({ text: appendDateToWatermarkText(options.text, language) })}
            >
              <Calendar size={14} aria-hidden="true" />
              {t.watermarkAddDate}
            </button>
          </div>
          <textarea
            id={`watermark-text-${mode}`}
            rows={2}
            maxLength={120}
            value={options.text}
            onChange={(event) => update({ text: event.target.value })}
            placeholder={t.watermarkTextPlaceholder}
            className="fm-input block resize-y"
          />
        </div>
        <div className="space-y-1.5">
          <h3 className="fm-label">{t.watermarkModeLabel}</h3>
          <Segments<WatermarkMode>
            label={t.watermarkModeLabel}
            value={options.mode}
            options={[{ value: 'tiled', label: t.watermarkModeTiled }, { value: 'center', label: t.watermarkModeCenter }]}
            onChange={(mode) => update({ mode })}
          />
        </div>
        <div className="fm-section space-y-1.5">
          <RangeControl
            label={t.watermarkOpacityLabel} max={80} step={2} value={options.opacity}
            onChange={(opacity) => update({ opacity })}
          />
          <RangeControl
            label={t.watermarkSizeLabel} min={12} max={56} value={options.fontSize} suffix=""
            onChange={(fontSize) => update({ fontSize })}
          />
          <RangeControl
            label={t.watermarkAngleLabel} min={-60} max={60} step={5} value={options.angle} suffix="°"
            onChange={(angle) => update({ angle })}
          />
          {options.mode === 'tiled' && (
            <RangeControl
              label={t.watermarkSpacingLabel} min={60} max={200} step={5} value={options.spacing}
              onChange={(spacing) => update({ spacing })}
            />
          )}
        </div>
        <WatermarkColor value={options.color} onChange={(color) => update({ color })} />
      </fieldset>
      {mode === 'pdf' ? (
        <>
          <div className="fm-section space-y-1.5">
            <h3 className="fm-label">{t.watermarkPdfDpiLabel}</h3>
            <Segments
              label={t.watermarkPdfDpiLabel}
              value={options.pdfDpi}
              options={[{ value: 150, label: '150 DPI' }, { value: 200, label: '200 DPI' }]}
              onChange={(pdfDpi) => setWatermarkOptions({ pdfDpi })}
            />
            <p className="fm-note" aria-live="polite">
              {options.pdfDpi === 200 ? t.watermarkPdfDpi200Help : t.watermarkPdfDpi150Help}
            </p>
          </div>
          <PdfOutputNameField mode="watermark" defaultValue="{nom}_filigrane.pdf" />
        </>
      ) : (
        <p className="fm-note">{t.watermarkUnifiedFormatNote}</p>
      )}
      <SafetyNote>{t.watermarkFlattenedNote}</SafetyNote>
    </div>
  );
}
