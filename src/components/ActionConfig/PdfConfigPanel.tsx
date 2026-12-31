import React, { useRef } from 'react';
import { useFileMintStore } from '../../store/useFileMintStore';
import { PdfToolMode } from '../../types';
import {
  FileDown,
  Layers,
  Scissors,
  LayoutGrid,
  Image as ImageIcon,
  Stamp,
  Lock,
  Eraser,
} from 'lucide-react';
import { CompressTab } from './pdf/CompressTab';
import { MergeTab } from './pdf/MergeTab';
import { SplitTab } from './pdf/SplitTab';
import { OrganizeTab } from './pdf/OrganizeTab';
import { ToImageTab } from './pdf/ToImageTab';
import { WatermarkPanel } from './WatermarkPanel';
import { SecurityTab } from './pdf/SecurityTab';
import { MetadataTab } from './pdf/MetadataTab';

const PDF_TAB_ORDER: PdfToolMode[] = [
  'compress',
  'merge',
  'split',
  'organize',
  'to_image',
  'watermark',
  'security',
  'metadata',
];

export const PdfConfigPanel: React.FC = () => {
  const {
    files,
    pdfToolMode,
    setPdfToolMode,
    pdfOptions,
    pdfSplitAction,
    selectedPdfPages,
    activePdfTotalPages,
    pdfOrganizePages,
    watermarkOptions,
    defaultWatermarkText,
    pdfSecurityOptions,
    pdfMetadataStripOptions,
    t,
  } = useFileMintStore();
  const pdfFiles = files.filter((f) => f.fileType === 'pdf');
  const tabRefs = useRef<Partial<Record<PdfToolMode, HTMLButtonElement | null>>>({});

  const hasActiveCompress =
    Boolean(pdfOptions.target_size_kb) ||
    pdfOptions.profile !== 'Balanced' ||
    !pdfOptions.optimize_structure ||
    !pdfOptions.recompress_images;
  const hasPartialPages =
    activePdfTotalPages > 0 &&
    selectedPdfPages.length > 0 &&
    selectedPdfPages.length < activePdfTotalPages;
  const hasActiveSplit = pdfSplitAction === 'separate_pdfs' || hasPartialPages;
  const hasActiveOrganize = pdfOrganizePages.some(
    (p, idx) => p.deleted || p.rotation_delta !== 0 || p.page_number !== idx + 1
  );
  const hasActiveWatermark =
    watermarkOptions.text.trim().length > 0 &&
    watermarkOptions.text.trim() !== defaultWatermarkText.trim();
  const hasActiveSecurity = pdfSecurityOptions.password.length > 0;
  const hasActiveMetadata =
    !pdfMetadataStripOptions.strip_info ||
    !pdfMetadataStripOptions.strip_xmp ||
    !pdfMetadataStripOptions.strip_thumbnails ||
    pdfMetadataStripOptions.strip_annotations;

  const ActiveDot = () => (
    <span className="absolute top-1.5 right-1.5 w-1.5 h-1.5 rounded-full bg-mint-500 animate-pulse shrink-0" />
  );

  const handleTabKeyDown = (e: React.KeyboardEvent<HTMLButtonElement>, currentIndex: number) => {
    let nextIndex = -1;
    if (e.key === 'ArrowRight') nextIndex = (currentIndex + 1) % PDF_TAB_ORDER.length;
    else if (e.key === 'ArrowLeft')
      nextIndex = (currentIndex - 1 + PDF_TAB_ORDER.length) % PDF_TAB_ORDER.length;
    else if (e.key === 'Home') nextIndex = 0;
    else if (e.key === 'End') nextIndex = PDF_TAB_ORDER.length - 1;
    if (nextIndex < 0) return;

    e.preventDefault();
    const nextMode = PDF_TAB_ORDER[nextIndex];
    setPdfToolMode(nextMode);
    tabRefs.current[nextMode]?.focus();
  };

  return (
    <div className="flex flex-col h-full bg-white/50 dark:bg-slate-900/40 p-5 overflow-y-auto scrollbar-stable select-none space-y-5">
      {/* Main PDF Tool Mode Tabs (4x2 balanced grid matching ImageConfigPanel) */}
      <div
        role="tablist"
        aria-label="PDF"
        className="grid grid-cols-4 p-1 gap-1 bg-slate-200/50 dark:bg-slate-800/60 rounded-2xl border border-slate-300/40 dark:border-slate-700/50 text-[10px] font-semibold shadow-inner"
      >
        <button
          ref={(el) => {
            tabRefs.current.compress = el;
          }}
          id="pdf-tab-compress"
          type="button"
          role="tab"
          aria-selected={pdfToolMode === 'compress'}
          aria-controls="pdf-tabpanel-compress"
          tabIndex={pdfToolMode === 'compress' ? 0 : -1}
          onClick={() => setPdfToolMode('compress')}
          onKeyDown={(e) => handleTabKeyDown(e, 0)}
          title={t.tabPdfCompress}
          className={`py-2 px-1 rounded-xl transition-all cursor-pointer flex flex-col items-center justify-center gap-1 min-w-0 focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-mint-500 ${
            pdfToolMode === 'compress'
              ? 'bg-white dark:bg-slate-900 text-slate-900 dark:text-white shadow-sm ring-1 ring-slate-200 dark:ring-slate-800 font-bold'
              : 'text-slate-500 hover:text-slate-700 dark:hover:text-slate-300'
          }`}
        >
          <FileDown className="w-3.5 h-3.5 text-mint-500 shrink-0" aria-hidden="true" />
          <span className="truncate max-w-full">{t.tabPdfCompress}</span>
          {hasActiveCompress && <ActiveDot />}
        </button>

        <button
          ref={(el) => {
            tabRefs.current.merge = el;
          }}
          id="pdf-tab-merge"
          type="button"
          role="tab"
          aria-selected={pdfToolMode === 'merge'}
          aria-controls="pdf-tabpanel-merge"
          tabIndex={pdfToolMode === 'merge' ? 0 : -1}
          onClick={() => setPdfToolMode('merge')}
          onKeyDown={(e) => handleTabKeyDown(e, 1)}
          title={t.tabPdfMerge}
          className={`py-2 px-1 rounded-xl transition-all cursor-pointer flex flex-col items-center justify-center gap-1 relative min-w-0 focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-mint-500 ${
            pdfToolMode === 'merge'
              ? 'bg-white dark:bg-slate-900 text-slate-900 dark:text-white shadow-sm ring-1 ring-slate-200 dark:ring-slate-800 font-bold'
              : 'text-slate-500 hover:text-slate-700 dark:hover:text-slate-300'
          }`}
        >
          <Layers className="w-3.5 h-3.5 text-blue-500 shrink-0" aria-hidden="true" />
          <span className="truncate max-w-full">{t.tabPdfMerge}</span>
          {pdfFiles.length > 0 && (
            <span
              className={`absolute top-1 right-1 text-[8px] px-1 py-0 rounded-full font-bold font-mono leading-tight ${
                pdfFiles.length >= 2
                  ? 'bg-mint-500 text-slate-950'
                  : 'bg-slate-300 dark:bg-slate-700 text-slate-600 dark:text-slate-300'
              }`}
            >
              {pdfFiles.length}
            </span>
          )}
        </button>

        <button
          ref={(el) => {
            tabRefs.current.split = el;
          }}
          id="pdf-tab-split"
          type="button"
          role="tab"
          aria-selected={pdfToolMode === 'split'}
          aria-controls="pdf-tabpanel-split"
          tabIndex={pdfToolMode === 'split' ? 0 : -1}
          onClick={() => setPdfToolMode('split')}
          onKeyDown={(e) => handleTabKeyDown(e, 2)}
          title={t.tabPdfSplit}
          className={`py-2 px-1 rounded-xl transition-all cursor-pointer flex flex-col items-center justify-center gap-1 min-w-0 focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-mint-500 ${
            pdfToolMode === 'split'
              ? 'bg-white dark:bg-slate-900 text-slate-900 dark:text-white shadow-sm ring-1 ring-slate-200 dark:ring-slate-800 font-bold'
              : 'text-slate-500 hover:text-slate-700 dark:hover:text-slate-300'
          }`}
        >
          <Scissors className="w-3.5 h-3.5 text-amber-500 shrink-0" aria-hidden="true" />
          <span className="truncate max-w-full">{t.tabPdfSplit}</span>
          {hasActiveSplit && <ActiveDot />}
        </button>

        <button
          ref={(el) => {
            tabRefs.current.organize = el;
          }}
          id="pdf-tab-organize"
          type="button"
          role="tab"
          aria-selected={pdfToolMode === 'organize'}
          aria-controls="pdf-tabpanel-organize"
          tabIndex={pdfToolMode === 'organize' ? 0 : -1}
          onClick={() => setPdfToolMode('organize')}
          onKeyDown={(e) => handleTabKeyDown(e, 3)}
          title={t.tabPdfOrganize}
          className={`py-2 px-1 rounded-xl transition-all cursor-pointer flex flex-col items-center justify-center gap-1 min-w-0 focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-mint-500 ${
            pdfToolMode === 'organize'
              ? 'bg-white dark:bg-slate-900 text-slate-900 dark:text-white shadow-sm ring-1 ring-slate-200 dark:ring-slate-800 font-bold'
              : 'text-slate-500 hover:text-slate-700 dark:hover:text-slate-300'
          }`}
        >
          <LayoutGrid className="w-3.5 h-3.5 text-cyan-500 shrink-0" aria-hidden="true" />
          <span className="truncate max-w-full">{t.tabPdfOrganize}</span>
          {hasActiveOrganize && <ActiveDot />}
        </button>

        <button
          ref={(el) => {
            tabRefs.current.to_image = el;
          }}
          id="pdf-tab-to_image"
          type="button"
          role="tab"
          aria-selected={pdfToolMode === 'to_image'}
          aria-controls="pdf-tabpanel-to_image"
          tabIndex={pdfToolMode === 'to_image' ? 0 : -1}
          onClick={() => setPdfToolMode('to_image')}
          onKeyDown={(e) => handleTabKeyDown(e, 4)}
          title={t.tabPdfToImage}
          className={`py-2 px-1 rounded-xl transition-all cursor-pointer flex flex-col items-center justify-center gap-1 min-w-0 focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-mint-500 ${
            pdfToolMode === 'to_image'
              ? 'bg-white dark:bg-slate-900 text-slate-900 dark:text-white shadow-sm ring-1 ring-slate-200 dark:ring-slate-800 font-bold'
              : 'text-slate-500 hover:text-slate-700 dark:hover:text-slate-300'
          }`}
        >
          <ImageIcon className="w-3.5 h-3.5 text-indigo-500 shrink-0" aria-hidden="true" />
          <span className="truncate max-w-full">{t.tabPdfToImage}</span>
          {hasPartialPages && <ActiveDot />}
        </button>

        <button
          ref={(el) => {
            tabRefs.current.watermark = el;
          }}
          id="pdf-tab-watermark"
          type="button"
          role="tab"
          aria-selected={pdfToolMode === 'watermark'}
          aria-controls="pdf-tabpanel-watermark"
          tabIndex={pdfToolMode === 'watermark' ? 0 : -1}
          onClick={() => setPdfToolMode('watermark')}
          onKeyDown={(e) => handleTabKeyDown(e, 5)}
          title={t.tabWatermark}
          className={`py-2 px-1 rounded-xl transition-all cursor-pointer flex flex-col items-center justify-center gap-1 min-w-0 focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-mint-500 ${
            pdfToolMode === 'watermark'
              ? 'bg-white dark:bg-slate-900 text-slate-900 dark:text-white shadow-sm ring-1 ring-slate-200 dark:ring-slate-800 font-bold'
              : 'text-slate-500 hover:text-slate-700 dark:hover:text-slate-300'
          }`}
        >
          <Stamp className="w-3.5 h-3.5 text-rose-500 shrink-0" aria-hidden="true" />
          <span className="truncate max-w-full">{t.tabWatermark}</span>
          {hasActiveWatermark && <ActiveDot />}
        </button>

        <button
          ref={(el) => {
            tabRefs.current.security = el;
          }}
          id="pdf-tab-security"
          type="button"
          role="tab"
          aria-selected={pdfToolMode === 'security'}
          aria-controls="pdf-tabpanel-security"
          tabIndex={pdfToolMode === 'security' ? 0 : -1}
          onClick={() => setPdfToolMode('security')}
          onKeyDown={(e) => handleTabKeyDown(e, 6)}
          title={t.tabPdfSecurity}
          className={`py-2 px-1 rounded-xl transition-all cursor-pointer flex flex-col items-center justify-center gap-1 min-w-0 focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-mint-500 ${
            pdfToolMode === 'security'
              ? 'bg-white dark:bg-slate-900 text-slate-900 dark:text-white shadow-sm ring-1 ring-slate-200 dark:ring-slate-800 font-bold'
              : 'text-slate-500 hover:text-slate-700 dark:hover:text-slate-300'
          }`}
        >
          <Lock className="w-3.5 h-3.5 text-emerald-500 shrink-0" aria-hidden="true" />
          <span className="truncate max-w-full">{t.tabPdfSecurity}</span>
          {hasActiveSecurity && <ActiveDot />}
        </button>

        <button
          ref={(el) => {
            tabRefs.current.metadata = el;
          }}
          id="pdf-tab-metadata"
          type="button"
          role="tab"
          aria-selected={pdfToolMode === 'metadata'}
          aria-controls="pdf-tabpanel-metadata"
          tabIndex={pdfToolMode === 'metadata' ? 0 : -1}
          onClick={() => setPdfToolMode('metadata')}
          onKeyDown={(e) => handleTabKeyDown(e, 7)}
          title={t.tabPdfMetadata}
          className={`py-2 px-1 rounded-xl transition-all cursor-pointer flex flex-col items-center justify-center gap-1 min-w-0 focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-mint-500 ${
            pdfToolMode === 'metadata'
              ? 'bg-white dark:bg-slate-900 text-slate-900 dark:text-white shadow-sm ring-1 ring-slate-200 dark:ring-slate-800 font-bold'
              : 'text-slate-500 hover:text-slate-700 dark:hover:text-slate-300'
          }`}
        >
          <Eraser className="w-3.5 h-3.5 text-violet-500 shrink-0" aria-hidden="true" />
          <span className="truncate max-w-full">{t.tabPdfMetadata}</span>
          {hasActiveMetadata && <ActiveDot />}
        </button>
      </div>

      <div
        role="tabpanel"
        id={`pdf-tabpanel-${pdfToolMode}`}
        aria-labelledby={`pdf-tab-${pdfToolMode}`}
      >
        {pdfToolMode === 'compress' && <CompressTab />}
        {pdfToolMode === 'merge' && <MergeTab />}
        {pdfToolMode === 'split' && <SplitTab />}
        {pdfToolMode === 'organize' && <OrganizeTab />}
        {pdfToolMode === 'to_image' && <ToImageTab />}
        {pdfToolMode === 'watermark' && <WatermarkPanel mode="pdf" />}
        {pdfToolMode === 'security' && <SecurityTab />}
        {pdfToolMode === 'metadata' && <MetadataTab />}
      </div>
    </div>
  );
};
