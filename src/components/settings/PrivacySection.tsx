import React, { useState } from 'react';
import { useFileMintStore, formatFileSize } from '../../store/useFileMintStore';
import { Shield, RotateCcw } from 'lucide-react';

export const PrivacySection: React.FC = () => {
  const { lifetimeSavedBytes, lifetimeFilesCount, resetLifetimeStats, language, t } =
    useFileMintStore();
  const [confirmResetStats, setConfirmResetStats] = useState(false);

  return (
    <div className="space-y-1.5 pt-0.5">
      <div className="p-3 rounded-2xl bg-mint-500/5 border border-mint-500/20 text-slate-600 dark:text-slate-300 flex items-start gap-2.5 text-[11px]">
        <Shield className="w-4 h-4 text-mint-500 shrink-0 mt-0.5" />
        <div className="min-w-0 leading-relaxed space-y-0.5">
          <span className="font-semibold text-slate-800 dark:text-slate-100 block text-xs">
            {t.privacySection}
          </span>
          <div className="text-[11px] text-slate-500 dark:text-slate-400 space-y-0.5 mt-0.5 leading-snug">
            <p>{t.privacyItem1}</p>
            <p>{t.privacyItem2}</p>
          </div>
        </div>
      </div>

      <div className="px-2 py-0.5 flex items-center justify-between text-[11px] text-slate-500 dark:text-slate-400">
        <div className="flex items-center gap-1.5 flex-wrap">
          <span className="font-medium text-slate-600 dark:text-slate-300">
            {t.lifetimeStatsTitle} :
          </span>
          <span>
            <strong className="text-mint-600 dark:text-mint-400 font-mono font-semibold">
              {formatFileSize(lifetimeSavedBytes, language)}
            </strong>{' '}
            {t.lifetimeSavedInline} •{' '}
            <strong className="text-slate-700 dark:text-slate-200 font-mono font-semibold">
              {lifetimeFilesCount}
            </strong>{' '}
            {lifetimeFilesCount <= 1
              ? t.lifetimeFilesSingleInline
              : t.lifetimeFilesOptimized.toLowerCase()}
          </span>
        </div>

        {lifetimeFilesCount > 0 && (
          confirmResetStats ? (
            <div className="flex items-center gap-1.5 shrink-0 ml-2 animate-fadeIn">
              <span className="text-[10px] text-red-500 font-semibold">{t.confirm} ?</span>
              <button
                type="button"
                onClick={() => {
                  resetLifetimeStats();
                  setConfirmResetStats(false);
                }}
                className="px-1.5 py-0.5 rounded bg-red-500 text-white text-[10px] font-bold cursor-pointer hover:bg-red-600 transition-colors"
              >
                {t.confirm}
              </button>
              <button
                type="button"
                onClick={() => setConfirmResetStats(false)}
                className="px-1.5 py-0.5 rounded border border-slate-300 dark:border-slate-700 text-[10px] text-slate-500 cursor-pointer hover:bg-slate-100 dark:hover:bg-slate-800 transition-colors"
              >
                {t.cancel}
              </button>
            </div>
          ) : (
            <button
              type="button"
              onClick={() => setConfirmResetStats(true)}
              className="text-[10px] text-slate-500 dark:text-slate-400 hover:text-red-500 dark:hover:text-red-400 transition-colors flex items-center gap-1 cursor-pointer shrink-0 ml-2"
              title={t.resetStats}
            >
              <RotateCcw className="w-3 h-3" />
              <span>{t.resetStats}</span>
            </button>
          )
        )}
      </div>
    </div>
  );
};
