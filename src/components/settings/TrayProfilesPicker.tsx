import { getProfileDisplayName, useFileMintStore } from '../../store/useFileMintStore';
import type { PdfProfile, VideoProfile } from '../../types';

export function TrayProfilesPicker() {
  const {
    trayEnabled,
    customProfiles,
    trayImageProfile,
    setTrayImageProfile,
    trayPdfProfile,
    setTrayPdfProfile,
    trayVideoProfile,
    setTrayVideoProfile,
    t,
  } = useFileMintStore();

  const imageProfiles = customProfiles.filter((profile) => profile.id !== 'preset_none');
  const resolvedImageProfile = imageProfiles.some((p) => p.id === trayImageProfile)
    ? trayImageProfile
    : (imageProfiles[0]?.id ?? 'preset_web');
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
        {imageProfiles.length > 3 ? (
          <select
            aria-label={t.trayImageProfileLabel}
            disabled={!trayEnabled}
            value={resolvedImageProfile}
            onChange={(event) => setTrayImageProfile(event.target.value)}
            className="min-w-[148px] max-w-[220px] rounded-lg border border-(--fm-line) bg-(--fm-field) px-2.5 py-1.5 text-xs font-semibold text-(--fm-text) focus-visible:outline-2 focus-visible:outline-(--fm-accent)"
          >
            {imageProfiles.map((profile) => (
              <option key={profile.id} value={profile.id}>
                {getProfileDisplayName(profile, t)}
              </option>
            ))}
          </select>
        ) : (
          <div className="fm-language" role="group" aria-label={t.trayImageProfileLabel}>
            {imageProfiles.map((profile) => {
              const label = getProfileDisplayName(profile, t);
              return (
                <button
                  key={profile.id}
                  type="button"
                  disabled={!trayEnabled}
                  aria-pressed={resolvedImageProfile === profile.id}
                  onClick={() => setTrayImageProfile(profile.id)}
                >
                  {label}
                </button>
              );
            })}
          </div>
        )}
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
