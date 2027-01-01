import { useFileMintStore } from '../../store/useFileMintStore';
import type { TrayImageProfileId } from '../../store/helpers';
import type { PdfProfile, VideoProfile } from '../../types';

export function TrayProfilesPicker() {
  const {
    trayEnabled,
    trayImageProfile,
    setTrayImageProfile,
    trayPdfProfile,
    setTrayPdfProfile,
    trayVideoProfile,
    setTrayVideoProfile,
    t,
  } = useFileMintStore();

  const imageOptions: Array<[TrayImageProfileId, string]> = [
    ['preset_web', t.presetWeb],
    ['preset_quality', t.presetQuality],
    ['preset_light', t.presetLight],
  ];
  const pdfOptions: Array<[PdfProfile, string]> = [
    ['Readable', t.profileReadable],
    ['Balanced', t.profileBalanced],
    ['Compact', t.profileCompact],
  ];
  const videoOptions: Array<[VideoProfile, string]> = [
    ['high', t.videoProfileHigh],
    ['balanced', t.videoProfileBalanced],
    ['compact', t.videoProfileCompact],
  ];

  return (
    <div className={trayEnabled ? undefined : 'opacity-50'}>
      <div className="fm-preference">
        <span>{t.trayImageProfileLabel}</span>
        <div className="fm-language" role="group" aria-label={t.trayImageProfileLabel}>
          {imageOptions.map(([id, label]) => (
            <button
              key={id}
              type="button"
              disabled={!trayEnabled}
              aria-pressed={trayImageProfile === id}
              onClick={() => setTrayImageProfile(id)}
            >
              {label}
            </button>
          ))}
        </div>
      </div>
      <div className="fm-preference">
        <span>{t.trayPdfProfileLabel}</span>
        <div className="fm-language" role="group" aria-label={t.trayPdfProfileLabel}>
          {pdfOptions.map(([id, label]) => (
            <button
              key={id}
              type="button"
              disabled={!trayEnabled}
              aria-pressed={trayPdfProfile === id}
              onClick={() => setTrayPdfProfile(id)}
            >
              {label}
            </button>
          ))}
        </div>
      </div>
      <div className="fm-preference">
        <span>{t.trayVideoProfileLabel}</span>
        <div className="fm-language" role="group" aria-label={t.trayVideoProfileLabel}>
          {videoOptions.map(([id, label]) => (
            <button
              key={id}
              type="button"
              disabled={!trayEnabled}
              aria-pressed={trayVideoProfile === id}
              onClick={() => setTrayVideoProfile(id)}
            >
              {label}
            </button>
          ))}
        </div>
      </div>
    </div>
  );
}
