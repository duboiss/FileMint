import { FlipHorizontal, FlipVertical, RotateCw, Undo } from '../../icons';
import { useFileMintStore } from '../../../store/useFileMintStore';
import { transformSummary } from './summary';

export function ManipulateTab() {
  const { imageOptions, setRotation, toggleFlipHorizontal, toggleFlipVertical, setColorFilter, resetManipulations, t } =
    useFileMintStore();
  const source = useFileMintStore((state) => state.preview?.original_data_url);
  const filter = imageOptions.color_filter || (imageOptions.grayscale ? 'grayscale' : 'none');
  const colors = [
    { id: 'none', label: t.filterNone, help: t.filterNoneDesc, swatch: 'none' },
    { id: 'grayscale', label: t.filterGrayscale, help: t.filterGrayscaleDesc, swatch: 'grayscale(1)' },
    { id: 'sepia', label: t.filterSepia, help: t.filterSepiaDesc, swatch: 'sepia(1)' },
    { id: 'invert', label: t.filterInvert, help: t.filterInvertDesc, swatch: 'invert(1)' },
    { id: 'binarize', label: t.filterBinarize, help: t.filterBinarizeDesc, swatch: 'grayscale(1) contrast(50)' },
  ] as const;

  return (
    <div>
      <fieldset className="grid grid-cols-4 gap-1.5">
        <legend className="fm-label mb-2">{t.rotationTitle}</legend>
        {[t.rotate0, t.rotate90, t.rotate180, t.rotate270].map((label, index) => (
          <button
            key={label}
            type="button"
            className="fm-option flex flex-col items-center gap-1"
            title={label}
            aria-pressed={(imageOptions.rotation || 0) % 360 === index * 90}
            onClick={() => setRotation(index * 90)}
          >
            <RotateCw size={16} style={{ transform: `rotate(${index * 90}deg)` }} aria-hidden="true" />
            {index * 90}°
          </button>
        ))}
      </fieldset>

      <fieldset className="fm-section grid grid-cols-2 gap-1.5">
        <legend className="fm-label">{t.flipTitle}</legend>
        <button
          type="button"
          className="fm-option flex items-center justify-center gap-1"
          aria-pressed={imageOptions.flip_horizontal}
          title={t.flipHorizontal}
          onClick={toggleFlipHorizontal}
        >
          <FlipHorizontal size={16} aria-hidden="true" />
          {t.flipHorizontalLabel}
        </button>
        <button
          type="button"
          className="fm-option flex items-center justify-center gap-1"
          aria-pressed={imageOptions.flip_vertical}
          title={t.flipVertical}
          onClick={toggleFlipVertical}
        >
          <FlipVertical size={16} aria-hidden="true" />
          {t.flipVerticalLabel}
        </button>
      </fieldset>

      <fieldset className="fm-section grid grid-cols-3 gap-1.5">
        <legend className="fm-label">{t.colorEffectsTitle}</legend>
        {colors.map(({ id, label, help, swatch }) => (
          <button
            key={id}
            type="button"
            aria-pressed={filter === id}
            onClick={() => setColorFilter(id)}
            title={help}
            className="fm-filter"
          >
            <span>{source && <img src={source} alt="" draggable={false} style={{ filter: swatch }} />}</span>
            {label}
          </button>
        ))}
      </fieldset>
      <p className="fm-note mt-2">{colors.find((item) => item.id === filter)?.help}</p>
      {transformSummary(imageOptions, t) && (
        <button className="fm-option mt-4 flex w-full items-center justify-center gap-1.5" type="button" onClick={resetManipulations}>
          <Undo size={14} aria-hidden="true" />
          {t.resetManipulations}
        </button>
      )}
    </div>
  );
}
