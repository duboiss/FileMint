import { FileText, Image as ImageIcon, Video } from '../icons';
import { demoPhotos } from '../../demo/files';
import { isTauriEnv } from '../../store/helpers';
import type { FileItem } from '../../types';
import { FileThumbnail } from '../studio/FileThumbnail';
import '../studio/filmstrip.css';

interface BatchThumbnailProps {
  name: string;
  file?: FileItem;
}

export function BatchThumbnail({ name, file }: BatchThumbnailProps) {
  const source = __FILEMINT_DEMO__ && !isTauriEnv() ? demoPhotos.find((photo) => photo.name === name) : file;
  const isVideo = file?.fileType === 'video' || /\.(mp4|webm|mov|mkv|avi|m4v)$/i.test(name);
  const Icon = isVideo ? Video : name.toLowerCase().endsWith('.pdf') ? FileText : ImageIcon;
  return (
    <span aria-hidden="true" className="grid h-10 w-14 shrink-0 place-items-center overflow-hidden rounded-[7px] bg-(--fm-field) text-(--fm-sub)">
      {source?.fileType === 'image' ? <FileThumbnail file={source} /> : <Icon className="size-5" />}
    </span>
  );
}
