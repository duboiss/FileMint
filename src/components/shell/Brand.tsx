export function BrandMark({ size = 36 }: { size?: number }) {
  return (
    <svg aria-hidden="true" viewBox="0 0 38 38" width={size} height={size} fill="var(--fm-accent)">
      <path d="M3 15.5Q3 3 15.5 3H36Q34 14.5 22.5 14.5H14V22Q14 32 3 35ZM16 16.8H29Q27 26 16 26Z" />
    </svg>
  );
}

export function Brand() {
  return (
    <div className="flex items-center gap-2 font-display text-2xl font-bold tracking-[-.06em]">
      <BrandMark /> FileMint
    </div>
  );
}
