import type { ReactNode } from 'react';
import { ArrowLeft, RotateCcw } from '../icons';
import { useFileMintStore } from '../../store/useFileMintStore';
import './panel.css';
import './controls.css';

interface ConfigPanelProps {
  title: string;
  onReset: () => void;
  onBack?: () => void;
  children: ReactNode;
}

export function ConfigPanel({ title, onReset, onBack, children }: ConfigPanelProps) {
  const t = useFileMintStore((state) => state.t);

  return (
    <div
      className="fm-config h-full min-h-0 min-w-0 flex-1 overflow-y-auto overscroll-contain select-none font-sans"
      onKeyDown={(event) => {
        if (onBack && event.key === 'Escape' && !event.defaultPrevented) {
          event.stopPropagation();
          onBack();
        }
      }}
    >
      <div className="fm-config-title flex items-center gap-2">
        {onBack && (
          <button type="button" autoFocus className="fm-icon-button -ml-1.5" onClick={onBack} aria-label={t.back} title={t.back}>
            <ArrowLeft size={18} aria-hidden="true" />
          </button>
        )}
        <h2 className="min-w-0 flex-1 font-display text-[21px] font-[650] leading-tight tracking-[-1px]">
          {title}
        </h2>
        <button type="button" className="fm-icon-button -mr-1.5" onClick={onReset} title={t.reset} aria-label={t.reset}>
          <RotateCcw size={18} aria-hidden="true" />
        </button>
      </div>
      {children}
    </div>
  );
}
