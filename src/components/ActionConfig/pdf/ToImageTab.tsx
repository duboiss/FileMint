import { useFileMintStore } from '../../../store/useFileMintStore';
import type { PdfImageFormat } from '../../../types';
import { CheckOption, SafetyNote, Segments, ToolIntro } from '../Controls';
import { RangeControl } from '../RangeControl';
import { PageRange } from './PageRange';
import { PdfOutputNameField } from './PdfOutputNameField';

function EstimatedDimensions({ width, height, dpi }: { width: number; height: number; dpi: number }) {
  const t = useFileMintStore((state) => state.t);
  const scale = Math.min(dpi / 72, 8192 / Math.max(width, height));
  const w = Math.max(1, Math.round(width * scale));
  const h = Math.max(1, Math.round(height * scale));

  return (
    <div className="fm-note flex flex-wrap justify-between gap-1">
      {t.pdfToImageEstimatedDims}
      <span className="text-(--fm-text) tabular-nums">{w} × {h} px</span>
    </div>
  );
}

export function ToImageTab() {
  const { pdfToImageOptions: options, setPdfToImageOptions, activePdfPageSizePt, t } = useFileMintStore();
  const resolutions = [
    { dpi: 72, label: t.pdfToImageDpiWeb },
    { dpi: 150, label: t.pdfToImageDpiStandard },
    { dpi: 200, label: t.pdfToImageDpiHigh },
    { dpi: 300, label: t.pdfToImageDpiPrint },
  ];
  const png = options.format === 'png';
  const webp = options.format === 'webp';

  return (
    <div className="space-y-4">
      <ToolIntro title={t.pdfToImageTitle} description={t.pdfToImageDesc} />
      <div className="space-y-2">
        <h3 className="fm-label">{t.pdfToImageFormatLabel}</h3>
        <Segments<PdfImageFormat>
          label={t.pdfToImageFormatLabel}
          value={options.format}
          options={[
            { value: 'jpg', label: 'JPG' },
            { value: 'jpeg', label: 'JPEG' },
            { value: 'png', label: 'PNG' },
            { value: 'webp', label: 'WebP' },
          ]}
          onChange={(format) => setPdfToImageOptions({ format })}
        />
      </div>
      <div className="space-y-2">
        <h3 className="fm-label">{t.pdfToImageDpiLabel}</h3>
        <Segments
          label={t.pdfToImageDpiLabel}
          value={options.dpi}
          options={resolutions.map(({ dpi, label }) => ({ value: dpi, label: String(dpi), title: label }))}
          onChange={(dpi) => setPdfToImageOptions({ dpi })}
        />
        <p className="fm-note">{resolutions.find(({ dpi }) => options.dpi === dpi)?.label}</p>
        {activePdfPageSizePt && <EstimatedDimensions {...activePdfPageSizePt} dpi={options.dpi} />}
      </div>
      {webp && (
        <CheckOption
          checked={options.lossless}
          label={t.pdfToImageLossless}
          help={t.pdfToImageLosslessDesc}
          onChange={(lossless) => setPdfToImageOptions({ lossless })}
        />
      )}
      {png && <p className="fm-note">{t.pdfToImageLosslessPngNote}</p>}
      {!png && !(webp && options.lossless) && (
        <RangeControl
          label={t.pdfToImageQualityLabel}
          value={options.quality}
          onChange={(quality) => setPdfToImageOptions({ quality })}
        />
      )}
      {png || webp ? (
        <CheckOption
          checked={options.transparent_bg}
          label={t.pdfToImageTransparentBg}
          help={t.pdfToImageTransparentBgDesc}
          onChange={(transparent_bg) => setPdfToImageOptions({ transparent_bg })}
        />
      ) : <p className="fm-note">{t.pdfToImageWhiteBgNote}</p>}
      <PageRange />
      <PdfOutputNameField
        mode="to_image"
        defaultValue="{nom}"
        extension={options.format}
        suffixPreview="_page_01"
      />
      <SafetyNote>{t.pdfSafetyNote}</SafetyNote>
    </div>
  );
}
