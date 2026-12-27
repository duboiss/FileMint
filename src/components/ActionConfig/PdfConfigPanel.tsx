import React from 'react';
import { useFileMintStore } from '../../store/useFileMintStore';
import { FileDown, Layers, Scissors, Image as ImageIcon } from 'lucide-react';
import { CompressTab } from './pdf/CompressTab';
import { MergeTab } from './pdf/MergeTab';
import { SplitTab } from './pdf/SplitTab';
import { ToImageTab } from './pdf/ToImageTab';

export const PdfConfigPanel: React.FC = () => {
  const { files, pdfToolMode, setPdfToolMode, t } = useFileMintStore();
  const pdfFiles = files.filter((f) => f.fileType === 'pdf');

  return (
    <div className="flex flex-col h-full bg-white/50 dark:bg-slate-900/40 p-5 overflow-y-auto select-none space-y-5">
      {/* Top Main PDF Tool Mode Tabs: Compresser | Fusionner | Découper | Images */}
      <div
        role="tablist"
        aria-label="PDF"
        className="grid grid-cols-4 p-1 gap-0.5 bg-slate-200/50 dark:bg-slate-800/60 rounded-2xl border border-slate-300/40 dark:border-slate-700/50 text-[10px] font-semibold shadow-inner"
      >
        <button
          type="button"
          role="tab"
          aria-selected={pdfToolMode === 'compress'}
          onClick={() => setPdfToolMode('compress')}
          title={t.tabPdfCompress}
          className={`py-2 px-1 rounded-xl transition-all cursor-pointer flex flex-col items-center justify-center gap-1 min-w-0 focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-mint-500 ${
            pdfToolMode === 'compress'
              ? 'bg-white dark:bg-slate-900 text-slate-900 dark:text-white shadow-sm ring-1 ring-slate-200 dark:ring-slate-800 font-bold'
              : 'text-slate-500 hover:text-slate-700 dark:hover:text-slate-300'
          }`}
        >
          <FileDown className="w-3.5 h-3.5 text-mint-500 shrink-0" />
          <span className="truncate max-w-full">{t.tabPdfCompress}</span>
        </button>

        <button
          type="button"
          role="tab"
          aria-selected={pdfToolMode === 'merge'}
          onClick={() => setPdfToolMode('merge')}
          title={t.tabPdfMerge}
          className={`py-2 px-1 rounded-xl transition-all cursor-pointer flex flex-col items-center justify-center gap-1 relative min-w-0 focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-mint-500 ${
            pdfToolMode === 'merge'
              ? 'bg-white dark:bg-slate-900 text-slate-900 dark:text-white shadow-sm ring-1 ring-slate-200 dark:ring-slate-800 font-bold'
              : 'text-slate-500 hover:text-slate-700 dark:hover:text-slate-300'
          }`}
        >
          <Layers className="w-3.5 h-3.5 text-blue-500 shrink-0" />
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
          type="button"
          role="tab"
          aria-selected={pdfToolMode === 'split'}
          onClick={() => setPdfToolMode('split')}
          title={t.tabPdfSplit}
          className={`py-2 px-1 rounded-xl transition-all cursor-pointer flex flex-col items-center justify-center gap-1 min-w-0 focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-mint-500 ${
            pdfToolMode === 'split'
              ? 'bg-white dark:bg-slate-900 text-slate-900 dark:text-white shadow-sm ring-1 ring-slate-200 dark:ring-slate-800 font-bold'
              : 'text-slate-500 hover:text-slate-700 dark:hover:text-slate-300'
          }`}
        >
          <Scissors className="w-3.5 h-3.5 text-amber-500 shrink-0" />
          <span className="truncate max-w-full">{t.tabPdfSplit}</span>
        </button>

        <button
          type="button"
          role="tab"
          aria-selected={pdfToolMode === 'to_image'}
          onClick={() => setPdfToolMode('to_image')}
          title={t.tabPdfToImage}
          className={`py-2 px-1 rounded-xl transition-all cursor-pointer flex flex-col items-center justify-center gap-1 min-w-0 focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-mint-500 ${
            pdfToolMode === 'to_image'
              ? 'bg-white dark:bg-slate-900 text-slate-900 dark:text-white shadow-sm ring-1 ring-slate-200 dark:ring-slate-800 font-bold'
              : 'text-slate-500 hover:text-slate-700 dark:hover:text-slate-300'
          }`}
        >
          <ImageIcon className="w-3.5 h-3.5 text-indigo-500 shrink-0" />
          <span className="truncate max-w-full">{t.tabPdfToImage}</span>
        </button>
      </div>

      {pdfToolMode === 'compress' && <CompressTab />}
      {pdfToolMode === 'merge' && <MergeTab />}
      {pdfToolMode === 'split' && <SplitTab />}
      {pdfToolMode === 'to_image' && <ToImageTab />}
    </div>
  );
};
