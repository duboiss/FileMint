import { useState } from 'react';
import { Bookmark, ChevronDown, Info, Plus, SlidersHorizontal } from '../../icons';
import { isPdfCompressionImpossible } from '../../destination/exportAction';
import { ProfilePicker } from './ProfilePicker';
import { PdfPresetsTab } from './PdfPresetsTab';
import { getPdfProfileDisplayName, useFileMintStore } from '../../../store/useFileMintStore';
import { CheckOption, SafetyNote, Segments } from '../Controls';
import { TargetSize } from '../TargetSize';
import { PdfOutputNameField } from './PdfOutputNameField';

export function CompressTab() {
  const state = useFileMintStore();
  const { pdfOptions, setPdfOptions, customPdfProfiles, activeCustomPdfProfileId, t } = state;
  const { target_size_kb: target } = pdfOptions;
  const [presetsOpen, setPresetsOpen] = useState(false);
  const alreadyOptimal = isPdfCompressionImpossible(state);
  const activeProfile = activeCustomPdfProfileId
    ? customPdfProfiles.find((profile) => profile.id === activeCustomPdfProfileId)
    : undefined;
  const activeProfileName = activeProfile
    ? getPdfProfileDisplayName(activeProfile, t)
    : t.presetCustom;

  return (
    <div className="space-y-3">
      <div>
        <button
          type="button"
          className="fm-config-profile"
          aria-expanded={presetsOpen}
          aria-controls="pdf-compression-profiles"
          title={t.tabPresets}
          onClick={() => setPresetsOpen((open) => !open)}
        >
          {activeProfile ? (
            <Bookmark size={18} className="text-(--fm-accent)" aria-hidden="true" />
          ) : (
            <SlidersHorizontal size={18} className="text-(--fm-accent)" aria-hidden="true" />
          )}
          <span className="flex-1 truncate text-left" title={activeProfileName}>
            {activeProfileName}
          </span>
          <ChevronDown className="fm-chevron text-(--fm-sub)" size={15} aria-hidden="true" />
        </button>
        <div id="pdf-compression-profiles" hidden={!presetsOpen}>
          {presetsOpen && <PdfPresetsTab onApplied={() => setPresetsOpen(false)} />}
        </div>
      </div>
      <Segments
        label={t.pdfProfileTitle}
        value={target ? 'target' : 'profile'}
        options={[
          { value: 'profile', label: t.pdfPresetProfiles },
          { value: 'target', label: t.compressionModeTargetSize },
        ]}
        onChange={(mode) => setPdfOptions({ target_size_kb: mode === 'target' ? target || 1024 : null })}
      />
      {target ? (
        <TargetSize mode="pdf" value={target} onChange={(target_size_kb) => setPdfOptions({ target_size_kb })} />
      ) : (
        <ProfilePicker />
      )}
      {alreadyOptimal && (
        <div role="status" className="flex items-start gap-2 rounded-lg border border-amber-500/30 bg-amber-500/10 px-3 py-2 text-[12px] leading-snug text-amber-700 dark:text-amber-300">
          <Info size={15} className="mt-0.5 shrink-0" aria-hidden="true" />
          <span>{t.pdfAlreadyOptimal}</span>
        </div>
      )}
      <details
        className="fm-section fm-advanced"
        onToggle={({ currentTarget }) => {
          if (currentTarget.open) currentTarget.scrollIntoView?.({ block: 'start' });
        }}
      >
        <summary>{t.advancedOptions}<Plus className="ml-auto" size={17} /></summary>
        <div className="mt-3 space-y-3">
          <CheckOption
            label={t.optimizeStructure}
            help={t.optimizeStructureDesc}
            checked={pdfOptions.optimize_structure}
            onChange={(optimize_structure) => setPdfOptions({ optimize_structure })}
          />
          <CheckOption
            label={t.recompressStreams}
            help={t.recompressStreamsDesc}
            checked={pdfOptions.recompress_images}
            onChange={(recompress_images) => setPdfOptions({ recompress_images })}
          />
        </div>
      </details>
      <PdfOutputNameField mode="compress" defaultValue="{nom}" />
      <SafetyNote>{t.pdfSafetyNote}</SafetyNote>
    </div>
  );
}
