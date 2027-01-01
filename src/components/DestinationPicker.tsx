import { useEffect, useRef, useState } from 'react';
import { useFileMintStore } from '../store/useFileMintStore';
import { ArrowRight, ChevronDown, FolderOpen } from './icons';
import { Dialog } from './ui/Dialog';
import { FolderOptions } from './destination/FolderOptions';
import { NamingOptions } from './destination/NamingOptions';
import { exportAction } from './destination/exportAction';
import './destination/destination.css';

export { formatPreviewName } from '../utils/formatPreviewName';

export function DestinationPicker() {
  const state = useFileMintStore();
  const { destinationConfig, files, activePreviewIndex, runningBatchTypes, t } = state;
  const [dialog, setDialog] = useState<'folder' | 'confirm' | null>(null);
  const submit = useRef<HTMLButtonElement>(null);
  const action = exportAction(state);
  const type = (files[activePreviewIndex] ?? files[0])?.fileType;
  const running = type && type !== 'unknown' && runningBatchTypes[type];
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
        title={running ? t.batchAlreadyRunning : action.enabled ? action.label : t.noChangesHelp}
        onClick={() => action.confirmOverwrite ? setDialog('confirm') : run()}
      >
        {action.label}<ArrowRight size={20} strokeWidth={2} />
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
