import { useId, useState } from 'react';
import { useFileMintStore } from '../../store/useFileMintStore';
import { Segments } from './Controls';

interface TargetSizeProps {
  mode: 'image' | 'pdf';
  value: number;
  onChange: (kilobytes: number) => void;
}

export function TargetSize({ mode, value, onChange }: TargetSizeProps) {
  const { t, language } = useFileMintStore();
  const [unit, setUnit] = useState<'kb' | 'mb'>(mode === 'pdf' ? 'mb' : 'kb');
  const [draft, setDraft] = useState<string | null>(null);
  const id = useId();
  const factor = unit === 'mb' ? 1024 : 1;
  const presets = mode === 'pdf' ? [500, 1024, 2048, 5120, 10240] : [200, 500, 1024, 2048, 5120];
  const formatSize = (kb: number) => kb < 1024
    ? `${kb} ${t.kbUnit}`
    : `${(kb / 1024).toLocaleString(language, { maximumFractionDigits: 2 })} ${t.mbUnit}`;

  return (
    <div className="space-y-2.5">
      <div className="flex items-center justify-between gap-2">
        <span className="fm-label">{t.targetSizeTitle}</span>
        <span className="whitespace-nowrap text-[12px] text-(--fm-accent) tabular-nums">≤ {formatSize(value)}</span>
      </div>
      <div className="flex flex-wrap gap-1.5" role="group" aria-label={t.targetSizeQuickPills}>
        {presets.map((size) => (
          <button
            key={size}
            type="button"
            className="fm-option grow whitespace-nowrap"
            aria-pressed={value === size}
            onClick={() => onChange(size)}
          >
            {formatSize(size)}
          </button>
        ))}
      </div>
      <label htmlFor={id} className="fm-label">{t.targetSizeCustomLabel}</label>
      <div className="flex items-center gap-2">
        <input
          id={id}
          type="number"
          inputMode="decimal"
          className="fm-input flex-1 tabular-nums"
          min={1 / factor}
          max={(mode === 'pdf' ? 100000 : 50000) / factor}
          step={unit === 'mb' ? 'any' : 1}
          value={draft ?? Number((value / factor).toFixed(3))}
          onChange={(event) => {
            const input = event.target;
            setDraft(input.value);
            if (input.validity.valid && input.value !== '') onChange(Math.round(input.valueAsNumber * factor));
          }}
          onBlur={() => setDraft(null)}
        />
        <Segments
          label={t.targetSizeTitle}
          value={unit}
          onChange={setUnit}
          options={[{ value: 'kb', label: t.kbUnit }, { value: 'mb', label: t.mbUnit }]}
        />
      </div>
      <p className="fm-note">{mode === 'pdf' ? t.pdfTargetSizeDesc : t.targetSizeDesc}</p>
    </div>
  );
}
