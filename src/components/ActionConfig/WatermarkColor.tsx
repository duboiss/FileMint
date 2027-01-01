import { useState } from 'react';
import { useFileMintStore } from '../../store/useFileMintStore';
import { WATERMARK_COLORS } from '../../utils/watermarkRenderer';

interface WatermarkColorProps {
  value: string;
  onChange: (color: string) => void;
}

export function WatermarkColor({ value, onChange }: WatermarkColorProps) {
  const t = useFileMintStore((state) => state.t);
  const [draft, setDraft] = useState<string | null>(null);
  const color = /^#[0-9a-f]{6}$/i.test(value) ? value.toLowerCase() : WATERMARK_COLORS[0].hex;
  const custom = !WATERMARK_COLORS.some(({ hex }) => hex === color);

  function editHex(raw: string) {
    const next = '#' + raw.replace(/[^0-9a-f]/gi, '').slice(0, 6);
    if (next.length === 7) {
      setDraft(null);
      onChange(next.toLowerCase());
    } else {
      setDraft(next);
    }
  }

  return (
    <div className="space-y-2">
      <div className="flex flex-wrap items-center justify-between gap-2">
        <span className="fm-label">{t.watermarkColorLabel}</span>
        <div className="flex gap-2">
          {WATERMARK_COLORS.map(({ id, hex }) => (
            <button
              key={id}
              type="button"
              className="size-6 rounded-full border border-(--fm-line) aria-pressed:outline-2 aria-pressed:outline-offset-1 aria-pressed:outline-(--fm-accent)"
              style={{ backgroundColor: hex }}
              aria-label={`${t.watermarkColorLabel} · ${id}`}
              aria-pressed={color === hex}
              onClick={() => onChange(hex)}
            />
          ))}
          <label
            title={t.watermarkCustomColorLabel}
            className="size-6 overflow-hidden rounded-full border border-(--fm-line) outline-offset-1 outline-(--fm-accent) focus-within:outline-2 data-[custom=true]:outline-2"
            data-custom={custom}
            style={{ background: custom ? color : 'conic-gradient(#ef4444, #f59e0b, #10b981, #3b82f6, #8b5cf6, #ef4444)' }}
          >
            <input
              type="color"
              className="size-full cursor-pointer opacity-0"
              aria-label={t.watermarkCustomColorLabel}
              value={color}
              onChange={(event) => onChange(event.target.value)}
            />
          </label>
        </div>
      </div>
      <label className="flex items-center justify-end gap-2 text-xs text-(--fm-sub)">
        Hex
        <span className="size-4 rounded-full border border-(--fm-line)" style={{ backgroundColor: color }} />
        <input
          type="text"
          className="fm-input max-w-24 text-center font-mono"
          maxLength={7}
          spellCheck={false}
          value={(draft ?? color).toUpperCase()}
          onChange={(event) => editHex(event.target.value)}
          onBlur={() => setDraft(null)}
        />
      </label>
    </div>
  );
}
