import { useId } from 'react';
import { useFileMintStore } from '../../../store/useFileMintStore';
import type { PdfProfile } from '../../../types';
import './profiles.css';

// The same alpine print at three screen frequencies, like a printer's proof.
function PrintSample({ profile }: { profile: PdfProfile }) {
  const id = useId();
  const pitch = { Readable: 1.6, Balanced: 3, Compact: 5 }[profile];
  return (
    <svg viewBox="0 0 52 62" aria-hidden="true" className="fm-proof">
      <defs>
        <linearGradient id={id} x2=".2" y2="1">
          <stop stopColor="var(--paper-top)" />
          <stop offset="1" stopColor="var(--paper-bottom)" />
        </linearGradient>
        <pattern id={id + '-ink'} width={pitch} height={pitch} patternUnits="userSpaceOnUse">
          <circle cx={pitch / 2} cy={pitch / 2} r={pitch * .43} fill="var(--ink)" />
        </pattern>
      </defs>
      <path d="M6 7Q6 3 10 3H34L46 15V55Q46 59 42 59H10Q6 59 6 55Z" fill={`url(#${id})`} />
      <path d="M34 3V12Q34 15 37 15H46Z" fill="var(--ink)" opacity=".34" />
      <path d="M11 39 20 23 24 28 31 18 41 36V41H11Z" fill={`url(#${id}-ink)`} />
      <g fill="var(--ink)">
        <circle cx="16" cy="16" r="4.4" />
        <path d="M11 41 21 33 25 35 31 24 41 36V41Z" opacity=".65" />
        <rect x="11" y="46" width="30" height="2.2" rx="1" opacity=".7" />
        <rect x="11" y="51" width="18" height="2.2" rx="1" opacity=".45" />
      </g>
    </svg>
  );
}

export function ProfilePicker() {
  const { pdfOptions, setPdfOptions, t } = useFileMintStore();
  const profiles = [
    { id: 'Readable', title: t.profileReadable, dpi: '200–250', help: t.profileReadableDesc },
    { id: 'Balanced', title: t.profileBalanced, dpi: '≈ 150', help: t.profileBalancedDesc },
    { id: 'Compact', title: t.profileCompact, dpi: '≈ 100', help: t.profileCompactDesc },
  ] as const;
  const active = profiles.find(({ id }) => id === pdfOptions.profile) ?? profiles[1];

  return (
    <div className="fm-print-profiles">
      <div className="fm-proofs" role="group" aria-label={t.pdfProfileTitle}>
        {profiles.map(({ id, title, dpi, help }) => (
          <button
            type="button" key={id} aria-pressed={id === active.id}
            onClick={() => setPdfOptions({ profile: id })}
            title={id === 'Balanced' ? `${t.pdfBadgeRecommended} · ${help}` : help}
          >
            <PrintSample profile={id} />
            <span>{title}</span>
            <small>{dpi} DPI</small>
          </button>
        ))}
      </div>
      <p key={active.id} className="fm-note animate-fadeIn" aria-live="polite">{active.help}</p>
    </div>
  );
}
