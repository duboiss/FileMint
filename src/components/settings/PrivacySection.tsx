import { useRef, useState } from 'react';
import { useFileMintStore } from '../../store/useFileMintStore';
import { RotateCcw } from '../icons';
import { fileSize } from '../results/fileSize';
import { LocalLock } from './privacy/LocalLock';
import './privacy/privacy.css';

export function PrivacySection() {
  const { lifetimeSavedBytes, lifetimeFilesCount, resetLifetimeStats, language, t } = useFileMintStore();
  const [confirming, setConfirming] = useState(false);
  const heading = useRef<HTMLHeadingElement>(null);
  const [amount, unit] = fileSize(lifetimeSavedBytes, language).split(' ');

  return (
    <div className="fm-privacy">
      <div className="fm-privacy-intro">
        <div>
          <h2>{t.privacySection}</h2>
          <p>{t.privacyItem2}</p>
          <p>{t.privacyItem1}</p>
        </div>
        <LocalLock />
      </div>
      <div className="fm-privacy-heading">
        <h2 ref={heading} tabIndex={-1}>{t.lifetimeStatsTitle}</h2>
        {lifetimeFilesCount > 0 && (
          <div className="fm-privacy-actions" onKeyDown={(event) => {
            if (confirming && event.key === 'Escape') {
              event.stopPropagation();
              setConfirming(false);
            }
          }}>
            {confirming && <span role="status">{t.resetStatsConfirm}</span>}
            <button type="button" onClick={() => setConfirming(!confirming)}>
              {confirming ? t.cancel : <><RotateCcw size={15} /> {t.resetStats}</>}
            </button>
            {confirming && (
              <button type="button" className="fm-privacy-confirm" onClick={() => {
                resetLifetimeStats();
                setConfirming(false);
                heading.current?.focus();
              }}>
                {t.confirm}
              </button>
            )}
          </div>
        )}
      </div>
      <dl className="fm-privacy-stats" aria-live="polite">
        <div>
          <dt>{t.lifetimeSpaceSaved}</dt>
          <dd>{amount} <span>{unit}</span></dd>
        </div>
        <div>
          <dt>{lifetimeFilesCount === 1 ? t.lifetimeFilesSingleInline : t.lifetimeFilesOptimized}</dt>
          <dd>{lifetimeFilesCount.toLocaleString(language)}</dd>
        </div>
      </dl>
    </div>
  );
}
