import { useId } from 'react';
import type { ThemeMode } from '../../types';

const stars = [[11, 14], [31, 33], [62, 13], [91, 29], [117, 12], [144, 16], [177, 34], [212, 12], [221, 28], [200, 48], [75, 44]];
const pines = [[4, 37], [14, 52], [23, 32], [30, 24], [38, 34], [44, 16], [53, 21], [64, 12], [176, 15], [192, 24], [202, 19], [209, 29], [220, 43], [232, 36]];

function Landscape({ night }: { night: boolean }) {
  const id = useId();
  const sky = night ? ['#111435', '#4c4e99', '#f2a1a7'] : ['#7fcafd', '#fbe1bd', '#ffad65'];
  const rock = night ? '#343773' : '#c26959';
  const shade = night ? '#212654' : '#904b50';
  const forest = night ? '#0c1231' : '#443344';

  return (
    <g>
      <defs>
        <linearGradient id={id} x2="0" y2="1">
          <stop stopColor={sky[0]} />
          <stop offset=".48" stopColor={sky[1]} />
          <stop offset=".78" stopColor={sky[2]} />
          <stop offset="1" stopColor={sky[1]} />
        </linearGradient>
      </defs>
      <rect width="240" height="128" fill={`url(#${id})`} />
      <g className="fm-orbit">
        {night ? (
          <g fill="#fffae0">
            {stars.map(([x, y], i) => <circle key={x} cx={x} cy={y} r={i % 3 ? .7 : 1.15} />)}
            <path d="M184 13a15 15 0 1 0 16 22 17 17 0 0 1-16-22" />
            <path d="m67 24 1 4 4 1-4 1-1 4-1-4-4-1 4-1Z" />
          </g>
        ) : (
          <g fill="#fffbd5">
            <circle cx="51" cy="41" r="23" opacity=".22" />
            <circle cx="51" cy="41" r="17" />
            <path d="M0 42h23l7-2 12 2 27 1 19 3H0Zm143-9 33-3 10 1 24-4 30 2v5Z" opacity=".65" />
          </g>
        )}
      </g>
      <path fill={rock} opacity=".55" d="M0 58 13 49 36 64 53 57 91 77 175 80 190 65 194 66 213 53 224 57 240 44V94H0Z" />
      <path fill={rock} d="M0 69 16 59 30 66 48 78 78 48 85 50 110 22 119 34 122 32 137 53 150 42 158 46 184 76 224 63 240 62V91H0Z" />
      <path fill={night ? '#aa9edc' : '#fff2c9'} d="m48 78 30-30 7 2 25-28-11 24-9 4-9 13-1-8Zm60-27 14-19-4 16-4-2-9 18Zm26 12 16-21-7 19-1-5Z" />
      <path fill={shade} d="m60 80 39-27-6 10 17-41 9 12-7 7-14 30 24-39 15 21-15 18 17-13 11-16 8 4 26 30 43-9 13 17v6H0V68Z" />
      <path fill={forest} opacity=".55" d="M0 63Q36 63 82 78T160 80Q206 61 240 65V91H0Z" />
      <path d="M91 93h27m3 0h21m-72 5h44m-27 4h12m19-2h42m-56 8h24m6 2h30m-54 7h29" stroke="#fff8e9" opacity=".55" />
      <g fill={forest}>
        <path d="M0 77Q43 82 88 94L50 99Q89 108 146 113L82 118 116 129H0Zm240-5Q178 82 149 95L186 99 132 105 192 115 129 127H240Z" />
        {pines.map(([x, h]) => (
          <path key={x} d="M0 0 -5 18 -2 17 -8 30 -4 28 -10 42 10 42 4 28 8 30 2 17 5 18Z"
            transform={`translate(${x} ${96 - h}) scale(${h / 42})`} />
        ))}
      </g>
    </g>
  );
}

export function AlpineScene({ mode }: { mode: ThemeMode }) {
  const clip = useId();
  return (
    <svg aria-hidden="true" viewBox="0 0 240 128" preserveAspectRatio="xMidYMid slice">
      <Landscape night={mode === 'dark'} />
      {mode === 'system' && (
        <>
          <clipPath id={clip}><path d="M138 0H240V128H92Z" /></clipPath>
          <g clipPath={`url(#${clip})`}><Landscape night /></g>
        </>
      )}
    </svg>
  );
}
