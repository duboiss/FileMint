import { useStackMotion } from '../../hooks/useStackMotion';
import { useFileMintStore } from '../../store/useFileMintStore';
import { AddFiles } from './AddFiles';
import './prompt.css';

export const DropPrompt = () => {
  const t = useFileMintStore((state) => state.t);
  const stack = useStackMotion();
  return (
    <div className="fm-batch-stage flex min-h-0 flex-1 flex-col items-center overflow-y-auto p-6 text-center">
      <div className="fm-express-prompt my-auto flex flex-col items-center pb-5">
        <div ref={stack} className="fm-express-stack" aria-hidden="true">
          <div className="fm-express-pdf">
            <span>PDF</span>
            <img src="/illustrations/sunrise.webp" alt="" draggable={false} />
          </div>
          <img className="fm-express-photo" src="/illustrations/lake.webp" alt="" draggable={false} />
          <svg className="fm-express-sheet" viewBox="0 0 118 144" fill="none">
            <path d="M12 1H80Q85 1 88 4L114 30Q117 33 117 38V131Q117 143 105 143H12Q1 143 1 132V12Q1 1 12 1Z" fill="#c2fa62" stroke="#dbff9e" strokeWidth="2" />
            <path d="M84 2V24Q84 34 94 34H116Z" fill="#7eb337" />
            <path d="M70 33C72 31 75 33 74 36L62 66H87Q92 66 89 70L48 116C46 119 43 117 44 114L56 80H31Q26 80 29 76Z" fill="#171b0e" />
          </svg>
        </div>
        <h1 className="font-display text-[clamp(38px,4.25vw,52px)] leading-[1.15] font-[650] tracking-[-.055em]">
          {t.expressDropTitle}<span className="text-(--fm-accent)" aria-hidden="true">.</span>
        </h1>
        <p className="mt-3 mb-8 max-w-sm text-sm leading-5 text-(--fm-sub)">{t.expressDropHint}</p>
        <AddFiles />
      </div>
    </div>
  );
};
