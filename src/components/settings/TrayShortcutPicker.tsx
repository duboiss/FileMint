import { useEffect, useState } from 'react';
import { useFileMintStore } from '../../store/useFileMintStore';
import { getPlatformOS } from '../../utils/platform';
import { X } from '../icons';

const MODIFIER_KEYS = new Set(['Control', 'Meta', 'Alt', 'Shift', 'AltGraph']);

export function formatShortcutLabel(shortcut: string, platform: string = getPlatformOS()): string {
  if (!shortcut.trim()) return '';
  if (platform === 'macos') {
    return shortcut
      .split('+')
      .map((part) => {
        if (part === 'CommandOrControl' || part === 'Meta' || part === 'Super') return '⌘';
        if (part === 'Alt') return '⌥';
        if (part === 'Shift') return '⇧';
        if (part === 'Control') return '⌃';
        return part.toUpperCase();
      })
      .join('');
  }
  return shortcut
    .split('+')
    .map((part) => {
      if (part === 'CommandOrControl') return 'Ctrl';
      return part.length === 1 ? part.toUpperCase() : part;
    })
    .join('+');
}

export function eventToAccelerator(event: KeyboardEvent): string | null {
  if (MODIFIER_KEYS.has(event.key)) return null;
  const parts: string[] = [];
  if (event.ctrlKey || event.metaKey) parts.push('CommandOrControl');
  if (event.altKey) parts.push('Alt');
  if (event.shiftKey) parts.push('Shift');
  if (parts.length === 0) return null;

  let key = '';
  if (event.code.startsWith('Key') && event.code.length === 4) {
    key = event.code.slice(3).toUpperCase();
  } else if (event.code.startsWith('Digit') && event.code.length === 6) {
    key = event.code.slice(5);
  } else if (/^F([1-9]|1[0-2])$/.test(event.key)) {
    key = event.key;
  } else if (event.code === 'Space') {
    key = 'Space';
  } else if (event.key.length === 1 && /[a-z0-9]/i.test(event.key)) {
    key = event.key.toUpperCase();
  }
  if (!key) return null;

  parts.push(key);
  return parts.join('+');
}

export function TrayShortcutPicker() {
  const { trayEnabled, trayShortcut, setTrayShortcut, t } = useFileMintStore();
  const [recording, setRecording] = useState(false);
  const [error, setError] = useState<string | null>(null);

  useEffect(() => {
    if (!recording) return;
    function onKeyDown(event: KeyboardEvent) {
      event.preventDefault();
      event.stopPropagation();
      if (event.key === 'Escape') {
        setRecording(false);
        return;
      }
      const accel = eventToAccelerator(event);
      if (!accel) return;
      setRecording(false);
      void setTrayShortcut(accel).then((err) => {
        setError(err ? t.trayShortcutError : null);
      });
    }
    window.addEventListener('keydown', onKeyDown, true);
    return () => window.removeEventListener('keydown', onKeyDown, true);
  }, [recording, setTrayShortcut, t.trayShortcutError]);

  const label = formatShortcutLabel(trayShortcut);

  return (
    <div className={trayEnabled ? undefined : 'opacity-50'}>
      <div className="fm-preference">
        <span title={t.trayShortcutDesc}>{t.trayShortcutLabel}</span>
        <div className="flex items-center gap-1.5">
          <button
            type="button"
            disabled={!trayEnabled}
            aria-label={t.trayShortcutLabel}
            aria-pressed={recording}
            title={t.trayShortcutDesc}
            onClick={() => {
              setError(null);
              setRecording((prev) => !prev);
            }}
            className={`min-w-[116px] rounded-lg border px-2.5 py-1.5 text-center font-mono text-xs font-semibold transition-colors ${
              recording
                ? 'border-(--fm-accent) bg-(--fm-field) text-(--fm-accent)'
                : 'border-(--fm-line) bg-(--fm-field) text-(--fm-text) hover:bg-(--fm-hover)'
            }`}
          >
            {recording ? t.trayShortcutRecording : label || t.trayShortcutDisabled}
          </button>
          {trayShortcut && (
            <button
              type="button"
              disabled={!trayEnabled}
              aria-label={t.trayShortcutClear}
              title={t.trayShortcutClear}
              className="fm-icon-button"
              onClick={() => {
                setError(null);
                setRecording(false);
                void setTrayShortcut('');
              }}
            >
              <X size={14} aria-hidden="true" />
            </button>
          )}
        </div>
      </div>
      {error && (
        <p role="alert" className="-mt-2 mb-2 text-right text-[11px] text-red-600 dark:text-red-400">
          {error}
        </p>
      )}
    </div>
  );
}
