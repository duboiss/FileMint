import { FileCheck, Files } from '../../icons';
import { useFileMintStore } from '../../../store/useFileMintStore';
import { SafetyNote, ToolIntro } from '../Controls';
import { PageRange } from './PageRange';

export function SplitTab() {
  const { pdfSplitAction, setPdfSplitAction, t } = useFileMintStore();
  const modes = [
    { id: 'single_pdf', icon: FileCheck, label: t.pdfSplitActionSingle, help: t.pdfSplitActionSingleDesc },
    { id: 'separate_pdfs', icon: Files, label: t.pdfSplitActionSeparate, help: t.pdfSplitActionSeparateDesc },
  ] as const;

  return (
    <div className="space-y-4">
      <ToolIntro title={t.pdfSplitTitle} description={t.pdfSplitDesc} />
      <fieldset className="space-y-2">
        <legend className="fm-label mb-2">{t.pdfSplitModeTitle}</legend>
        {modes.map(({ id, icon: Icon, label, help }) => (
          <button
            key={id}
            type="button"
            className="fm-option flex w-full items-start gap-2 text-left"
            aria-pressed={pdfSplitAction === id}
            onClick={() => setPdfSplitAction(id)}
          >
            <Icon className="mt-1.5 ml-1" size={16} aria-hidden="true" />
            <span className="py-1 pr-1">{label}<span className="fm-note mt-1 block">{help}</span></span>
          </button>
        ))}
      </fieldset>
      {pdfSplitAction === 'single_pdf' && <PageRange />}
      <SafetyNote>{t.pdfSafetyNote}</SafetyNote>
    </div>
  );
}
