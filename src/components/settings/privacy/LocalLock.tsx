import { useId } from 'react';

export function LocalLock() {
  const id = useId();
  return (
    <svg aria-hidden="true" viewBox="0 0 194 140" className="fm-local-lock">
      <defs>
        <linearGradient id={id + '-metal'}>
          <stop stopColor="#6b7373" />
          <stop offset=".16" stopColor="#f2f5f4" />
          <stop offset=".41" stopColor="#abb4b2" />
          <stop offset=".76" stopColor="#f8fbf7" />
          <stop offset="1" stopColor="#767d7e" />
        </linearGradient>
        <linearGradient id={id + '-face'} x2=".8" y2="1">
          <stop stopColor="#edffb0" />
          <stop offset=".5" stopColor="#c2fa62" />
          <stop offset="1" stopColor="#96d83a" />
        </linearGradient>
      </defs>
      <g fill="none" stroke="var(--fm-muted)" transform="rotate(-24 97 74)">
        {[0, 1, 2, 3, 4].map((ring) => (
          <ellipse key={ring} cx="97" cy="74" rx={57 + ring * 11} ry={21 + ring * 6}
            opacity={.33 - ring * .055} />
        ))}
        <circle cx="18" cy="74" r="3" fill="var(--fm-accent)" stroke="none" />
        <circle cx="181" cy="57" r="2" fill="var(--fm-muted)" stroke="none" />
      </g>
      <g transform="rotate(10 97 73)">
        <path d="M75 66V48a22 22 0 1 1 44 0v18" fill="none" stroke={`url(#${id}-metal)`} strokeWidth="11" />
        <rect x="60" y="55" width="77" height="62" rx="14" fill="#70a730" />
        <rect x="58" y="54" width="76" height="60" rx="14" fill={`url(#${id}-face)`} stroke="#f4ffc0" strokeOpacity=".65" />
        <path d="M93 86a7 7 0 1 1 6 0l2 10H91Z" fill="#294315" />
      </g>
    </svg>
  );
}
