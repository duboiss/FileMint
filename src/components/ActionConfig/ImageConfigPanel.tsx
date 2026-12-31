import React, { useState, useEffect, useRef } from 'react';
import { useFileMintStore } from '../../store/useFileMintStore';
import { ImageConfigTab } from '../../types';
import {
  Sparkles,
  Maximize2,
  Minimize2,
  SlidersHorizontal,
  RefreshCw,
  Stamp,
  FilePlus2,
} from 'lucide-react';
import { PresetsTab } from './image/PresetsTab';
import { ManipulateTab } from './image/ManipulateTab';
import { ResizeTab } from './image/ResizeTab';
import { CompressTab } from './image/CompressTab';
import { ConvertTab } from './image/ConvertTab';
import { WatermarkPanel } from './WatermarkPanel';
import { ToPdfTab } from './image/ToPdfTab';

const IMAGE_TAB_ORDER: ImageConfigTab[] = [
  'presets',
  'resize',
  'compress',
  'manipulate',
  'convert',
  'watermark',
  'to_pdf',
];

export const ImageConfigPanel: React.FC = () => {
  const {
    files,
    imageOptions,
    selectedImagePreset,
    activeCustomProfileId,
    defaultImageTab,
    setActiveImageTab,
    watermarkOptions,
    defaultWatermarkText,
    imagesToPdfOrder,
    t,
  } = useFileMintStore();
  const [activeTab, setActiveTab] = useState<ImageConfigTab>(defaultImageTab);
  const tabRefs = useRef<Partial<Record<ImageConfigTab, HTMLButtonElement | null>>>({});

  const selectTab = (tab: ImageConfigTab) => {
    setActiveTab(tab);
    setActiveImageTab(tab);
  };

  useEffect(() => {
    setActiveTab(defaultImageTab);
    setActiveImageTab(defaultImageTab);
    return () => {
      // Reset when leaving ImageConfigPanel so PDF views never inherit watermark tab
      setActiveImageTab('presets');
    };
  }, [defaultImageTab, setActiveImageTab]);

  const activeColorFilter =
    imageOptions.color_filter || (imageOptions.grayscale ? 'grayscale' : 'none');

  const hasActiveManipulations =
    (imageOptions.rotation || 0) % 360 !== 0 ||
    imageOptions.flip_horizontal ||
    imageOptions.flip_vertical ||
    activeColorFilter !== 'none';

  const hasActivePresets =
    (Boolean(activeCustomProfileId) &&
      activeCustomProfileId !== 'preset_none' &&
      activeCustomProfileId !== 'none' &&
      activeCustomProfileId !== 'custom') ||
    (Boolean(selectedImagePreset) &&
      selectedImagePreset !== 'preset_none' &&
      selectedImagePreset !== 'none' &&
      selectedImagePreset !== 'custom');

  const rm = imageOptions.resize_mode;
  const hasActiveResize = Boolean(
    rm &&
      ((rm.Percentage && rm.Percentage.percent !== 100) ||
        rm.Exact ||
        rm.MaxBounds)
  );

  const hasActiveCompress = imageOptions.compress !== false;
  const hasActiveConvert =
    imageOptions.format !== 'Original' || imageOptions.metadata_policy !== 'KeepAll';
  const hasActiveWatermark =
    watermarkOptions.text.trim().length > 0 &&
    watermarkOptions.text.trim() !== defaultWatermarkText.trim();
  const hasActiveToPdf =
    files.filter((f) => f.fileType === 'image').length >= 2 && imagesToPdfOrder.length > 0;

  const handleTabKeyDown = (e: React.KeyboardEvent<HTMLButtonElement>, currentIndex: number) => {
    let nextIndex = -1;
    if (e.key === 'ArrowRight') nextIndex = (currentIndex + 1) % IMAGE_TAB_ORDER.length;
    else if (e.key === 'ArrowLeft')
      nextIndex = (currentIndex - 1 + IMAGE_TAB_ORDER.length) % IMAGE_TAB_ORDER.length;
    else if (e.key === 'Home') nextIndex = 0;
    else if (e.key === 'End') nextIndex = IMAGE_TAB_ORDER.length - 1;
    if (nextIndex < 0) return;

    e.preventDefault();
    const nextTab = IMAGE_TAB_ORDER[nextIndex];
    selectTab(nextTab);
    tabRefs.current[nextTab]?.focus();
  };

  const tabs: Array<{
    id: ImageConfigTab;
    label: string;
    icon: typeof Sparkles;
    iconClass: string;
    hasBadge?: boolean;
  }> = [
    { id: 'presets', label: t.tabPresets, icon: Sparkles, iconClass: 'text-mint-500', hasBadge: hasActivePresets },
    { id: 'resize', label: t.tabResize, icon: Maximize2, iconClass: 'text-blue-500', hasBadge: hasActiveResize },
    { id: 'compress', label: t.tabCompress, icon: Minimize2, iconClass: 'text-amber-500', hasBadge: hasActiveCompress },
    {
      id: 'manipulate',
      label: t.tabManipulate,
      icon: SlidersHorizontal,
      iconClass: 'text-cyan-500',
      hasBadge: hasActiveManipulations,
    },
    { id: 'convert', label: t.tabConvert, icon: RefreshCw, iconClass: 'text-indigo-500', hasBadge: hasActiveConvert },
    { id: 'watermark', label: t.tabWatermark, icon: Stamp, iconClass: 'text-rose-500', hasBadge: hasActiveWatermark },
    { id: 'to_pdf', label: t.tabImagesToPdf, icon: FilePlus2, iconClass: 'text-emerald-500', hasBadge: hasActiveToPdf },
  ];

  return (
    <div className="flex flex-col h-full bg-white/50 dark:bg-slate-900/40 p-5 overflow-y-auto scrollbar-stable select-none space-y-5">
      <div
        role="tablist"
        aria-label={t.tabPresets}
        className="grid grid-cols-4 p-1 gap-1 bg-slate-200/50 dark:bg-slate-800/60 rounded-2xl border border-slate-300/40 dark:border-slate-700/50 text-[10px] font-semibold shadow-inner"
      >
        {tabs.map((tab, index) => {
          const isActive = activeTab === tab.id;
          const Icon = tab.icon;
          return (
            <button
              key={tab.id}
              ref={(el) => {
                tabRefs.current[tab.id] = el;
              }}
              id={`image-tab-${tab.id}`}
              type="button"
              role="tab"
              aria-selected={isActive}
              aria-controls={`image-tabpanel-${tab.id}`}
              tabIndex={isActive ? 0 : -1}
              onClick={() => selectTab(tab.id)}
              onKeyDown={(e) => handleTabKeyDown(e, index)}
              title={tab.label}
              className={`py-2 px-1 rounded-xl transition-all cursor-pointer flex flex-col items-center justify-center gap-1 relative min-w-0 focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-mint-500 ${
                isActive
                  ? 'bg-white dark:bg-slate-900 text-slate-900 dark:text-white shadow-sm ring-1 ring-slate-200 dark:ring-slate-800 font-bold'
                  : 'text-slate-500 hover:text-slate-700 dark:hover:text-slate-300'
              }`}
            >
              <Icon className={`w-3.5 h-3.5 ${tab.iconClass} shrink-0`} aria-hidden="true" />
              <span className="truncate max-w-full">{tab.label}</span>
              {tab.hasBadge && (
                <span className="absolute top-1.5 right-1.5 w-1.5 h-1.5 rounded-full bg-mint-500 shrink-0" />
              )}
            </button>
          );
        })}
      </div>

      <div
        role="tabpanel"
        id={`image-tabpanel-${activeTab}`}
        aria-labelledby={`image-tab-${activeTab}`}
      >
        {activeTab === 'presets' && <PresetsTab />}
        {activeTab === 'manipulate' && <ManipulateTab />}
        {activeTab === 'resize' && <ResizeTab />}
        {activeTab === 'compress' && <CompressTab />}
        {activeTab === 'convert' && <ConvertTab />}
        {activeTab === 'watermark' && <WatermarkPanel mode="image" />}
        {activeTab === 'to_pdf' && <ToPdfTab />}
      </div>
    </div>
  );
};
