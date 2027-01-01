import { useSelectionIndicator } from '../hooks/useSelectionIndicator';
import { useFileMintStore } from '../store/useFileMintStore';
import { AlertCircle, CheckCircle2, FolderWatch, Settings, ShieldCheck, Studio, Zap } from './icons';
import { Brand } from './shell/Brand';
import { UpdateAction } from './shell/UpdateAction';

interface HeaderProps {
  onSettings: (section: 'general' | 'watch') => void;
}

export function Header({ onSettings }: HeaderProps) {
  const {
    t, screen, batchRunning, batchSummary, quickDropRunning, openQuickDropMode, closeQuickDropMode, watchFolders,
  } = useFileMintStore();
  const express = screen === 'quick_drop';
  const resultsAvailable = screen !== 'results' && !batchRunning && !quickDropRunning && batchSummary;
  const navigation = useSelectionIndicator(express);
  const watching = watchFolders.filter((rule) => rule.enabled && rule.watch_path);
  const watchTip = watching.length
    ? `${t.watchFolderStatusActive} (${watching.map((rule) => rule.name || rule.watch_path).join(', ')})`
    : t.watchTab;

  return (
    <header className="fm-header">
      <Brand />
      <nav ref={navigation} className="fm-modes">
        <button
          aria-pressed={!express}
          onClick={closeQuickDropMode}
          disabled={!express || quickDropRunning}
        >
          <Studio size={17} /> Studio
        </button>
        <button
          aria-pressed={express}
          onClick={openQuickDropMode}
          disabled={express || batchRunning}
          title={t.quickDropOpenButton}
        >
          <Zap size={17} /> {t.quickDropTitle}
        </button>
      </nav>
      <div className="flex min-w-0 items-center justify-end gap-1.5">
        <UpdateAction />
        {resultsAvailable ? (
          <button className="fm-results-link" onClick={() => useFileMintStore.setState({ screen: 'results' })}>
            {batchSummary.cancelled ? <AlertCircle size={16} /> : <CheckCircle2 size={16} />}
            {batchSummary.cancelled ? t.batchCancelled : t.batchViewResultsPill}
          </button>
        ) : (
          <span className="fm-local" title={t.privacyBadge}>
            <ShieldCheck size={16} className="text-(--fm-accent)" />
            {t.localProcessing}
          </span>
        )}
        <button
          className="fm-icon-button relative"
          title={watchTip}
          aria-label={watchTip}
          onClick={() => onSettings('watch')}
        >
          <FolderWatch size={20} />
          {watching.length > 0 && (
            <span className="absolute -top-1 -right-1 rounded-full bg-(--fm-accent) px-1 text-[10px] font-bold text-(--fm-ink)">
              {watching.length}
            </span>
          )}
        </button>
        <button
          className="fm-icon-button"
          aria-label={t.settingsTooltip}
          title={t.settingsTooltip}
          onClick={() => onSettings('general')}
        >
          <Settings size={20} />
        </button>
      </div>
    </header>
  );
}
