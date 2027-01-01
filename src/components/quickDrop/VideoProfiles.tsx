import { useFileMintStore } from '../../store/useFileMintStore';
import { hasVideoEncoder, videoFormats } from '../../store/videoFormats';
import { Video } from '../icons';

export const VideoProfiles = ({ error }: { error?: string }) => {
  const t = useFileMintStore((state) => state.t);
  const status = useFileMintStore((state) => state.ffmpegStatus);
  const format = useFileMintStore((state) => state.videoOptions.output_format);
  const setOptions = useFileMintStore((state) => state.setVideoOptions);
  const selected = useFileMintStore((state) => state.quickDropVideoProfile);
  const setProfile = useFileMintStore((state) => state.setQuickDropVideoProfile);
  const profiles = [
    { id: 'high', label: t.videoProfileHigh },
    { id: 'balanced', label: t.videoProfileBalanced },
    { id: 'compact', label: t.videoProfileCompact },
  ] as const;

  return (
    <>
      <section role="group" aria-label={t.videoOutputFormatLabel}>
        <h3 className="fm-express-label">
          <Video aria-hidden="true" className="size-[17px]" />
          {t.videoOutputFormatLabel}
        </h3>
        <div className="fm-express-choices fm-express-formats">
          {videoFormats.map(({ id, label }) => {
            const available = hasVideoEncoder(status, id);
            return (
              <button
                key={id}
                type="button"
                aria-pressed={format === id}
                disabled={!available}
                title={available ? label : t.videoEncoderUnavailable}
                onClick={() => setOptions({ output_format: id })}
              >
                {label}
              </button>
            );
          })}
        </div>
        {error && (
          <p role="status" className="mt-2 text-xs text-(--batch-danger)">{error}</p>
        )}
      </section>
      <section role="group" aria-label={t.quickDropVideoProfileLabel}>
        <h3 className="fm-express-label">{t.quickDropVideoProfileLabel}</h3>
        <div className="fm-express-choices">
          {profiles.map(({ id, label }) => (
            <button
              key={id}
              type="button"
              aria-pressed={selected === id}
              onClick={() => setProfile(id)}
            >
              {label}
            </button>
          ))}
        </div>
      </section>
    </>
  );
};
