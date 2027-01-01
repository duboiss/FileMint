import { useEffect, useRef, useState } from 'react';
import { getActiveFileProgress, useFileMintStore } from '../store/useFileMintStore';
import { ArrowRight, ChevronDown, FolderOpen, Loader2 } from './icons';
import { Dialog } from './ui/Dialog';
import { FolderOptions } from './destination/FolderOptions';
import { NamingOptions } from './destination/NamingOptions';
import { exportAction } from './destination/exportAction';
import './destination/destination.css';

export { formatPreviewName } from '../utils/formatPreviewName';

export function DestinationPicker() {
  const state = useFileMintStore();
  const {
    destinationConfig, files, activePreviewIndex, batchRunning,
    runningBatchTypes, batchProgress, fileProgressMap, t,
  } = state;
  const [dialog, setDialog] = useState<'folder' | 'confirm' | null>(null);
  const submit = useRef<HTMLButtonElement>(null);
  const action = exportAction(state);
  const activeFile = files[activePreviewIndex] ?? files[0];
  const type = activeFile?.fileType;
  const running = Boolean(type && type !== 'unknown' && runningBatchTypes[type]);
  const activeProg = (() => {
    if (!running || !type || type === 'unknown') return null;
    const typeNames = new Set(files.filter((f) => f.fileType === type).map((f) => f.name));
    if (batchProgress && typeNames.has(batchProgress.current_file)) return batchProgress;
    let best: typeof batchProgress = null;
    for (const name of typeNames) {
      const entry = fileProgressMap[name];
      if (!entry) continue;
      if (
        !best ||
        entry.current_index > best.current_index ||
        (entry.current_index === best.current_index && (entry.file_progress ?? 0) > (best.file_progress ?? 0))
      ) {
        best = entry;
      }
    }
    return best ?? getActiveFileProgress(activeFile, batchRunning, runningBatchTypes, batchProgress, fileProgressMap);
  })();
  const runningPct = (() => {
    if (!activeProg) return null;
    const fraction = activeProg.file_progress;
    if (activeProg.total_items === 1) {
      return typeof fraction === 'number'
        ? Math.min(99, Math.max(0, Math.round(fraction * 100)))
        : null;
    }
    if (activeProg.total_items <= 1) return null;
    const current = Math.max(0, Math.min(activeProg.total_items, activeProg.current_index ?? 0));
    const inFlight = typeof fraction === 'number' && fraction > 0 && fraction < 1 ? fraction : 0;
    return Math.min(99, Math.max(0, Math.round(((current + inFlight) / activeProg.total_items) * 100)));
  })();
  const canRun = action.enabled && !running;
  const { mode, subfolder_name } = destinationConfig;
  const path = typeof mode === 'object' ? mode.Custom
    : mode === 'SameAsOriginal' ? t.modeSame : `./${subfolder_name || 'FileMint'}`;

  useEffect(() => {
    function onKey(event: KeyboardEvent) {
      if (!(event.ctrlKey || event.metaKey) || event.key !== 'Enter' || event.repeat) return;
      if (document.querySelector('dialog[open], [aria-modal=true]')) return;
      event.preventDefault();
      submit.current?.click();
    }
    window.addEventListener('keydown', onKey);
    return () => window.removeEventListener('keydown', onKey);
  }, []);

  function run() {
    setDialog(null);
    if (canRun) void action.run();
  }

  return (
    <footer className="fm-output">
      <button
        className="flex h-8 w-full items-center gap-2.5 text-[13px] text-(--fm-sub) hover:text-(--fm-text)"
        title={`${t.destinationAndNaming} · ${path}`}
        aria-label={`${t.destinationAndNaming} · ${path}`}
        aria-haspopup="dialog"
        onClick={() => setDialog('folder')}
      >
        <FolderOpen size={19} />
        {t.studioOutput}
        <b className="flex-1 truncate text-left font-semibold text-(--fm-text)">{path}</b>
        <ChevronDown size={14} />
      </button>
      <button
        ref={submit}
        className="fm-primary min-h-12 justify-between text-left leading-tight"
        disabled={!canRun}
        aria-busy={running || undefined}
        title={running ? t.batchAlreadyRunning : action.enabled ? action.label : (action.disabledReason ?? t.noChangesHelp)}
        onClick={() => action.confirmOverwrite ? setDialog('confirm') : run()}
      >
        {running ? (
          <>
            <span className="inline-flex min-w-0 items-center gap-2">
              <Loader2 size={18} className="shrink-0 animate-spin" aria-hidden="true" />
              <span className="truncate">{t.exportInProgress}</span>
            </span>
            {runningPct !== null && runningPct > 0 && (
              <span className="font-mono text-xs font-bold tabular-nums">{runningPct}%</span>
            )}
          </>
        ) : (
          <>
            {action.label}<ArrowRight size={20} strokeWidth={2} />
          </>
        )}
      </button>
      {dialog === 'folder' && (
        <Dialog title={t.destinationAndNaming} onDismiss={() => setDialog(null)}>
          <div className="fm-destination-form">
            <FolderOptions />
            <NamingOptions />
          </div>
          <button className="fm-primary mt-5 ml-auto" onClick={() => setDialog(null)}>{t.close}</button>
        </Dialog>
      )}
      {dialog === 'confirm' && (
        <Dialog compact title={t.overwriteModalTitle} onDismiss={() => setDialog(null)}>
          <p className="text-sm text-(--fm-sub)">{t.overwriteModalWarning}</p>
          <div className="mt-6 flex justify-end gap-5">
            <button autoFocus onClick={() => setDialog(null)}>{t.cancel}</button>
            <button className="rounded-xl bg-red-600 px-4 py-2 text-white" disabled={!canRun} onClick={run}>{t.confirm}</button>
          </div>
        </Dialog>
      )}
    </footer>
  );
}
