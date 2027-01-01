import { AlertTriangle, Upload } from '../icons';
import { getProfileDisplayName, useFileMintStore } from '../../store/useFileMintStore';
import type { CustomProfile } from '../../types';
import { ProfileSummary } from './profiles/ProfileSummary';
import './profiles/profiles.css';

interface ConfirmImportProps {
  profiles: CustomProfile[];
  cancel: () => void;
  confirm: () => void;
}

export function ConfirmImport({ profiles, cancel, confirm }: ConfirmImportProps) {
  const t = useFileMintStore((state) => state.t);
  return (
    <section className="fm-profile-import" aria-labelledby="import-profiles-title">
      <h2 className="fm-profile-title" id="import-profiles-title">{t.importConfirmTitle}</h2>
      <p id="import-profiles-warning">
        <AlertTriangle size={18} className="shrink-0 text-amber-700 dark:text-amber-400" />
        {t.importConfirmMessage.replace('{count}', String(profiles.length))}
      </p>
      <ul aria-label={t.detectedProfilesInFile} tabIndex={0}>
        {profiles.map((profile) => (
          <li key={profile.id}>
            <strong>{getProfileDisplayName(profile, t)}</strong>
            <ProfileSummary options={profile.options} />
          </li>
        ))}
      </ul>
      <footer>
        <button type="button" autoFocus onClick={cancel}>{t.cancel}</button>
        <button type="button" onClick={confirm} aria-describedby="import-profiles-warning">
          <Upload size={16} />{t.importConfirmButton}
        </button>
      </footer>
    </section>
  );
}
