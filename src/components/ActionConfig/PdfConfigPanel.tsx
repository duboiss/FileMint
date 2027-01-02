import { useRef, type KeyboardEvent } from 'react';
import { FileDown, Layers, Scissors, LayoutGrid, Image as ImageIcon, Stamp, Lock, ShieldCheck } from '../icons';
import { useFileMintStore } from '../../store/useFileMintStore';
import type { PdfToolMode } from '../../types';
import { ConfigPanel } from './ConfigPanel';
import { CompressTab } from './pdf/CompressTab';
import { MergeTab } from './pdf/MergeTab';
import { SplitTab } from './pdf/SplitTab';
import { OrganizeTab } from './pdf/OrganizeTab';
import { ToImageTab } from './pdf/ToImageTab';
import { WatermarkPanel } from './WatermarkPanel';
import { SecurityTab } from './pdf/SecurityTab';
import { MetadataTab } from './pdf/MetadataTab';
import { resetPdfTool } from './pdf/resetTool';

export function PdfConfigPanel() {
  const {
    files, pdfToolMode, setPdfToolMode, pdfOptions, pdfSplitAction, selectedPdfPages,
    activePdfTotalPages, pdfOrganizePages, watermarkOptions, defaultWatermarkText,
    pdfSecurityOptions, pdfMetadataStripOptions, t,
  } = useFileMintStore();
  const tabs = useRef<Array<HTMLButtonElement | null>>([]);
  const pdfCount = files.filter((file) => file.fileType === 'pdf').length;
  const partialPages = selectedPdfPages.length > 0 && selectedPdfPages.length < activePdfTotalPages;
  const changed: Partial<Record<PdfToolMode, boolean>> = {
    compress: Boolean(pdfOptions.target_size_kb) || pdfOptions.profile !== 'Balanced' ||
      !pdfOptions.optimize_structure || !pdfOptions.recompress_images,
    split: pdfSplitAction === 'separate_pdfs' || partialPages,
    organize: pdfOrganizePages.some((page, index) =>
      page.deleted || page.rotation_delta !== 0 || page.page_number !== index + 1 || Boolean(page.source_path)
    ),
    to_image: partialPages,
    watermark: !!watermarkOptions.text.trim() && watermarkOptions.text.trim() !== defaultWatermarkText.trim(),
    security: !!pdfSecurityOptions.password,
    metadata: !pdfMetadataStripOptions.strip_info || !pdfMetadataStripOptions.strip_xmp ||
      !pdfMetadataStripOptions.strip_thumbnails || pdfMetadataStripOptions.strip_annotations,
  };
  const tools = [
    { id: 'compress', label: t.tabPdfCompress, icon: FileDown, panel: <CompressTab /> },
    { id: 'merge', label: t.tabPdfMerge, icon: Layers, panel: <MergeTab /> },
    { id: 'split', label: t.tabPdfSplit, icon: Scissors, panel: <SplitTab /> },
    { id: 'organize', label: t.tabPdfOrganize, icon: LayoutGrid, panel: <OrganizeTab /> },
    { id: 'to_image', label: t.tabPdfToImage, icon: ImageIcon, panel: <ToImageTab /> },
    { id: 'watermark', label: t.tabWatermark, icon: Stamp, panel: <WatermarkPanel mode="pdf" /> },
    { id: 'security', label: t.tabPdfSecurity, icon: Lock, panel: <SecurityTab /> },
    { id: 'metadata', label: t.tabPdfMetadata, icon: ShieldCheck, panel: <MetadataTab /> },
  ] as const;

  function navigate(event: KeyboardEvent, index: number) {
    const count = tools.length;
    let next;
    switch (event.key) {
      case 'ArrowRight': next = (index + 1) % count; break;
      case 'ArrowLeft': next = (index + count - 1) % count; break;
      case 'ArrowDown': next = (index + 2) % count; break;
      case 'ArrowUp': next = (index + count - 2) % count; break;
      case 'Home': next = 0; break;
      case 'End': next = count - 1; break;
      default: return;
    }
    event.preventDefault();
    setPdfToolMode(tools[next].id);
    tabs.current[next]?.focus();
  }

  return (
    <ConfigPanel title={t.configPdfTitle} onReset={resetPdfTool}>
      <div role="tablist" aria-label="PDF" className="fm-pdf-tools">
        {tools.map(({ id, label, icon: Icon }, index) => (
          <button
            key={id}
            ref={(node) => { tabs.current[index] = node; }}
            type="button"
            id={`pdf-tab-${id}`}
            role="tab"
            aria-selected={pdfToolMode === id}
            aria-controls={`pdf-tabpanel-${id}`}
            tabIndex={pdfToolMode === id ? 0 : -1}
            onClick={() => setPdfToolMode(id)}
            onKeyDown={(event) => navigate(event, index)}
            title={label}
          >
            <Icon size={15} aria-hidden="true" />
            <span>{label}</span>
            {id === 'merge' && pdfCount > 0 && <span className="ml-auto text-[11px] tabular-nums">{pdfCount}</span>}
            {changed[id] && <span className="absolute top-1 right-1 size-1.5 rounded-full bg-(--fm-accent)" />}
          </button>
        ))}
      </div>
      {tools.map(({ id, panel }) => (
        <div
          key={id}
          role="tabpanel"
          id={`pdf-tabpanel-${id}`}
          aria-labelledby={`pdf-tab-${id}`}
          hidden={pdfToolMode !== id}
        >
          {pdfToolMode === id && panel}
        </div>
      ))}
    </ConfigPanel>
  );
}
