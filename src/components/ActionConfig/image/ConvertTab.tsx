import { AlertTriangle, Check, ChevronDown } from '../../icons';
import { useFileMintStore } from '../../../store/useFileMintStore';
import type { OutputFormat } from '../../../types';
import { Segments } from '../Controls';

interface ConvertTabProps {
  expanded: boolean;
  onToggle: () => void;
}

export function ConvertTab({ expanded, onToggle }: ConvertTabProps) {
  const { imageOptions, setImageOptions, files, activePreviewIndex, preview, t } = useFileMintStore();
  const original = files[activePreviewIndex]?.format?.toUpperCase();
  const isOriginal = imageOptions.format === 'Original';
  const formats = [
    { value: 'Webp', label: 'WebP', title: t.webpDesc },
    { value: 'Jpeg', label: 'JPEG', title: t.jpegDesc },
    { value: 'Png', label: 'PNG', title: t.pngDesc },
    { value: 'Avif', label: 'AVIF', title: t.avifDesc },
  ] as const;

  return (
    <div className="fm-config-format">
      <button
        type="button"
        data-section="convert"
        className="fm-config-disclosure"
        aria-expanded={expanded}
        aria-controls="image-formats"
        title={t.outputFormatTitle}
        onClick={onToggle}
      >
        {t.tabConvert}
        <ChevronDown className="fm-chevron" size={13} aria-hidden="true" />
        {isOriginal && (
          <span className="ml-auto text-xs text-(--fm-sub)">
            {t.configOriginal}{original && ' · ' + original}
          </span>
        )}
      </button>
      <Segments<OutputFormat>
        label={t.outputFormatTitle}
        options={formats}
        value={imageOptions.format}
        onChange={(format) => setImageOptions({ format })}
      />
      <div id="image-formats" hidden={!expanded} className="mt-2 space-y-2">
        <button
          type="button"
          className="fm-option flex w-full items-center gap-2 text-left"
          aria-pressed={isOriginal}
          onClick={() => {
            setImageOptions({ format: 'Original' });
            onToggle();
          }}
        >
          <span className="flex-1 px-1">{t.keepOriginal}</span>
          {original && <span className="text-(--fm-muted)">{original}</span>}
          {isOriginal && <Check size={14} aria-hidden="true" />}
        </button>
        <p className="fm-note">
          {formats.find((item) => item.value === imageOptions.format)?.title ?? t.keepOriginalDesc}
        </p>
      </div>
      {preview?.transparency_loss_warning && (
        <div role="status" className="mt-3 flex gap-2 text-[12px] text-amber-700 dark:text-amber-300">
          <AlertTriangle size={16} aria-hidden="true" />
          <div><strong className="block">{t.transparencyWarning}</strong>{t.transparencyWarningDesc}</div>
        </div>
      )}
    </div>
  );
}
