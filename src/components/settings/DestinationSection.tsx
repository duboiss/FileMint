import React from 'react';
import { useFileMintStore } from '../../store/useFileMintStore';
import { open as openDialog } from '@tauri-apps/plugin-dialog';
import { Folder } from 'lucide-react';

export const DestinationSection: React.FC = () => {
  const { destinationConfig, setDestinationConfig, t } = useFileMintStore();

  const handleSelectDefaultCustomFolder = async () => {
    try {
      const selected = await openDialog({
        directory: true,
        multiple: false,
      });
      if (selected && typeof selected === 'string') {
        setDestinationConfig({ mode: { Custom: selected } });
      }
    } catch (err) {
      console.error(err);
    }
  };

  return (
    <div className="space-y-1.5">
      <h4 className="font-bold uppercase tracking-wider text-[10px] text-slate-400 dark:text-slate-500 flex items-center gap-1.5 px-1">
        <Folder className="w-3 h-3 text-mint-500" />
        <span>{t.exportLocationSection}</span>
      </h4>
      <div className="p-3 rounded-2xl border border-slate-200 dark:border-slate-800 bg-slate-50 dark:bg-slate-800/40 space-y-2">
        <div
          role="button"
          tabIndex={0}
          onClick={() => setDestinationConfig({ mode: 'FileMintSubfolder' })}
          onKeyDown={(e) => {
            if (e.key === 'Enter' || e.key === ' ') {
              e.preventDefault();
              setDestinationConfig({ mode: 'FileMintSubfolder' });
            }
          }}
          className={`p-2.5 rounded-xl border text-left transition-all cursor-pointer ${
            destinationConfig.mode === 'FileMintSubfolder'
              ? 'border-mint-500 bg-white dark:bg-slate-900 shadow-xs'
              : 'border-slate-200 dark:border-slate-700 bg-white/70 dark:bg-slate-800 hover:border-slate-300 dark:hover:border-slate-600'
          }`}
        >
          <div className="flex items-start gap-2.5">
            <div
              className={`mt-0.5 h-4 w-4 rounded-full border flex items-center justify-center shrink-0 ${
                destinationConfig.mode === 'FileMintSubfolder'
                  ? 'border-mint-500 bg-mint-500'
                  : 'border-slate-300 dark:border-slate-600'
              }`}
            >
              {destinationConfig.mode === 'FileMintSubfolder' && (
                <div className="h-1.5 w-1.5 rounded-full bg-white" />
              )}
            </div>
            <div className="flex-1 min-w-0">
              <div className="flex items-center justify-between gap-2 flex-wrap">
                <span className="font-semibold text-xs text-slate-800 dark:text-slate-100">
                  {t.modeSubfolder}
                </span>
                <span className="text-[10px] font-mono text-mint-600 dark:text-mint-400 font-semibold px-1.5 py-0.5 rounded bg-mint-500/10">
                  ./{destinationConfig.subfolder_name || 'FileMint'}/
                </span>
              </div>
              <p className="text-[11px] text-slate-500 dark:text-slate-400 mt-1 leading-snug">
                {t.modeSubfolderDesc}
              </p>

              {destinationConfig.mode === 'FileMintSubfolder' && (
                <div
                  className="mt-2 pt-2 border-t border-slate-200/70 dark:border-slate-800/70 flex items-center justify-between gap-2 flex-wrap"
                  onClick={(e) => e.stopPropagation()}
                >
                  <label className="text-[11px] font-medium text-slate-600 dark:text-slate-300">
                    {t.defaultSubfolderName} :
                  </label>
                  <div className="flex items-center gap-1.5">
                    <input
                      type="text"
                      aria-label={t.defaultSubfolderName}
                      value={destinationConfig.subfolder_name || 'FileMint'}
                      onChange={(e) =>
                        setDestinationConfig({ subfolder_name: e.target.value })
                      }
                      placeholder={t.subfolderNamePlaceholder}
                      className="w-36 px-2.5 py-1 rounded-lg border border-slate-300 dark:border-slate-700 bg-slate-50 dark:bg-slate-900 text-xs font-mono text-slate-800 dark:text-slate-100 placeholder:text-slate-400 focus:outline-none focus:ring-1 focus:ring-mint-500"
                    />
                    <span className="text-[10px] text-slate-500 dark:text-slate-400 font-mono">
                      ./{destinationConfig.subfolder_name || 'FileMint'}/
                    </span>
                  </div>
                </div>
              )}
            </div>
          </div>
        </div>

        <div
          role="button"
          tabIndex={0}
          onClick={() => setDestinationConfig({ mode: 'SameAsOriginal' })}
          onKeyDown={(e) => {
            if (e.key === 'Enter' || e.key === ' ') {
              e.preventDefault();
              setDestinationConfig({ mode: 'SameAsOriginal' });
            }
          }}
          className={`p-2.5 rounded-xl border text-left transition-all cursor-pointer ${
            destinationConfig.mode === 'SameAsOriginal'
              ? 'border-mint-500 bg-white dark:bg-slate-900 shadow-xs'
              : 'border-slate-200 dark:border-slate-700 bg-white/70 dark:bg-slate-800 hover:border-slate-300 dark:hover:border-slate-600'
          }`}
        >
          <div className="flex items-start gap-2.5">
            <div
              className={`mt-0.5 h-4 w-4 rounded-full border flex items-center justify-center shrink-0 ${
                destinationConfig.mode === 'SameAsOriginal'
                  ? 'border-mint-500 bg-mint-500'
                  : 'border-slate-300 dark:border-slate-600'
              }`}
            >
              {destinationConfig.mode === 'SameAsOriginal' && (
                <div className="h-1.5 w-1.5 rounded-full bg-white" />
              )}
            </div>
            <div className="flex-1 min-w-0">
              <span className="font-semibold text-xs text-slate-800 dark:text-slate-100 block">
                {t.modeSame}
              </span>
              <p className="text-[11px] text-slate-500 dark:text-slate-400 mt-1 leading-snug">
                {t.modeSameDesc}
              </p>
            </div>
          </div>
        </div>

        <div
          role="button"
          tabIndex={0}
          onClick={() => {
            if (typeof destinationConfig.mode !== 'object') {
              handleSelectDefaultCustomFolder();
            }
          }}
          onKeyDown={(e) => {
            if (e.key === 'Enter' || e.key === ' ') {
              e.preventDefault();
              if (typeof destinationConfig.mode !== 'object') {
                handleSelectDefaultCustomFolder();
              }
            }
          }}
          className={`p-2.5 rounded-xl border text-left transition-all cursor-pointer ${
            typeof destinationConfig.mode === 'object'
              ? 'border-mint-500 bg-white dark:bg-slate-900 shadow-xs'
              : 'border-slate-200 dark:border-slate-700 bg-white/70 dark:bg-slate-800 hover:border-slate-300 dark:hover:border-slate-600'
          }`}
        >
          <div className="flex items-start gap-2.5">
            <div
              className={`mt-0.5 h-4 w-4 rounded-full border flex items-center justify-center shrink-0 ${
                typeof destinationConfig.mode === 'object'
                  ? 'border-mint-500 bg-mint-500'
                  : 'border-slate-300 dark:border-slate-600'
              }`}
            >
              {typeof destinationConfig.mode === 'object' && (
                <div className="h-1.5 w-1.5 rounded-full bg-white" />
              )}
            </div>
            <div className="flex-1 min-w-0">
              <div className="flex items-center justify-between gap-2">
                <span className="font-semibold text-xs text-slate-800 dark:text-slate-100">
                  {t.modeCustom}
                </span>
                <button
                  type="button"
                  onClick={(e) => {
                    e.stopPropagation();
                    handleSelectDefaultCustomFolder();
                  }}
                  className="px-2.5 py-1 rounded-lg border border-slate-200 dark:border-slate-700 hover:bg-slate-100 dark:hover:bg-slate-800 text-slate-700 dark:text-slate-200 text-xs font-semibold flex items-center gap-1.5 shrink-0 transition-colors cursor-pointer"
                >
                  <Folder className="w-3.5 h-3.5 text-mint-500" />
                  <span>{t.chooseCustom}</span>
                </button>
              </div>
              {typeof destinationConfig.mode === 'object' ? (
                <div className="mt-1.5 p-1.5 px-2 rounded-lg bg-slate-100 dark:bg-slate-900 border border-slate-200 dark:border-slate-800 text-[11px] font-mono text-slate-700 dark:text-slate-200 break-all">
                  {destinationConfig.mode.Custom}
                </div>
              ) : (
                <p className="text-[11px] text-slate-500 dark:text-slate-400 mt-1 leading-snug">
                  {t.defaultCustomFolder}
                </p>
              )}
            </div>
          </div>
        </div>
      </div>
    </div>
  );
};
