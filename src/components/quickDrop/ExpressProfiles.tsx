import { Check, Eraser, FileText, Image as ImageIcon, Stamp } from '../icons';
import {
  getPdfProfileDisplayName,
  getProfileDisplayName,
  normalizeTrayPdfProfileId,
  useFileMintStore,
} from '../../store/useFileMintStore';
import { DEFAULT_WATERMARK_OPTIONS } from '../../utils/watermarkRenderer';

export const ImageProfiles = () => {
  const customProfiles = useFileMintStore((state) => state.customProfiles);
  const quickDropImageProfileId = useFileMintStore((state) => state.quickDropImageProfileId);
  const setQuickDropImageProfileId = useFileMintStore((state) => state.setQuickDropImageProfileId);
  const t = useFileMintStore((state) => state.t);
  const profiles = customProfiles.filter((profile) => profile.id !== 'preset_none');

  return (
    <section role="group" aria-label={t.quickDropProfileLabel}>
      <h3 className="fm-express-label">
        <ImageIcon aria-hidden="true" className="size-[17px]" />
        {t.tabPdfToImage}
      </h3>
      <div className="fm-express-choices">
        {profiles.map((profile) => {
          const name = getProfileDisplayName(profile, t);
          return (
            <button
              key={profile.id}
              type="button"
              aria-pressed={profile.id === quickDropImageProfileId}
              title={name}
              onClick={() => setQuickDropImageProfileId(profile.id)}
            >
              {name}
            </button>
          );
        })}
      </div>
    </section>
  );
};

export const PdfActions = () => {
  const customPdfProfiles = useFileMintStore((state) => state.customPdfProfiles);
  const quickDropPdfAction = useFileMintStore((state) => state.quickDropPdfAction);
  const setQuickDropPdfAction = useFileMintStore((state) => state.setQuickDropPdfAction);
  const watermarkText = useFileMintStore((state) => state.watermarkOptions.text.trim() || state.defaultWatermarkText);
  const t = useFileMintStore((state) => state.t);
  const currentNormalized = normalizeTrayPdfProfileId(quickDropPdfAction);
  const tools = [
    { id: 'metadata_strip', label: t.quickDropPdfMetadataAction, Icon: Eraser },
    { id: 'watermark', label: t.quickDropPdfWatermarkAction, Icon: Stamp },
  ] as const;

  return (
    <section role="group" aria-label={t.quickDropPdfActionLabel}>
      <h3 className="fm-express-label">
        <FileText aria-hidden="true" className="size-[17px]" />
        PDF
      </h3>
      <div className="fm-express-choices fm-express-pdf-profiles mb-2">
        {customPdfProfiles.map((profile) => {
          const name = getPdfProfileDisplayName(profile, t);
          return (
            <button
              type="button"
              key={profile.id}
              aria-pressed={quickDropPdfAction === profile.id || currentNormalized === profile.id}
              title={name}
              onClick={() => setQuickDropPdfAction(profile.id)}
            >
              {name}
            </button>
          );
        })}
      </div>
      {tools.map(({ id, label, Icon }) => (
        <button
          key={id}
          type="button"
          aria-pressed={quickDropPdfAction === id}
          className="flex min-h-11 w-full items-center gap-2.5 border-b border-(--fm-line) text-left text-[13px] font-medium hover:bg-(--fm-field) aria-pressed:text-(--fm-accent)"
          onClick={() => setQuickDropPdfAction(id)}
        >
          <Icon className="size-4 text-(--fm-sub)" aria-hidden="true" />
          {label}
          {quickDropPdfAction === id && <Check className="ml-auto size-4" aria-hidden="true" />}
        </button>
      ))}
      {quickDropPdfAction === 'watermark' && (
        <p className="mt-2.5 text-xs leading-5 wrap-anywhere text-(--fm-sub)">
          {t.watermarkTextLabel} ·{' '}
          <strong className="font-semibold text-(--fm-text)">
            {watermarkText || DEFAULT_WATERMARK_OPTIONS.text}
          </strong>
        </p>
      )}
    </section>
  );
};
