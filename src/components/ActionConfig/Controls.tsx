import { useId, type ReactNode } from 'react';
import { ShieldCheck } from '../icons';

interface Option<T extends string | number> {
  value: T;
  label: string;
  title?: string;
}

interface SegmentsProps<T extends string | number> {
  label: string;
  value: T;
  options: readonly Option<T>[];
  onChange: (value: T) => void;
}

export function Segments<T extends string | number>({ label, value, options, onChange }: SegmentsProps<T>) {
  return (
    <div className="fm-segments" role="group" aria-label={label}>
      {options.map((option) => (
        <button
          key={option.value}
          type="button"
          aria-pressed={value === option.value}
          onClick={() => onChange(option.value)}
          title={option.title}
        >
          {option.label}
        </button>
      ))}
    </div>
  );
}

interface CheckOptionProps {
  label: string;
  help?: string;
  role?: 'switch';
  checked: boolean;
  onChange: (checked: boolean) => void;
}

export function CheckOption({ label, help, role, checked, onChange }: CheckOptionProps) {
  const id = useId();
  return (
    <label htmlFor={id} className="flex cursor-pointer items-start justify-between gap-3 text-[13px]">
      <input
        type="checkbox"
        id={id}
        role={role}
        checked={checked}
        aria-checked={role === 'switch' ? checked : undefined}
        aria-labelledby={id + '-label'}
        aria-describedby={help ? id + '-help' : undefined}
        className="fm-switch order-last [--knob:14px]"
        onChange={(event) => onChange(event.target.checked)}
      />
      <span>
        <span id={id + '-label'} className="block font-semibold">{label}</span>
        {help && <span id={id + '-help'} className="fm-note mt-1 block">{help}</span>}
      </span>
    </label>
  );
}

export function SafetyNote({ children }: { children: ReactNode }) {
  return (
    <p className="fm-note fm-section flex items-start gap-2">
      <ShieldCheck size={16} className="text-(--fm-accent)" aria-hidden="true" />
      {children}
    </p>
  );
}

export function ToolIntro({ title, description }: { title: string; description: string }) {
  return (
    <div className="space-y-1">
      <h3 className="text-[14px] font-semibold">{title}</h3>
      <p className="fm-note">{description}</p>
    </div>
  );
}
