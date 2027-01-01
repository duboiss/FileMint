import { useState } from 'react';
import { Check, Edit2, Plus, RotateCcw, Save, Trash2, X } from '../../icons';
import { getProfileDisplayName, MAX_CUSTOM_PROFILES, useFileMintStore } from '../../../store/useFileMintStore';
import type { ImageTransformOptions } from '../../../types';
import { dimensionSummary, transformSummary } from './summary';

function ProfileSummary({ options }: { options: ImageTransformOptions }) {
  const { t, language } = useFileMintStore();
  const info = [
    options.format === 'Original' ? t.configOriginal : options.format === 'Webp' ? 'WebP' : options.format.toUpperCase(),
    options.resize_mode.None === null ? '' : dimensionSummary(options, t, language),
    options.compress === false ? t.noCompression : options.target_size_kb
      ? `≤ ${options.target_size_kb} ${t.kbUnit}`
      : `Q${options.quality}`,
    transformSummary(options, t),
    options.metadata_policy === 'RemoveAll' ? t.noExifSummary :
      options.metadata_policy === 'RemoveGps' ? t.noGpsSummary : '',
  ];
  return <span className="fm-note mt-1 block">{info.filter(Boolean).join(' · ')}</span>;
}

interface ProfileEditorProps {
  initialName: string;
  onSave: (name: string) => void;
  onCancel: () => void;
}

function ProfileEditor({ initialName, onSave, onCancel }: ProfileEditorProps) {
  const t = useFileMintStore((state) => state.t);
  const [name, setName] = useState(initialName);
  return (
    <form
      className="flex items-center gap-1"
      onSubmit={(event) => {
        event.preventDefault();
        if (name.trim()) onSave(name.trim());
      }}
      onKeyDown={(event) => {
        if (event.key === 'Escape') {
          event.preventDefault();
          onCancel();
        }
      }}
    >
      <input
        autoFocus
        type="text"
        className="fm-input flex-1"
        aria-label={t.profileNamePlaceholder}
        placeholder={t.profileNamePlaceholder}
        value={name}
        onChange={(event) => setName(event.target.value)}
        maxLength={40}
        required
      />
      <button type="submit" disabled={!name.trim()} className="fm-icon-button" title={t.save} aria-label={t.save}>
        <Check size={16} className="text-(--fm-accent)" aria-hidden="true" />
      </button>
      <button type="button" className="fm-icon-button" title={t.cancel} aria-label={t.cancel} onClick={onCancel}>
        <X size={16} aria-hidden="true" />
      </button>
    </form>
  );
}

export function PresetsTab({ onApplied }: { onApplied: () => void }) {
  const {
    imageOptions, customProfiles, activeCustomProfileId, saveCustomProfile, applyCustomProfile,
    deleteCustomProfile, renameCustomProfile, updateCustomProfileOptions, restoreDefaultProfiles, setImageOptions, t,
  } = useFileMintStore();
  const [edit, setEdit] = useState<string | null>(null);
  const [updated, setUpdated] = useState<string | null>(null);
  const count = customProfiles.filter((profile) => profile.id !== 'preset_none').length;

  return (
    <div className="mt-3 space-y-2 text-[12px]">
      <div className="flex flex-wrap items-center justify-between gap-1">
        <span className="text-(--fm-muted)">{t.tabPresets} · {count}/{MAX_CUSTOM_PROFILES}</span>
        <button
          type="button"
          className="flex min-h-7 items-center gap-1 font-semibold text-(--fm-accent)"
          onClick={() => setEdit('new')}
          disabled={count >= MAX_CUSTOM_PROFILES}
          title={t.saveCurrentAsProfile}
        >
          <Plus size={14} aria-hidden="true" />
          {t.createProfile}
        </button>
      </div>

      {edit === 'new' && (
        <div className="space-y-2 rounded-lg bg-(--fm-field) p-2">
          <span>{t.saveCurrentAsProfile}</span>
          <ProfileEditor
            initialName=""
            onSave={(name) => { if (saveCustomProfile(name)) onApplied(); }}
            onCancel={() => setEdit(null)}
          />
          <ProfileSummary options={imageOptions} />
        </div>
      )}
      {!customProfiles.length && <p className="fm-note">{t.noCustomProfilesDesc}</p>}
      {customProfiles.map((profile) => {
        const name = getProfileDisplayName(profile, t);
        const active = activeCustomProfileId === profile.id;
        if (edit === profile.id) {
          return (
            <ProfileEditor
              key={profile.id}
              initialName={name}
              onSave={(next) => { if (renameCustomProfile(profile.id, next)) setEdit(null); }}
              onCancel={() => setEdit(null)}
            />
          );
        }
        return (
          <div key={profile.id} className="border-b border-(--fm-line) pb-1.5">
            <button
              type="button"
              className="block w-full rounded-lg p-1.5 text-left hover:bg-(--fm-hover) aria-pressed:text-(--fm-accent)"
              aria-label={name}
              aria-pressed={active}
              onClick={() => {
                applyCustomProfile(profile.id);
                onApplied();
              }}
            >
              <span className="flex items-center justify-between gap-2 font-semibold">
                {name}
                {active && <Check size={15} aria-hidden="true" />}
              </span>
              <ProfileSummary options={profile.options} />
            </button>
            {profile.id !== 'preset_none' && (
              <div className="flex items-center justify-end">
                {updated === profile.id && <span role="status" className="mr-auto text-(--fm-accent)">{t.profileUpdated}</span>}
                <button
                  type="button"
                  className="fm-icon-button"
                  title={t.updateProfileWithCurrent}
                  aria-label={`${t.updateProfileWithCurrent} · ${name}`}
                  onClick={() => { if (updateCustomProfileOptions(profile.id)) setUpdated(profile.id); }}
                >
                  <Save size={15} aria-hidden="true" />
                </button>
                <button
                  type="button"
                  className="fm-icon-button"
                  title={t.renameProfile}
                  aria-label={`${t.renameProfile} · ${name}`}
                  onClick={() => setEdit(profile.id)}
                >
                  <Edit2 size={15} aria-hidden="true" />
                </button>
                <button
                  type="button"
                  className="fm-icon-button"
                  title={t.deleteProfile}
                  aria-label={`${t.deleteProfile} · ${name}`}
                  onClick={() => {
                    deleteCustomProfile(profile.id);
                    // Keep the current edits without mislabelling them as the fallback profile.
                    if (active) setImageOptions(imageOptions);
                  }}
                >
                  <Trash2 size={15} aria-hidden="true" />
                </button>
              </div>
            )}
          </div>
        );
      })}
      <button
        type="button"
        className="flex min-h-8 w-full items-center justify-center gap-2 rounded-lg text-(--fm-sub) hover:bg-(--fm-hover)"
        onClick={() => { setEdit(null); setUpdated(null); restoreDefaultProfiles(); }}
      >
        <RotateCcw size={14} aria-hidden="true" />
        {t.restoreDefaultProfiles}
      </button>
    </div>
  );
}
