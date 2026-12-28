import React, { useState, useEffect, useRef } from 'react';
import { useFileMintStore } from '../../store/useFileMintStore';
import { ImageConfigTab } from '../../types';
import { PresetsTab } from './image/PresetsTab';
import { ManipulateTab } from './image/ManipulateTab';
import { ResizeTab } from './image/ResizeTab';
import { CompressTab } from './image/CompressTab';
import { ConvertTab } from './image/ConvertTab';

const IMAGE_TAB_ORDER: ImageConfigTab[] = ['presets', 'resize', 'compress', 'manipulate', 'convert'];

export const ImageConfigPanel: React.FC = () => {
  const { imageOptions, defaultImageTab, t } = useFileMintStore();
  const [activeTab, setActiveTab] = useState<ImageConfigTab>(defaultImageTab);
  const tabRefs = useRef<Partial<Record<ImageConfigTab, HTMLButtonElement | null>>>({});

  useEffect(() => {
    setActiveTab(defaultImageTab);
  }, [defaultImageTab]);

  const activeColorFilter =
    imageOptions.color_filter || (imageOptions.grayscale ? 'grayscale' : 'none');

  const hasActiveManipulations =
    (imageOptions.rotation || 0) !== 0 ||
    imageOptions.flip_horizontal ||
    imageOptions.flip_vertical ||
    activeColorFilter !== 'none';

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
    setActiveTab(nextTab);
    tabRefs.current[nextTab]?.focus();
  };

  return (
    <div className="flex flex-col h-full bg-white/50 dark:bg-slate-900/40 px-4 pt-4 pb-5 overflow-y-auto select-none">
      <div
        role="tablist"
        aria-label={t.tabPresets}
        className="flex items-center gap-1.5 p-1.5 bg-slate-200/50 dark:bg-slate-800/60 rounded-2xl mb-5 text-[11px] font-semibold border border-slate-300/40 dark:border-slate-700/50 shadow-inner"
      >
        {(
          [
            { id: 'presets', label: t.tabPresets },
            { id: 'resize', label: t.tabResize },
            { id: 'compress', label: t.tabCompress },
            { id: 'manipulate', label: t.tabManipulate, hasBadge: hasActiveManipulations },
            { id: 'convert', label: t.tabConvert },
          ] as Array<{ id: ImageConfigTab; label: string; hasBadge?: boolean }>
        ).map((tab, index) => {
          const isActive = activeTab === tab.id;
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
              onClick={() => setActiveTab(tab.id as ImageConfigTab)}
              onKeyDown={(e) => handleTabKeyDown(e, index)}
              title={tab.label}
              className={`flex-auto min-w-0 py-2 px-1.5 rounded-xl transition-all relative flex items-center justify-center cursor-pointer select-none focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-mint-500 ${
                isActive
                  ? 'bg-white dark:bg-slate-900 text-slate-900 dark:text-white font-bold shadow-sm shadow-slate-900/10 dark:shadow-black/40 border border-slate-200/90 dark:border-slate-700/90 ring-1 ring-slate-200 dark:ring-slate-800'
                  : 'text-slate-600 dark:text-slate-400 hover:text-slate-900 dark:hover:text-slate-100 hover:bg-white/50 dark:hover:bg-slate-700/40 font-medium'
              }`}
            >
              <span className="tracking-tight truncate text-[10.5px] xl:text-[11px]">{tab.label}</span>
              {tab.hasBadge && (
                <span className="ml-1 w-1.5 h-1.5 rounded-full bg-mint-500 animate-pulse shrink-0" />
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
      </div>
    </div>
  );
};
