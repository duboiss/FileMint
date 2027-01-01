import { Camera, MapPin, MapPinOff, ShieldCheck } from '../../icons';
import { useFileMintStore } from '../../../store/useFileMintStore';

export function ImageMetadata() {
  const { files, activePreviewIndex, imageOptions, setImageOptions, t } = useFileMintStore();
  const policies = [
    { id: 'RemoveGps', icon: MapPinOff, label: t.metadataRemoveGps, help: t.metadataRemoveGpsDesc },
    { id: 'RemoveAll', icon: ShieldCheck, label: t.metadataRemoveAll, help: t.metadataRemoveAllDesc },
    { id: 'KeepAll', icon: Camera, label: t.metadataKeepAll, help: t.metadataKeepAllDesc },
  ] as const;

  return (
    <div className="space-y-3">
      <p className="fm-note">{t.metadataPrivacyDesc}</p>
      {files[activePreviewIndex]?.hasGps && (
        <p className="flex items-start gap-2 text-[12px] text-amber-700 dark:text-amber-300">
          <MapPin size={16} aria-hidden="true" />
          <span><strong className="block">{t.gpsDetectedBadge}</strong>{t.gpsDetectedNotice}</span>
        </p>
      )}
      {policies.map(({ id, icon: Icon, label, help }) => (
        <button
          key={id}
          className="fm-option flex w-full items-start gap-2 text-left"
          type="button"
          aria-pressed={imageOptions.metadata_policy === id}
          onClick={() => setImageOptions({ metadata_policy: id })}
        >
          <Icon className="mt-1.5 ml-1" size={16} aria-hidden="true" />
          <span className="flex-1 py-1 pr-1">
            {label}
            <span className="fm-note mt-1 block">{help}</span>
          </span>
        </button>
      ))}
    </div>
  );
}
