import React, { useState } from 'react';
import { useFileMintStore, formatResizeSummary, getProfileDisplayName } from '../../../store/useFileMintStore';
import { Bookmark, Plus, RotateCcw, Check, Save, Edit2, Trash2, X } from 'lucide-react';

export const PresetsTab: React.FC = () => {
  const {
    imageOptions,
    customProfiles,
    activeCustomProfileId,
    saveCustomProfile,
    applyCustomProfile,
    deleteCustomProfile,
    renameCustomProfile,
    updateCustomProfileOptions,
    restoreDefaultProfiles,
    t,
  } = useFileMintStore();

  const [isCreatingProfile, setIsCreatingProfile] = useState(false);
  const [newProfileName, setNewProfileName] = useState('');
  const [editingProfileId, setEditingProfileId] = useState<string | null>(null);
  const [editingProfileName, setEditingProfileName] = useState('');
  const [updatedFeedbackId, setUpdatedFeedbackId] = useState<string | null>(null);

  const activeProfilesCount = customProfiles.filter((p) => p.id !== 'preset_none').length;

  const handleSaveNewProfile = () => {
    const success = saveCustomProfile(newProfileName);
    if (success) {
      setIsCreatingProfile(false);
      setNewProfileName('');
    }
  };

  const handleSaveRename = (id: string) => {
    if (editingProfileName.trim()) {
      renameCustomProfile(id, editingProfileName);
    }
    setEditingProfileId(null);
    setEditingProfileName('');
  };

  const handleUpdateProfile = (id: string, e: React.MouseEvent) => {
    e.stopPropagation();
    const success = updateCustomProfileOptions(id);
    if (success) {
      setUpdatedFeedbackId(id);
      setTimeout(() => {
        setUpdatedFeedbackId((curr) => (curr === id ? null : curr));
      }, 1500);
    }
  };

  const renderProfileSummary = (options: typeof imageOptions) => {
    const resizeLabel = formatResizeSummary(options);
    const qualityLabel = options.compress === false ? t.noCompression : `Q${options.quality}`;

    const parts: string[] = [resizeLabel, qualityLabel];

    if ((options.rotation || 0) % 360 !== 0) {
      parts.push(`${(options.rotation || 0) % 360}°`);
    }
    if (options.flip_horizontal || options.flip_vertical) {
      parts.push(t.mirrorSummary);
    }
    const filter = options.color_filter || (options.grayscale ? 'grayscale' : 'none');
    if (filter === 'grayscale') {
      parts.push(t.bwSummary);
    } else if (filter === 'sepia') {
      parts.push(t.sepiaSummary);
    } else if (filter === 'invert') {
      parts.push(t.invertSummary);
    } else if (filter === 'binarize') {
      parts.push(t.binarizeSummary);
    }
    if (options.metadata_policy === 'RemoveGps') {
      parts.push(t.noGpsSummary);
    } else if (options.metadata_policy === 'RemoveAll') {
      parts.push(t.noExifSummary);
    }

    return (
      <div className="text-[11px] font-mono text-slate-500 dark:text-slate-400 mt-1 leading-normal break-words">
        {parts.join(' • ')}
      </div>
    );
  };

  return (
    <div className="space-y-4">
      <div className="flex items-center justify-between h-7 min-h-[28px]">
        <div className="flex items-center gap-2 text-xs font-bold uppercase tracking-wider text-slate-500 dark:text-slate-400">
          <Bookmark className="w-3.5 h-3.5 text-mint-500 shrink-0" />
          <span>{t.tabPresets}</span>
          <span className="text-[10px] font-mono px-1.5 py-0.5 rounded-full bg-slate-200/80 dark:bg-slate-800 text-slate-500 dark:text-slate-400">
            {activeProfilesCount}/20
          </span>
        </div>

        <div className="flex items-center gap-1">
          {activeProfilesCount < 20 && !isCreatingProfile && (
            <button
              type="button"
              onClick={() => {
                setIsCreatingProfile(true);
                setNewProfileName('');
              }}
              className="text-xs text-mint-600 dark:text-mint-400 hover:text-mint-500 font-semibold flex items-center gap-1 py-1 px-2 rounded-lg hover:bg-mint-500/10 transition-colors cursor-pointer"
              title={t.saveCurrentAsProfile}
            >
              <Plus className="w-3.5 h-3.5" />
              <span>{t.createProfile}</span>
            </button>
          )}

          <button
            type="button"
            onClick={restoreDefaultProfiles}
            className="text-slate-500 dark:text-slate-400 hover:text-slate-600 dark:hover:text-slate-200 p-1 rounded-lg hover:bg-slate-200/60 dark:hover:bg-slate-800 transition-colors cursor-pointer"
            title={t.restoreDefaultProfiles}
          >
            <RotateCcw className="w-3.5 h-3.5" />
          </button>
        </div>
      </div>

      {isCreatingProfile && (
        <div className="p-3.5 rounded-2xl border border-mint-500/50 bg-mint-500/5 dark:bg-mint-500/10 space-y-2.5 animate-fadeIn">
          <div className="text-xs font-semibold text-slate-800 dark:text-slate-200 flex items-center justify-between">
            <span>{t.saveCurrentAsProfile}</span>
            <span className="text-[10px] font-mono text-slate-500 dark:text-slate-400">{activeProfilesCount}/20</span>
          </div>

          <input
            type="text"
            aria-label={t.profileNamePlaceholder}
            autoFocus
            value={newProfileName}
            onChange={(e) => setNewProfileName(e.target.value)}
            onKeyDown={(e) => {
              if (e.key === 'Enter') handleSaveNewProfile();
              if (e.key === 'Escape') {
                setIsCreatingProfile(false);
                setNewProfileName('');
              }
            }}
            placeholder={t.profileNamePlaceholder}
            maxLength={40}
            className="w-full px-3 py-2 rounded-xl text-xs bg-white dark:bg-slate-900 border border-slate-300 dark:border-slate-700 text-slate-800 dark:text-slate-100 placeholder:text-slate-400 focus:outline-none focus:border-mint-500 focus:ring-1 focus:ring-mint-500"
          />

          <div className="bg-white/60 dark:bg-slate-900/60 p-2.5 rounded-xl border border-slate-200/60 dark:border-slate-800/60 flex items-center justify-between gap-2">
            <div className="flex-1 min-w-0">
              {renderProfileSummary(imageOptions)}
            </div>
            {imageOptions.format !== 'Original' && (
              <span className="px-1.5 py-0.5 rounded text-[10px] font-mono font-bold uppercase tracking-wider bg-slate-200/90 dark:bg-slate-700/80 text-slate-700 dark:text-slate-200 shrink-0">
                {imageOptions.format}
              </span>
            )}
          </div>

          <div className="flex items-center justify-end gap-2 pt-1">
            <button
              type="button"
              onClick={() => {
                setIsCreatingProfile(false);
                setNewProfileName('');
              }}
              className="px-3 py-1.5 rounded-lg text-xs font-medium text-slate-600 dark:text-slate-400 hover:bg-slate-200 dark:hover:bg-slate-800 transition-colors cursor-pointer"
            >
              {t.cancel}
            </button>
            <button
              type="button"
              onClick={handleSaveNewProfile}
              disabled={!newProfileName.trim()}
              className="px-3 py-1.5 rounded-lg text-xs font-semibold bg-mint-500 hover:bg-mint-600 disabled:opacity-50 text-slate-950 transition-all shadow-sm cursor-pointer"
            >
              {t.save}
            </button>
          </div>
        </div>
      )}

      {customProfiles.length === 0 && !isCreatingProfile && (
        <div className="p-6 rounded-2xl border border-dashed border-slate-200 dark:border-slate-800 text-center text-slate-500 dark:text-slate-400 space-y-3">
          <p className="text-xs font-medium">{t.noCustomProfiles}</p>
          <p className="text-[11px] text-slate-400 dark:text-slate-500 max-w-xs mx-auto">
            {t.noCustomProfilesDesc}
          </p>
          <button
            type="button"
            onClick={restoreDefaultProfiles}
            className="inline-flex items-center gap-1.5 px-3 py-1.5 rounded-xl bg-mint-500/15 text-mint-600 dark:text-mint-400 text-xs font-semibold hover:bg-mint-500/25 transition-colors cursor-pointer"
          >
            <RotateCcw className="w-3.5 h-3.5" />
            <span>{t.restoreDefaultProfiles}</span>
          </button>
        </div>
      )}

      {customProfiles.length > 0 && (
        <div className="grid grid-cols-1 gap-2.5">
          {customProfiles.map((profile) => {
            const isActive = activeCustomProfileId === profile.id;
            const isEditing = editingProfileId === profile.id;

            return (
              <div
                key={profile.id}
                onClick={() => {
                  if (!isEditing) applyCustomProfile(profile.id);
                }}
                className={`p-3 rounded-2xl border text-left transition-all group cursor-pointer ${
                  isActive
                    ? 'border-mint-500 bg-mint-500/10 text-slate-900 dark:text-white shadow-sm ring-1 ring-mint-500/30'
                    : 'border-slate-200 dark:border-slate-800 bg-white/70 dark:bg-slate-800/40 hover:bg-slate-100 dark:hover:bg-slate-800'
                }`}
              >
                {isEditing ? (
                  <div
                    className="flex items-center gap-1.5"
                    onClick={(e) => e.stopPropagation()}
                  >
                    <input
                      type="text"
                      aria-label={t.profileNamePlaceholder}
                      autoFocus
                      value={editingProfileName}
                      onChange={(e) => setEditingProfileName(e.target.value)}
                      onKeyDown={(e) => {
                        if (e.key === 'Enter') handleSaveRename(profile.id);
                        if (e.key === 'Escape') setEditingProfileId(null);
                      }}
                      className="px-2 py-1 text-xs rounded-lg border border-mint-500 bg-white dark:bg-slate-900 text-slate-900 dark:text-white focus:outline-none w-full"
                    />
                    <button
                      type="button"
                      onClick={() => handleSaveRename(profile.id)}
                      className="p-1 rounded-md bg-mint-500 text-slate-950 hover:bg-mint-600 cursor-pointer"
                      title={t.save}
                    >
                      <Check className="w-3.5 h-3.5" />
                    </button>
                    <button
                      type="button"
                      onClick={() => setEditingProfileId(null)}
                      className="p-1 rounded-md text-slate-500 dark:text-slate-400 hover:text-slate-600 dark:hover:text-slate-200 cursor-pointer"
                      title={t.cancel}
                    >
                      <X className="w-3.5 h-3.5" />
                    </button>
                  </div>
                ) : (
                  <>
                    <div className="flex items-center justify-between gap-2 min-h-[20px]">
                      <div className="font-semibold text-xs flex items-center gap-1.5 min-w-0">
                        <span className="truncate">{getProfileDisplayName(profile, t)}</span>
                        {isActive && (
                          <span className="w-1.5 h-1.5 rounded-full bg-mint-500 shrink-0" />
                        )}
                        {updatedFeedbackId === profile.id && (
                          <span className="text-[10px] text-mint-600 dark:text-mint-400 font-normal animate-fadeIn">
                            • {t.profileUpdated}
                          </span>
                        )}
                      </div>

                      <div className="flex items-center gap-1.5 shrink-0">
                        {profile.id !== 'preset_none' && (
                          <div className="flex items-center gap-0.5 opacity-0 group-hover:opacity-100 focus-within:opacity-100 transition-opacity">
                            <button
                              type="button"
                              onClick={(e) => handleUpdateProfile(profile.id, e)}
                              className="p-1 rounded-md text-slate-500 dark:text-slate-400 hover:text-mint-500 hover:bg-mint-500/10 transition-colors cursor-pointer"
                              title={t.updateProfileWithCurrent}
                            >
                              <Save className="w-3.5 h-3.5" />
                            </button>

                            <button
                              type="button"
                              onClick={(e) => {
                                e.stopPropagation();
                                setEditingProfileId(profile.id);
                                setEditingProfileName(getProfileDisplayName(profile, t));
                              }}
                              className="p-1 rounded-md text-slate-500 dark:text-slate-400 hover:text-slate-700 dark:hover:text-slate-200 hover:bg-slate-200/60 dark:hover:bg-slate-700 transition-colors cursor-pointer"
                              title={t.renameProfile}
                            >
                              <Edit2 className="w-3.5 h-3.5" />
                            </button>

                            <button
                              type="button"
                              onClick={(e) => {
                                e.stopPropagation();
                                deleteCustomProfile(profile.id);
                              }}
                              className="p-1 rounded-md text-slate-500 dark:text-slate-400 hover:text-red-500 hover:bg-red-500/10 transition-colors opacity-0 group-hover:opacity-100 focus:opacity-100 cursor-pointer"
                              title={t.deleteProfile}
                            >
                              <Trash2 className="w-3.5 h-3.5" />
                            </button>
                          </div>
                        )}

                        {profile.options.format !== 'Original' && (
                          <span
                            className={`px-1.5 py-0.5 rounded text-[10px] font-mono font-bold uppercase tracking-wider ${
                              isActive
                                ? 'bg-mint-500/20 text-mint-700 dark:text-mint-300'
                                : 'bg-slate-200/90 dark:bg-slate-700/80 text-slate-700 dark:text-slate-200'
                            }`}
                          >
                            {profile.options.format}
                          </span>
                        )}

                        {isActive && <Check className="w-4 h-4 text-mint-500 shrink-0" />}
                      </div>
                    </div>

                    {renderProfileSummary(profile.options)}
                  </>
                )}
              </div>
            );
          })}
        </div>
      )}
    </div>
  );
};
