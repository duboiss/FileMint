import { useFileMintStore } from '../../../store/useFileMintStore';
import type { ImagesToPdfOrientation, ImagesToPdfPageSize } from '../../../types';
import { SafetyNote, Segments } from '../Controls';
import { OrderedFiles, orderedFiles } from '../OrderedFiles';
import { RangeControl } from '../RangeControl';

function PdfPages() {
  const {
    files, activePreviewIndex, imagesToPdfScope, setImagesToPdfScope, imagesToPdfOrder,
    imagesToPdfExcluded, toggleImagesToPdfInclude, setImagesToPdfIncludeAll, reorderImagesToPdf, t,
  } = useFileMintStore();
  const images = orderedFiles(files.filter((file) => file.fileType === 'image'), imagesToPdfOrder);
  const active = files[activePreviewIndex];
  const currentOnly = imagesToPdfScope === 'current' && active?.fileType === 'image';
  const excluded = new Set(imagesToPdfExcluded);
  const included = images.filter((file) => !excluded.has(file.path));

  // Keep the last unchecked image selectable if the other files were closed.
  if (images.length < 2 && (currentOnly || included.length === images.length)) return null;

  return (
    <>
      {images.length > 1 && (
        <div className="space-y-1.5">
          <h3 className="fm-label">{t.imagesToPdfScopeLabel}</h3>
          <Segments
            label={t.imagesToPdfScopeLabel}
            value={currentOnly ? 'current' : 'all'}
            onChange={setImagesToPdfScope}
            options={[
              { value: 'current', label: t.imagesToPdfScopeCurrent },
              { value: 'all', label: `${t.imagesToPdfScopeAll} (${included.length})` },
            ]}
          />
        </div>
      )}
      {currentOnly ? (
        <p className="flex items-center justify-between gap-2 rounded-lg bg-(--fm-bg) p-2 text-xs">
          <span className="truncate font-semibold" title={active.path}>{active.name}</span>
          <span className="fm-note shrink-0">1 {t.pageWord}</span>
        </p>
      ) : (
        <OrderedFiles
          files={images}
          label={t.imagesToPdfOrderLabel}
          onMove={reorderImagesToPdf}
          selection={{
            pageNumbers: new Map(included.map((file, index) => [file.path, index + 1])),
            onToggle: toggleImagesToPdfInclude,
            onSetAll: setImagesToPdfIncludeAll,
          }}
        />
      )}
    </>
  );
}

export function ToPdfTab() {
  const { imagesToPdfOptions: options, setImagesToPdfOptions, t } = useFileMintStore();

  return (
    <div className="space-y-3.5">
      <p className="fm-note">{t.imagesToPdfSubtitle}</p>
      <label className="fm-label">
        {t.imagesToPdfOutputNameLabel}
        <input
          type="text"
          className="fm-input mt-1.5"
          value={options.output_name}
          onChange={(event) => setImagesToPdfOptions({ output_name: event.target.value })}
          placeholder={t.imagesToPdfOutputNamePlaceholder}
        />
      </label>
      <PdfPages />

      <div className="space-y-1.5">
        <h3 className="fm-label">{t.imagesToPdfPageSizeLabel}</h3>
        <Segments<ImagesToPdfPageSize>
          label={t.imagesToPdfPageSizeLabel}
          value={options.page_size}
          onChange={(page_size) => setImagesToPdfOptions({ page_size })}
          options={[
            { value: 'a4', label: 'A4', title: 'A4 (210 × 297 mm)' },
            { value: 'letter', label: t.imagesToPdfSizeLetter, title: `${t.imagesToPdfSizeLetter} (215,9 × 279,4 mm)` },
            { value: 'fit_image', label: t.imagesToPdfSizeFit },
          ]}
        />
      </div>

      {options.page_size !== 'fit_image' && (
        <>
          <div className="space-y-1.5">
            <h3 className="fm-label">{t.imagesToPdfOrientationLabel}</h3>
            <Segments<ImagesToPdfOrientation>
              label={t.imagesToPdfOrientationLabel}
              value={options.orientation}
              onChange={(orientation) => setImagesToPdfOptions({ orientation })}
              options={[
                { value: 'auto', label: t.imagesToPdfOrientAuto },
                { value: 'portrait', label: t.imagesToPdfOrientPortrait },
                { value: 'landscape', label: t.imagesToPdfOrientLandscape },
              ]}
            />
          </div>
          <div className="space-y-1.5">
            <h3 className="fm-label">{t.imagesToPdfMarginLabel}</h3>
            <Segments
              label={t.imagesToPdfMarginLabel}
              value={options.margin_pt}
              onChange={(margin_pt) => setImagesToPdfOptions({ margin_pt })}
              options={[
                { value: 0, label: t.imagesToPdfMarginNone },
                { value: 20, label: t.imagesToPdfMarginSmall },
                { value: 40, label: t.imagesToPdfMarginNormal },
              ]}
            />
          </div>
        </>
      )}

      <RangeControl
        label={t.imagesToPdfQualityLabel}
        min={50}
        max={95}
        step={5}
        value={options.jpeg_quality}
        onChange={(jpeg_quality) => setImagesToPdfOptions({ jpeg_quality })}
      />

      <SafetyNote>{t.imagesToPdfSafetyNote}</SafetyNote>
    </div>
  );
}
