import { ArrowLeft, Clock, FileText, FolderOpen, Image as ImageIcon, Trash2, Video } from '../icons';
import { formatFileSize } from '../../store/useFileMintStore';
import type { Language, TranslationDictionary } from '../../i18n/translations';
import { MAX_TRAY_HISTORY, type TrayHistoryEntry, type TrayHistoryFileType } from './trayHistory';

interface TrayHistoryViewProps {
  entries: TrayHistoryEntry[];
  language: Language;
  t: TranslationDictionary;
  onBack: () => void;
  onClear: () => void;
  onOpenFolder: (path: string) => void;
}

function TypeIcon({ type }: { type: TrayHistoryFileType }) {
  if (type === 'pdf') return <FileText size={15} aria-hidden="true" />;
  if (type === 'video') return <Video size={15} aria-hidden="true" />;
  return <ImageIcon size={15} aria-hidden="true" />;
}

function formatShortTime(timestamp: number, language: Language): string {
  try {
    return new Date(timestamp).toLocaleTimeString(language, {
      hour: '2-digit',
      minute: '2-digit',
    });
  } catch {
    return '';
  }
}

export function TrayHistoryView({
  entries,
  language,
  t,
  onBack,
  onClear,
  onOpenFolder,
}: TrayHistoryViewProps) {
  return (
    <section className="fm-tray-history" aria-label={t.trayHistoryTitle}>
      <div className="fm-tray-history-bar">
        <button
          type="button"
          className="fm-icon-button"
          aria-label={t.trayHistoryBack}
          title={t.trayHistoryBack}
          onClick={onBack}
        >
          <ArrowLeft size={15} aria-hidden="true" />
        </button>
        <span className="fm-tray-history-title">
          {t.trayHistoryTitle}
          <small>{entries.length}/{MAX_TRAY_HISTORY}</small>
        </span>
        {entries.length > 0 && (
          <button
            type="button"
            className="fm-icon-button ml-auto"
            aria-label={t.trayHistoryClear}
            title={t.trayHistoryClear}
            onClick={onClear}
          >
            <Trash2 size={14} aria-hidden="true" />
          </button>
        )}
      </div>

      {entries.length === 0 ? (
        <div className="fm-tray-history-empty">
          <Clock size={22} aria-hidden="true" />
          <span>{t.trayHistoryEmpty}</span>
        </div>
      ) : (
        <ul className="fm-tray-history-list">
          {entries.map((entry) => {
            const pct =
              entry.originalSize > 0 && entry.savedBytes > 0
                ? Math.round((entry.savedBytes / entry.originalSize) * 100)
                : 0;
            return (
              <li key={entry.id} className="fm-tray-history-row">
                <span className="fm-tray-history-icon">
                  <TypeIcon type={entry.fileType} />
                </span>
                <div className="min-w-0 flex-1">
                  <div className="fm-tray-history-name" title={entry.outputPath}>
                    {entry.fileName}
                  </div>
                  <div className="fm-tray-history-meta">
                    <span className="tabular-nums">
                      {formatFileSize(entry.originalSize, language)} → {formatFileSize(entry.finalSize, language)}
                    </span>
                    {pct > 0 && <strong className="fm-tray-saving">−{pct}%</strong>}
                    <span className="fm-tray-time">{formatShortTime(entry.completedAt, language)}</span>
                  </div>
                </div>
                <button
                  type="button"
                  className="fm-icon-button shrink-0"
                  aria-label={`${t.trayHistoryOpenFolder} · ${entry.fileName}`}
                  title={t.trayHistoryOpenFolder}
                  onClick={() => onOpenFolder(entry.outputPath)}
                >
                  <FolderOpen size={15} aria-hidden="true" />
                </button>
              </li>
            );
          })}
        </ul>
      )}
    </section>
  );
}
