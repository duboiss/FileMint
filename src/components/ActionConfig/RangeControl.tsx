import { useId, type CSSProperties } from 'react';
import './range.css';

interface RangeProps {
  label: string;
  value: number;
  onChange: (value: number) => void;
  min?: number;
  max?: number;
  step?: number;
  suffix?: string;
  showTicks?: boolean;
}

export function Range({ label, value, onChange, min = 10, max = 100, step = 1, suffix = '%', showTicks }: RangeProps) {
  const percent = ((value - min) / (max - min)) * 100;
  return (
    <div className={showTicks ? 'fm-range fm-range-ticks' : 'fm-range'}>
      <input
        type="range"
        aria-label={label}
        aria-valuetext={value + suffix}
        min={min}
        max={max}
        step={step}
        value={value}
        onChange={(event) => onChange(event.target.valueAsNumber)}
        style={{ '--progress': Math.max(0, Math.min(100, percent)) + '%' } as CSSProperties}
      />
    </div>
  );
}

export function RangeControl(props: RangeProps) {
  const id = useId();
  return (
    <div role="group" aria-labelledby={id}>
      <div className="flex items-center justify-between gap-2">
        <span className="fm-label" id={id}>{props.label}</span>
        <span className="fm-value">
          {props.value}<span className="text-(--fm-sub)">{props.suffix ?? '%'}</span>
        </span>
      </div>
      <Range {...props} />
    </div>
  );
}
