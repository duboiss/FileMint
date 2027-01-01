import { invoke } from '@tauri-apps/api/core';
import type { FileItem } from '../../types';

// Serialize full-resolution decodes. Cache only for the lifetime of this batch item.
const cache = new WeakMap<FileItem, string>();
let pending = Promise.resolve();

export function requestThumbnail(file: FileItem, signal: AbortSignal, show: (url: string) => void) {
  pending = pending.then(async () => {
    if (signal.aborted) return;
    let url = cache.get(file);
    if (!url) {
      url = await invoke<string>('generate_thumbnail', { path: file.path });
      cache.set(file, url);
    }
    if (!signal.aborted) show(url);
  }).catch(() => {
    // The file may have moved or use an unsupported codec. Keep its format glyph.
  });
  return pending;
}
