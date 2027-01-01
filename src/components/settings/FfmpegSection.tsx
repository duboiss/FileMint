import { useEffect, useState } from 'react';
import { open } from '@tauri-apps/plugin-dialog';
import { isTauriEnv, useFileMintStore } from '../../store/useFileMintStore';
import { AlertCircle, Check, CheckCircle2, Copy, ExternalLink, FolderOpen, RefreshCw, X } from '../icons';

const commands = [
  ['Windows', 'winget install Gyan.FFmpeg'],
  ['macOS', 'brew install ffmpeg'],
  ['Linux', 'sudo apt install ffmpeg'],
];

function InstallCommands() {
  const t = useFileMintStore((state) => state.t);
  const [copied, setCopied] = useState('');
  useEffect(() => {
    if (!copied) return;
    const timer = window.setTimeout(() => setCopied(''), 2000);
    return () => window.clearTimeout(timer);
  }, [copied]);

  async function copy(command: string) {
    try {
      await navigator.clipboard.writeText(command);
      setCopied(command);
    } catch {
      // Commands remain selectable when clipboard access is unavailable.
      setCopied('');
    }
  }

  return (
    <div className="mt-5 border-t border-(--fm-line) pt-4">
      <p className="mb-3 text-[13px] leading-relaxed text-(--fm-sub)">{t.videoFfmpegMissingDesc}</p>
      {commands.map(([os, command]) => (
        <div key={os} className="flex items-center gap-3 py-0.5 text-[13px]">
          <span className="w-20 font-semibold">{os}</span>
          <code className="flex-1 select-text text-(--fm-sub)">{command}</code>
          <button type="button" className="fm-icon-button" aria-label={command} onClick={() => copy(command)}>
            {copied === command ? <Check size={16} className="text-(--fm-accent)" /> : <Copy size={16} />}
          </button>
        </div>
      ))}
      <a className="mt-2 inline-flex items-center gap-1.5 text-[13px] text-(--fm-accent) hover:underline"
        href="https://ffmpeg.org/download.html" target="_blank" rel="noreferrer">
        {t.videoFfmpegInstallLink} <ExternalLink size={14} />
      </a>
    </div>
  );
}

export function FfmpegSection() {
  const { ffmpegPath, ffmpegStatus, ffmpegChecking, setFfmpegPath, checkFfmpegAvailability, t } = useFileMintStore();
  const [draft, setDraft] = useState(ffmpegPath);
  const available = ffmpegStatus?.available;
  const Status = available ? CheckCircle2 : AlertCircle;

  async function browse() {
    try {
      const selected = await open({ multiple: false, directory: false });
      if (typeof selected === 'string') {
        setDraft(selected);
        await setFfmpegPath(selected);
      }
    } catch (error) {
      useFileMintStore.getState().showAppToast(t.fileLoadError, String(error), 'error');
    }
  }

  function save() {
    if (ffmpegPath !== draft.trim()) void setFfmpegPath(draft);
  }

  return (
    <section className="animate-fadeIn">
      <div className="mb-4 flex items-center justify-between gap-4">
        <h2 className="font-display text-xl font-semibold tracking-tight">{t.videoFfmpegSectionTitle}</h2>
        <span role="status" className="flex items-center gap-2 text-[13px] font-medium">
          <Status size={17} className={available ? 'text-(--fm-accent)' : 'text-(--fm-muted)'} />
          {available ? t.videoFfmpegDetected : t.videoFfmpegNotFound}
          {available && ffmpegStatus.version && <span className="text-(--fm-sub)">v{ffmpegStatus.version}</span>}
        </span>
      </div>
      {available && ffmpegStatus.ffmpeg_path && (
        <p className="mb-4 truncate select-text font-mono text-xs text-(--fm-sub)" title={ffmpegStatus.ffmpeg_path}>
          {ffmpegStatus.ffmpeg_path} {ffmpegStatus.source && <span>({ffmpegStatus.source})</span>}
        </p>
      )}
      <label className="text-[13px] font-medium" htmlFor="ffmpeg-manual-path">{t.videoFfmpegPathLabel}</label>
      <div className="mt-2 flex items-center gap-2">
        <div className="flex min-w-0 flex-1 items-center rounded-xl bg-(--fm-field) pr-1 focus-within:ring-1 focus-within:ring-(--fm-accent)">
          <input id="ffmpeg-manual-path" value={draft} onChange={(event) => setDraft(event.target.value)}
            onBlur={save} onKeyDown={(event) => { if (event.key === 'Enter') event.currentTarget.blur(); }}
            placeholder={t.videoFfmpegPathPlaceholder} disabled={!isTauriEnv()}
            className="h-10 min-w-0 flex-1 px-3 font-mono text-xs outline-none" />
          {draft && (
            <button type="button" className="fm-icon-button" aria-label={t.close}
              onClick={() => { setDraft(''); void setFfmpegPath(''); }}>
              <X size={15} />
            </button>
          )}
        </div>
        <button className="fm-icon-button" type="button" disabled={!isTauriEnv()} onClick={browse}
          title={t.videoFfmpegBrowse} aria-label={t.videoFfmpegBrowse}><FolderOpen size={18} /></button>
        <button className="fm-icon-button" type="button" disabled={ffmpegChecking || !isTauriEnv()}
          onClick={() => checkFfmpegAvailability()} title={t.videoFfmpegRecheck} aria-label={t.videoFfmpegRecheck}>
          <RefreshCw size={17} className={ffmpegChecking ? 'animate-spin' : ''} />
        </button>
      </div>
      {!available && <InstallCommands />}
    </section>
  );
}
