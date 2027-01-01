import { useState } from 'react';
import { formatFileSize, useFileMintStore } from '../store/useFileMintStore';
import { pickFiles } from '../utils/pickFiles';
import { getPlatformOS } from '../utils/platform';
import { FileText, Image, Plus, Video } from './icons';
import { MediaFan } from './home/MediaFan';
import './home/dropzone.css';

interface DropzoneProps {
  nativeDrag?: boolean;
  onVideoSettings: () => void;
}

export function Dropzone({ nativeDrag = false, onVideoSettings }: DropzoneProps) {
  const { language, t, lifetimeSavedBytes, lifetimeFilesCount, ffmpegStatus } = useFileMintStore();
  const [dragging, setDragging] = useState(false);

  return (
    <section
      className="fm-dropzone"
      data-dragging={dragging || nativeDrag}
      onDragOver={(event) => { event.preventDefault(); setDragging(true); }}
      onDragLeave={(event) => {
        if (!event.currentTarget.contains(event.relatedTarget as Node | null)) setDragging(false);
      }}
      onDrop={(event) => { event.preventDefault(); setDragging(false); }}
    >
      <MediaFan />
      <h1>{t.dropTitle}<span>.</span></h1>
      <div className="fm-media-types">
        <button onClick={() => pickFiles('image')} title={t.imagesCardSubtitle}>
          <Image /> {t.tabPdfToImage}
        </button>
        <button onClick={() => pickFiles('pdf')} title={t.pdfCardSubtitle}>
          <FileText /> PDF
        </button>
        <button
          onClick={() => ffmpegStatus?.available ? pickFiles('video') : onVideoSettings()}
          title={ffmpegStatus?.available ? t.videosCardSubtitle : t.videoFfmpegMissingDesc}
        >
          <Video /> {t.videosCardTitle}
          {ffmpegStatus?.available === false && (
            <span className="rounded-md bg-(--fm-field) px-1.5 py-0.5 text-[11px]">{t.videosCardFfmpegBadge}</span>
          )}
        </button>
      </div>
      <button className="fm-primary h-[52px] px-5" onClick={() => pickFiles()} title={t.dropSubtitle}>
        <Plus size={20} strokeWidth={2.2} />
        {t.selectFiles}
        <kbd>{getPlatformOS() === 'macos' ? '⌘ O' : 'Ctrl O'}</kbd>
      </button>
      {lifetimeFilesCount > 0 && (
        <p className="absolute bottom-5 text-xs text-(--fm-muted)">
          {formatFileSize(lifetimeSavedBytes, language)}{' '}
          {lifetimeSavedBytes <= 1 ? t.lifetimePillSavedSingle : t.lifetimePill} · {lifetimeFilesCount}{' '}
          {lifetimeFilesCount === 1 ? t.lifetimePillFilesSingle : t.lifetimePillFiles}
        </p>
      )}
    </section>
  );
}
