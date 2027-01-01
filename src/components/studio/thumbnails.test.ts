import { describe, expect, it, vi } from 'vitest';
import { invoke } from '@tauri-apps/api/core';
import { demoPhotos } from '../../demo/files';
import { requestThumbnail } from './thumbnails';

vi.mock('@tauri-apps/api/core', () => ({ invoke: vi.fn() }));

describe('Native filmstrip', () => {
  it('serializes decodes, skips offscreen files and reuses the thumbnail when scrolling back', async () => {
    const first = new AbortController();
    const next = new AbortController();
    const show = vi.fn();
    let finish!: (data: string) => void;
    vi.mocked(invoke).mockReturnValueOnce(new Promise((resolve) => { finish = resolve; }));
    const running = requestThumbnail(demoPhotos[0], first.signal, show);
    const offscreen = requestThumbnail(demoPhotos[1], next.signal, show);
    await Promise.resolve();
    expect(invoke).toHaveBeenCalledTimes(1);
    first.abort();
    next.abort();
    finish('thumbnail-0');
    await Promise.all([running, offscreen]);
    expect(show).not.toHaveBeenCalled();
    await requestThumbnail(demoPhotos[0], new AbortController().signal, show);
    expect(show).toHaveBeenCalledExactlyOnceWith('thumbnail-0');
    expect(invoke).toHaveBeenCalledTimes(1);
  });

  it('keeps decoding the rest of the batch after an unreadable file', async () => {
    const show = vi.fn();
    const { signal } = new AbortController();
    vi.mocked(invoke).mockRejectedValueOnce(new Error('missing')).mockResolvedValueOnce('thumbnail-2');
    await requestThumbnail(demoPhotos[1], signal, show);
    await requestThumbnail(demoPhotos[2], signal, show);
    expect(show).toHaveBeenCalledExactlyOnceWith('thumbnail-2');
  });
});
