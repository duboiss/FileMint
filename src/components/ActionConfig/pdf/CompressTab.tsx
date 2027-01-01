import { Plus } from '../../icons';
import { ProfilePicker } from './ProfilePicker';
import { useFileMintStore } from '../../../store/useFileMintStore';
import { CheckOption, SafetyNote, Segments } from '../Controls';
import { TargetSize } from '../TargetSize';

export function CompressTab() {
  const { pdfOptions, setPdfOptions, t } = useFileMintStore();
  const { target_size_kb: target } = pdfOptions;
  return (
    <div className="space-y-3">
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
      <SafetyNote>{t.pdfSafetyNote}</SafetyNote>
    </div>
  );
}
