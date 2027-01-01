import type { ChangeEvent, RefObject } from 'react';
import { getProfileDisplayName, useFileMintStore } from '../../store/useFileMintStore';
import { AlertTriangle, Check, ChevronDown, Download, Upload } from '../icons';
import { DefaultImageTab } from './profiles/DefaultImageTab';
import { ProfileSummary } from './profiles/ProfileSummary';
import './profiles/profiles.css';

interface ProfilesSectionProps {
  onExport: () => void;
  onTriggerImport: () => void;
  fileInputRef: RefObject<HTMLInputElement>;
  onFileInputChange: (e: ChangeEvent<HTMLInputElement>) => void;
  toastMessage: string | null;
  errorMessage: string | null;
}

const watermarkLimit = 120;

export function ProfilesSection({
  onExport, onTriggerImport, fileInputRef, onFileInputChange, toastMessage, errorMessage,
}: ProfilesSectionProps) {
  const {
    defaultImagePreset, setDefaultImagePreset, defaultWatermarkText, setDefaultWatermarkText,
    customProfiles, t,
  } = useFileMintStore();
  const selected = customProfiles.find(({ id }) => id === defaultImagePreset) ?? customProfiles[0];

  return (
    <div className="fm-profiles">
      <DefaultImageTab />

      <section>
        <div className="fm-profile-header">
          <h3 className="fm-profile-title" id="settings-default-profile">{t.defaultPresetSection}</h3>
          <div className="fm-profile-transfer" role="group" aria-label={t.exportImportTitle}>
            <button type="button" onClick={onExport}><Download size={15} />{t.exportProfiles}</button>
            <button type="button" onClick={onTriggerImport}><Upload size={15} />{t.importProfiles}</button>
            <input
              hidden
              ref={fileInputRef}
              type="file"
              accept=".json,application/json"
              onChange={onFileInputChange}
            />
          </div>
        </div>
        {selected ? (
          <div className="fm-profile-selection">
            <div className="fm-profile-select">
              <select
                aria-labelledby="settings-default-profile"
                title={getProfileDisplayName(selected, t)}
                value={selected.id}
                onChange={(event) => setDefaultImagePreset(event.target.value)}
              >
                {customProfiles.map((profile) => (
                  <option key={profile.id} value={profile.id}>{getProfileDisplayName(profile, t)}</option>
                ))}
              </select>
              <ChevronDown size={16} />
            </div>
            <div aria-live="polite"><ProfileSummary options={selected.options} /></div>
          </div>
        ) : (
          <p className="text-[13px] text-(--fm-sub)">{t.noCustomProfiles}</p>
        )}
        {toastMessage && (
          <p role="status" className="fm-profile-message text-(--fm-accent)"><Check size={16} />{toastMessage}</p>
        )}
        {errorMessage && (
          <p role="alert" className="fm-profile-message text-red-700 dark:text-red-400">
            <AlertTriangle size={16} />{errorMessage}
          </p>
        )}
      </section>

      <section>
        <label className="fm-profile-title" htmlFor="settings-default-watermark-text">
          {t.watermarkDefaultTextLabel}
        </label>
        <div className="fm-profile-watermark">
          <input
            id="settings-default-watermark-text"
            type="text"
            maxLength={watermarkLimit}
            value={defaultWatermarkText}
            onChange={(event) => setDefaultWatermarkText(event.target.value)}
            placeholder={t.watermarkTextPlaceholder}
            aria-describedby="settings-watermark-hint"
          />
          <span aria-hidden="true">{defaultWatermarkText.length} / {watermarkLimit}</span>
        </div>
        <p className="mt-2 text-[12px] text-(--fm-muted)" id="settings-watermark-hint">
          {t.watermarkDefaultTextHint}
        </p>
      </section>
    </div>
  );
}
