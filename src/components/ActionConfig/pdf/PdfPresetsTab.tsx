import { useState } from 'react';
import { Check, Edit2, Plus, RotateCcw, Save, Trash2, X } from '../../icons';
import {
  getPdfProfileDisplayName,
  isBuiltinPdfProfile,
  MAX_CUSTOM_PROFILES,
  useFileMintStore,
} from '../../../store/useFileMintStore';
import type { PdfCompressionOptions } from '../../../types';
import type { TranslationDictionary } from '../../../i18n/translations';

function pdfCompressionSummary(options: PdfCompressionOptions, t: TranslationDictionary): string {
  const base = options.target_size_kb
    ? `≤ ${options.target_size_kb} ${t.kbUnit}`
    : {
        Readable: `${t.profileReadable} · 200–250 DPI`,
        Balanced: `${t.profileBalanced} · ≈ 150 DPI`,
        Compact: `${t.profileCompact} · ≈ 100 DPI`,
      }[options.profile];
  const flags = [
    base,
    !options.optimize_structure ? `− ${t.optimizeStructure}` : '',
    !options.recompress_images ? `− ${t.recompressStreams}` : '',
  ];
  return flags.filter(Boolean).join(' · ');
}

interface PdfProfileEditorProps {
  initialName: string;
  onSave: (name: string) => void;
  onCancel: () => void;
}

function PdfProfileEditor({ initialName, onSave, onCancel }: PdfProfileEditorProps) {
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

export function PdfPresetsTab({ onApplied }: { onApplied: () => void }) {
  const {
    pdfOptions,
    customPdfProfiles,
    activeCustomPdfProfileId,
    saveCustomPdfProfile,
    applyCustomPdfProfile,
    deleteCustomPdfProfile,
    renameCustomPdfProfile,
    updateCustomPdfProfileOptions,
    restoreDefaultPdfProfiles,
    t,
  } = useFileMintStore();
  const [edit, setEdit] = useState<string | null>(null);
  const [updated, setUpdated] = useState<string | null>(null);
  const customCount = customPdfProfiles.filter((profile) => !isBuiltinPdfProfile(profile.id)).length;

  return (
    <div className="mt-2 space-y-2 rounded-lg bg-(--fm-field)/60 p-2.5 text-[12px]">
      <div className="flex flex-wrap items-center justify-between gap-1">
        <span className="text-(--fm-muted)">{t.tabPresets} · {customCount}/{MAX_CUSTOM_PROFILES}</span>
        <button
          type="button"
          className="flex min-h-7 items-center gap-1 font-semibold text-(--fm-accent)"
          onClick={() => setEdit('new')}
          disabled={customCount >= MAX_CUSTOM_PROFILES}
          title={t.saveCurrentAsProfile}
        >
          <Plus size={14} aria-hidden="true" />
          {t.createProfile}
        </button>
      </div>

      {edit === 'new' && (
        <div className="space-y-2 rounded-lg bg-(--fm-bg) p-2">
          <span>{t.saveCurrentAsProfile}</span>
          <PdfProfileEditor
            initialName=""
            onSave={(name) => { if (saveCustomPdfProfile(name)) { setEdit(null); onApplied(); } }}
            onCancel={() => setEdit(null)}
          />
          <span className="fm-note block">{pdfCompressionSummary(pdfOptions, t)}</span>
        </div>
      )}

      {customPdfProfiles.map((profile) => {
        const name = getPdfProfileDisplayName(profile, t);
        const active = activeCustomPdfProfileId === profile.id;
        const builtin = isBuiltinPdfProfile(profile.id);
        if (edit === profile.id) {
          return (
            <PdfProfileEditor
              key={profile.id}
              initialName={name}
              onSave={(next) => { if (renameCustomPdfProfile(profile.id, next)) setEdit(null); }}
              onCancel={() => setEdit(null)}
            />
          );
        }
        return (
          <div key={profile.id} className="border-b border-(--fm-line) pb-1.5 last:border-b-0">
            <button
              type="button"
              className="block w-full rounded-lg p-1.5 text-left hover:bg-(--fm-hover) aria-pressed:text-(--fm-accent)"
              aria-label={name}
              aria-pressed={active}
              onClick={() => {
                applyCustomPdfProfile(profile.id);
                onApplied();
              }}
            >
              <span className="flex items-center justify-between gap-2 font-semibold">
                {name}
                {active && <Check size={15} aria-hidden="true" />}
              </span>
              <span className="fm-note mt-0.5 block">{pdfCompressionSummary(profile.options, t)}</span>
            </button>
            {!builtin && (
              <div className="flex items-center justify-end">
                {updated === profile.id && (
                  <span role="status" className="mr-auto text-(--fm-accent)">{t.profileUpdated}</span>
                )}
                <button
                  type="button"
                  className="fm-icon-button"
                  title={t.updateProfileWithCurrent}
                  aria-label={`${t.updateProfileWithCurrent} · ${name}`}
                  onClick={() => { if (updateCustomPdfProfileOptions(profile.id)) setUpdated(profile.id); }}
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
                  onClick={() => deleteCustomPdfProfile(profile.id)}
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
        onClick={() => { setEdit(null); setUpdated(null); restoreDefaultPdfProfiles(); }}
      >
        <RotateCcw size={14} aria-hidden="true" />
        {t.restoreDefaultProfiles}
      </button>
    </div>
  );
}
