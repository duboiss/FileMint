import { useState } from 'react';
import { Check, ChevronDown, Copy } from '../icons';
import type { TranslationDictionary } from '../../i18n/translations';
import { getPlatformOS } from '../../utils/platform';
import type { ContextMenuMode } from '../../types';

interface PlatformProps {
  wt: TranslationDictionary;
  selectedContextMenu: ContextMenuMode;
  setSelectedContextMenu: (mode: ContextMenuMode) => void;
}

export function WelcomePlatform({ wt, selectedContextMenu, setSelectedContextMenu }: PlatformProps) {
  const platform = getPlatformOS();
  const [copiedGatekeeper, setCopiedGatekeeper] = useState(false);
  const handleCopyGatekeeperCommand = async () => {
    try {
      await navigator.clipboard.writeText('xattr -cr /Applications/FileMint.app');
      setCopiedGatekeeper(true);
      setTimeout(() => setCopiedGatekeeper(false), 2500);
    } catch {}
  };

  return (
    <>
      {platform === 'windows' ? (
        <div className="w-full text-left space-y-1.5 mb-4">
          <label htmlFor="welcome-context-menu-select" className="text-xs font-semibold text-slate-700 dark:text-slate-300 block">
            {wt.contextMenuWelcomeTitle}
          </label>
          <div className="relative">
            <select
              id="welcome-context-menu-select"
              value={selectedContextMenu}
              onChange={(e) => setSelectedContextMenu(e.target.value as ContextMenuMode)}
              className="w-full py-2 px-3 pr-10 rounded-xl border border-slate-300 dark:border-slate-700 bg-slate-50 dark:bg-slate-800/80 text-sm font-medium focus:outline-none focus:border-mint-500 transition-colors cursor-pointer appearance-none text-slate-800 dark:text-slate-100"
            >
              <option value="modern">
                {wt.contextMenuModern} • {wt.contextMenuBadgeRecommended}
              </option>
              <option value="classic">{wt.contextMenuClassic}</option>
              <option value="disabled">{wt.contextMenuDisabled}</option>
            </select>
            <div className="pointer-events-none absolute inset-y-0 right-0 flex items-center px-3 text-slate-500 dark:text-slate-400">
              <ChevronDown size={16} />
            </div>
          </div>
          <span className="text-[11px] text-slate-500 dark:text-slate-400 block">
            {selectedContextMenu === 'modern' && wt.contextMenuModernDesc}
            {selectedContextMenu === 'classic' && wt.contextMenuClassicDesc}
            {selectedContextMenu === 'disabled' && wt.contextMenuDisabledDesc}
          </span>
        </div>
      ) : platform === 'macos' ? (
        <div className="w-full text-left space-y-2 mb-4 p-3 rounded-2xl bg-slate-50 dark:bg-slate-800/60 border border-slate-200 dark:border-slate-700/60">
          <ul className="text-[11px] text-slate-600 dark:text-slate-400 space-y-1 list-disc list-inside">
            <li>{wt.macOSDockFeature}</li>
            <li>{wt.macOSWatchFolderFeature}</li>
          </ul>
          <div className="pt-1.5 border-t border-slate-200/60 dark:border-slate-700/60 flex items-center justify-between text-[11px] gap-2">
            <span className="text-slate-500 dark:text-slate-400 text-[10px]">
              {wt.macOSGatekeeperTip}
            </span>
            <button
              type="button"
              onClick={handleCopyGatekeeperCommand}
              className="inline-flex items-center gap-1 px-2 py-0.5 rounded bg-slate-200 dark:bg-slate-700 hover:bg-slate-300 dark:hover:bg-slate-600 text-[10px] font-mono text-slate-700 dark:text-slate-300 transition-colors cursor-pointer shrink-0"
              title="xattr -cr /Applications/FileMint.app"
            >
              {copiedGatekeeper ? (
                <>
                  <Check className="w-3 h-3 text-mint-500" />
                  <span className="text-mint-600 dark:text-mint-400 font-sans">
                    {wt.macOSCopied}
                  </span>
                </>
              ) : (
                <>
                  <Copy className="w-3 h-3" />
                  <span>xattr -cr</span>
                </>
              )}
            </button>
          </div>
        </div>
      ) : (
        <div className="w-full text-left space-y-2 mb-4 p-3 rounded-2xl bg-slate-50 dark:bg-slate-800/60 border border-slate-200 dark:border-slate-700/60">
          <ul className="text-[11px] text-slate-600 dark:text-slate-400 space-y-1 list-disc list-inside">
            <li>{wt.linuxDesktopFeature}</li>
            <li>{wt.linuxWatchFolderFeature}</li>
            <li>{wt.linuxCliFeature}</li>
          </ul>
        </div>
      )}

    </>
  );
}
