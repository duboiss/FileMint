import { useEffect, useRef, useState } from 'react';
import { useSelectionIndicator } from '../hooks/useSelectionIndicator';
import { APP_VERSION, useFileMintStore } from '../store/useFileMintStore';
import { useFocusTrap } from '../hooks/useFocusTrap';
import { X, FolderOpen, FolderWatch, Shield, Settings, Bookmark, Video } from './icons';
import { FfmpegSection } from './settings/FfmpegSection';
import { GeneralSection } from './settings/GeneralSection';
import { ProfilesSection } from './settings/ProfilesSection';
import { DestinationSection } from './settings/DestinationSection';
import { WatchFoldersSection } from './settings/WatchFoldersSection';
import { PrivacySection } from './settings/PrivacySection';
import { ConfirmImport } from './settings/ConfirmImport';
import { useProfileTransfer } from './settings/useProfileTransfer';
import './settings/settings.css';

const sections = [
  ['general', 'generalTab', Settings],
  ['profiles', 'tabPresets', Bookmark],
  ['video', 'videosCardTitle', Video],
  ['destination', 'studioOutput', FolderOpen],
  ['watch', 'watchTab', FolderWatch],
  ['privacy', 'privacyTab', Shield],
] as const;
type Section = (typeof sections)[number][0];

export function SettingsModal({ initialSection = 'general' }: { initialSection?: Section }) {
  const { settingsOpen, setSettingsOpen, t } = useFileMintStore();
  const [active, setActive] = useState<Section>(initialSection);
  const transfer = useProfileTransfer();
  const { pendingImportProfiles, setPendingImportProfiles } = transfer;
  const navigation = useSelectionIndicator(pendingImportProfiles || !settingsOpen ? false : active);
  const dialog = useRef<HTMLDivElement>(null);
  const content = useRef<HTMLDivElement>(null);
  useFocusTrap(dialog, settingsOpen);

  useEffect(() => {
    if (!settingsOpen) return;
    function onKey(event: KeyboardEvent) {
      if (event.key !== 'Escape') return;
      if (pendingImportProfiles) setPendingImportProfiles(null);
      else setSettingsOpen(false);
    }
    window.addEventListener('keydown', onKey);
    return () => window.removeEventListener('keydown', onKey);
  }, [settingsOpen, setSettingsOpen, pendingImportProfiles, setPendingImportProfiles]);

  if (!settingsOpen) return null;
  return (
    <div
      className="fixed inset-0 z-50 grid place-items-center bg-black/55 p-4 backdrop-blur-sm"
      onClick={(event) => { if (event.target === event.currentTarget) setSettingsOpen(false); }}
    >
      <div
        ref={dialog}
        role="dialog"
        aria-modal="true"
        aria-labelledby="settings-modal-title"
        tabIndex={-1}
        className="fm-settings animate-fadeIn"
      >
        <div className="flex items-center gap-5 px-[30px] pt-6 pb-3">
          <h1 id="settings-modal-title" className="flex-1">
            {t.settingsTitle}
          </h1>
          <span className="text-xs text-(--fm-muted)">FileMint v{APP_VERSION}</span>
          <button className="fm-icon-button rounded-full bg-(--fm-field)" onClick={() => setSettingsOpen(false)} aria-label={t.close}>
            <X />
          </button>
        </div>
        {pendingImportProfiles ? (
          <ConfirmImport
            profiles={pendingImportProfiles}
            confirm={transfer.handleConfirmImport}
            cancel={() => setPendingImportProfiles(null)}
          />
        ) : (
          <>
            <nav ref={navigation} aria-label={t.settingsTitle}>
              {sections.map(([key, label, Icon]) => (
                <button
                  key={key}
                  aria-current={active === key ? 'page' : undefined}
                  onClick={() => {
                    setActive(key);
                    if (content.current) content.current.scrollTop = 0;
                  }}
                >
                  <Icon size={17} /> {t[label]}
                </button>
              ))}
            </nav>
            <div ref={content} className="fm-settings-content">
              <div hidden={active !== 'general'}><GeneralSection /></div>
              {active === 'video' && <FfmpegSection />}
              <div hidden={active !== 'profiles'}><ProfilesSection {...transfer.profileProps} /></div>
              <div hidden={active !== 'destination'}><DestinationSection /></div>
              <div hidden={active !== 'watch'}>
                <WatchFoldersSection
                  onError={(message) => useFileMintStore.getState().showAppToast(message, undefined, 'error')}
                />
              </div>
              <div hidden={active !== 'privacy'}><PrivacySection /></div>
            </div>
          </>
        )}
      </div>
    </div>
  );
}
