import { ChevronRight, Crop, FileText, Maximize2, ShieldCheck, Stamp } from '../../icons';
import { useFileMintStore } from '../../../store/useFileMintStore';
import { dimensionSummary, transformSummary } from './summary';

export type ImageDetail = 'resize' | 'manipulate' | 'watermark' | 'metadata' | 'to_pdf';

export function ImageSections({ onSelect }: { onSelect: (detail: ImageDetail) => void }) {
  const {
    imageOptions, files, activePreviewIndex, language, t, imagesToPdfOrder, imagesToPdfScope, imagesToPdfExcluded,
  } = useFileMintStore();
  const metadata = {
    RemoveGps: t.noGpsSummary,
    RemoveAll: t.configMetadataRemoved,
    KeepAll: t.configMetadataKept,
  };
  const gps = files[activePreviewIndex]?.hasGps && imageOptions.metadata_policy === 'KeepAll';
  const images = files.filter((file) => file.fileType === 'image');
  const excluded = new Set(imagesToPdfExcluded);
  const pages = imagesToPdfScope === 'current' ? 1 : images.filter((file) => !excluded.has(file.path)).length;
  const pdfSummary = images.length > 1 && (imagesToPdfOrder.length || pages !== images.length)
    ? `${pages} ${pages === 1 ? t.pageWord : t.pagesWord}` : '';
  const sections = [
    { id: 'resize', icon: Maximize2, label: t.configDimensions, summary: dimensionSummary(imageOptions, t, language) },
    { id: 'manipulate', icon: Crop, label: t.configTransform, summary: transformSummary(imageOptions, t) },
    { id: 'watermark', icon: Stamp, label: t.tabWatermark, summary: imageOptions.watermark?.text?.trim() ?? '' },
    { id: 'metadata', icon: ShieldCheck, label: t.tabPdfMetadata, summary: gps ? t.gpsDetectedBadge : metadata[imageOptions.metadata_policy] },
    { id: 'to_pdf', icon: FileText, label: t.tabImagesToPdf, summary: pdfSummary },
  ] as const;

  return (
    <div className="fm-config-folds">
      {sections.map(({ id, label, icon: Icon, summary }) => (
        <button
          key={id}
          type="button"
          data-section={id}
          aria-label={summary ? `${label} ${summary}` : label}
          className="fm-config-fold"
          onClick={() => onSelect(id)}
        >
          <Icon size={17} aria-hidden="true" />
          <span className="shrink-0">{label}</span>
          <small className="truncate" title={summary}>{summary}</small>
          <ChevronRight size={14} aria-hidden="true" />
        </button>
      ))}
    </div>
  );
}
