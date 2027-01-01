import { useEffect, useRef, useState } from 'react';
import { isTauriEnv } from '../../store/helpers';
import type { FileItem } from '../../types';
import { FileText, Image, Video } from '../icons';
import { requestThumbnail } from './thumbnails';

export function FileThumbnail({ file }: { file: FileItem }) {
  const ref = useRef<HTMLSpanElement>(null);
  const [url, setUrl] = useState<string>();

  useEffect(() => {
    if (!ref.current || file.fileType !== 'image' || !isTauriEnv()) return;
    let request: AbortController | undefined;
    const observer = new IntersectionObserver(([entry]) => {
      request?.abort();
      if (entry.isIntersecting) {
        request = new AbortController();
        void requestThumbnail(file, request.signal, (src) => {
          setUrl(src);
          observer.disconnect();
        });
      }
    }, { rootMargin: '80px' });
    observer.observe(ref.current);
    return () => {
      observer.disconnect();
      request?.abort();
    };
  }, [file]);

  const src = isTauriEnv() ? url : file.path;
  return (
    <span ref={ref} className="fm-thumbnail" aria-hidden="true">
      {file.fileType === 'video' ? (
        <><Video size={22} className="text-(--fm-accent)" /> {file.format}</>
      ) : file.fileType === 'pdf' ? (
        <><FileText size={22} className="text-orange-400" /> PDF</>
      ) : src ? (
        <img src={src} alt="" loading="lazy" decoding="async" draggable={false} />
      ) : (
        <><Image /> {file.format}</>
      )}
    </span>
  );
}
