import { pickDemoFiles } from '../demo/initialize';
import { open } from '@tauri-apps/plugin-dialog';
import { isTauriEnv, useFileMintStore } from '../store/useFileMintStore';

const imageExtensions = ['jpg', 'jpeg', 'png', 'webp', 'avif', 'heic', 'heif', 'bmp', 'gif', 'tiff'];
const videoExtensions = ['mp4', 'mov', 'mkv', 'webm', 'avi', 'm4v'];

export async function pickFiles(kind?: 'image' | 'pdf' | 'video') {
  const { t, screen, addFiles, addQuickDropFiles, ffmpegStatus } = useFileMintStore.getState();
  const express = screen === 'quick_drop';
  if (!isTauriEnv()) {
    if (__FILEMINT_DEMO__) return pickDemoFiles(kind);
    return;
  }

  const formats = {
    image: { name: t.tabPdfToImage, extensions: imageExtensions },
    pdf: { name: 'PDF', extensions: ['pdf'] },
    video: { name: t.videosCardTitle, extensions: videoExtensions },
  };
  const supported = [formats.image, formats.pdf];
  if (ffmpegStatus?.available) supported.push(formats.video);
  const filters = kind ? [formats[kind]] : [
    { name: t.selectFiles, extensions: supported.flatMap((format) => format.extensions) }, ...supported,
  ];
  try {
    const selected = await open({ multiple: true, filters });
    if (!selected) return;
    const paths = Array.isArray(selected) ? selected : [selected];
    await (express ? addQuickDropFiles(paths) : addFiles(paths));
  } catch (error) {
    useFileMintStore.getState().showAppToast(t.fileLoadError, String(error), 'error');
  }
}
