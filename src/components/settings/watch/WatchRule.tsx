import { useId } from 'react';
import { formatResizeSummary, getProfileDisplayName, useFileMintStore } from '../../../store/useFileMintStore';
import type { WatchFolderRule } from '../../../types';
import { ChevronDown, FolderOpen, FolderWatch, Trash2, X } from '../../icons';

interface PathFieldProps {
  label: string;
  path: string | null;
  placeholder: string;
  onBrowse: () => void;
  onReset?: () => void;
}

function PathField({ label, path, placeholder, onBrowse, onReset }: PathFieldProps) {
  const t = useFileMintStore((state) => state.t);
  const id = useId();
  return (
    <div className="min-w-0">
      <label htmlFor={id}>{label}</label>
      <div className="fm-watch-field">
        <input id={id} readOnly value={path || ''} title={path || placeholder} placeholder={placeholder} />
        {onReset && path && (
          <button type="button" className="fm-icon-button" onClick={onReset}
            title={t.watchFolderResetDest} aria-label={t.watchFolderResetDest}>
            <X size={15} />
          </button>
        )}
        <button type="button" className="fm-icon-button" onClick={onBrowse}
          title={t.watchFolderBrowse} aria-label={`${t.watchFolderBrowse} ${label}`}>
          <FolderOpen />
        </button>
      </div>
    </div>
  );
}

interface WatchRuleProps {
  rule: WatchFolderRule;
  index: number;
  onBrowse: (destination: boolean) => void;
  onRemove: () => void;
}

export function WatchRule({ rule, index, onBrowse, onRemove }: WatchRuleProps) {
  const t = useFileMintStore((state) => state.t);
  const profiles = useFileMintStore((state) => state.customProfiles);
  const defaultId = useFileMintStore((state) => state.defaultImagePreset);
  const update = (patch: Partial<WatchFolderRule>) => useFileMintStore.getState().updateWatchFolder(rule.id, patch);
  const profileFor = (id?: string | null) => profiles.find((p) => p.id === (id || defaultId)) || profiles[0];
  const fallback = profileFor();
  const options = profileFor(rule.profile_id)?.options;
  const placeholder = rule.watch_path.split(/[\\/]/).filter(Boolean).pop() || `${t.watchFolderDefaultName} ${index + 1}`;
  const toggleTitle = rule.enabled ? t.watchFolderDisableTooltip : t.watchFolderEnableTooltip;
  const profileId = useId();

  return (
    <fieldset className="fm-watch-rule">
      <legend className="sr-only">{rule.name || placeholder}</legend>
      <div className="flex items-center gap-3">
        <FolderWatch size={21} className="shrink-0 text-(--fm-accent)" />
        <input type="text" className="fm-watch-name" aria-label={t.watchFolderName}
          id={`watch-name-${rule.id}`} value={rule.name || ''} placeholder={placeholder}
          onChange={(event) => update({ name: event.target.value })} />
        {rule.enabled && rule.watch_path && <span className="fm-watch-status">{t.watchFolderStatusActive}</span>}
        <input type="checkbox" role="switch" className="fm-switch shrink-0" checked={rule.enabled}
          aria-label={toggleTitle} title={toggleTitle}
          onChange={() => useFileMintStore.getState().toggleWatchFolder(rule.id)} />
        <button type="button" aria-label={t.deleteWatchFolder} title={t.deleteWatchFolder}
          className="fm-icon-button fm-watch-remove" onClick={onRemove}>
          <Trash2 size={17} />
        </button>
      </div>
      <div className="fm-watch-paths">
        <PathField label={t.watchFolderPath} path={rule.watch_path}
          placeholder={t.watchFolderSelectPlaceholder} onBrowse={() => onBrowse(false)} />
        <PathField label={t.watchFolderDestPath} path={rule.output_path}
          placeholder={t.watchFolderDefaultSubfolder} onBrowse={() => onBrowse(true)}
          onReset={() => update({ output_path: null })} />
      </div>
      <div>
        <div className="flex flex-wrap items-baseline justify-between gap-x-3">
          <label htmlFor={profileId}>{t.watchFolderProfileLabel}</label>
          {options && (
            <span className="text-[12px] text-(--fm-muted)">
              {formatResizeSummary(options)} · Q{options.quality} · {options.format}
            </span>
          )}
        </div>
        <div className="fm-watch-field">
          <select id={profileId} value={rule.profile_id || ''} onChange={(event) => {
            const id = event.target.value || null;
            update({ profile_id: id, image_options: profileFor(id)?.options });
          }}>
            <option value="">{t.watchFolderProfileDefault} ({fallback ? getProfileDisplayName(fallback, t) : t.presetWeb})</option>
            {profiles.map((p) => <option key={p.id} value={p.id}>{getProfileDisplayName(p, t)}</option>)}
          </select>
          <ChevronDown size={16} className="pointer-events-none absolute right-3 text-(--fm-sub)" />
        </div>
      </div>
      <label className="fm-watch-delete" title={t.watchFolderDeleteSourceDesc}>
        <input type="checkbox" checked={rule.delete_source}
          onChange={(event) => update({ delete_source: event.target.checked })} />
        {t.watchFolderDeleteSource}
      </label>
    </fieldset>
  );
}
