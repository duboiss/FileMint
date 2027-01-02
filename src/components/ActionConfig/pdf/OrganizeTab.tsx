import { FilePlus2, RotateCcw } from '../../icons';
import { useFileMintStore } from '../../../store/useFileMintStore';
import { SafetyNote, ToolIntro } from '../Controls';
import { insertPdfIntoOrganize } from './insertOrganizePdf';

export function OrganizeTab() {
  const { pdfOrganizePages, resetPdfOrganizePages, t } = useFileMintStore();
  const kept = pdfOrganizePages.filter((page) => !page.deleted).length;
  const deleted = pdfOrganizePages.length - kept;
  const changed = deleted > 0 || pdfOrganizePages.some((page, index) =>
    page.page_number !== index + 1 || page.rotation_delta !== 0 || Boolean(page.source_path)
  );

  return (
    <div className="space-y-4">
      <ToolIntro title={t.pdfOrganizeTitle} description={t.pdfOrganizeSubtitle} />
      <dl className="grid grid-cols-2 gap-2">
        <div className="rounded-lg bg-(--fm-field) p-2.5">
          <dt className="fm-note">{t.pdfOrganizeKeptLabel}</dt>
          <dd className="text-xl font-semibold text-(--fm-accent) tabular-nums">{kept}</dd>
        </div>
        <div className="rounded-lg bg-(--fm-field) p-2.5">
          <dt className="fm-note">{t.pdfOrganizeDeletedLabel}</dt>
          <dd className={`text-xl font-semibold tabular-nums ${deleted ? 'text-red-600 dark:text-red-400' : 'text-(--fm-muted)'}`}>
            {deleted}
          </dd>
        </div>
      </dl>
      <button type="button" onClick={() => void insertPdfIntoOrganize()} className="fm-option flex w-full items-center justify-center gap-2">
        <FilePlus2 size={15} aria-hidden="true" />
        {t.pdfOrganizeInsertPdf}
      </button>
      <p className="fm-note">{t.pdfOrganizeHelpText}</p>
      {changed && (
        <button type="button" onClick={resetPdfOrganizePages} className="fm-option flex w-full items-center justify-center gap-2">
          <RotateCcw size={15} aria-hidden="true" />
          {t.pdfOrganizeReset}
        </button>
      )}
      <SafetyNote>{t.pdfOrganizeSafetyNote}</SafetyNote>
    </div>
  );
}
