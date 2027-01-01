import { useEffect } from 'react';
import { useFileMintStore } from '../../store/useFileMintStore';

export function useBatchEscape(enabled: boolean, onEscape: () => void) {
  const settingsOpen = useFileMintStore((state) => state.settingsOpen);

  useEffect(() => {
    if (!enabled || settingsOpen) return;
    const handleKeyDown = (event: KeyboardEvent) => {
      if (event.key === 'Escape' && !event.defaultPrevented && !event.repeat) {
        event.preventDefault();
        onEscape();
      }
    };
    window.addEventListener('keydown', handleKeyDown);
    return () => window.removeEventListener('keydown', handleKeyDown);
  }, [enabled, settingsOpen, onEscape]);
}
