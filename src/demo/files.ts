import type { FileItem } from '../types';

const photos = [
  ['Dolomites', 4.82, '/demo/dolomites.webp'],
  ['Braies', 3.6, '/illustrations/lake.webp'],
  ['Stelvio', 6.14, '/demo/stelvio.webp'],
  ['Sunrise', 5.32, '/illustrations/sunrise.webp'],
  ['Meadow', 2.48, '/demo/meadow.webp'],
  ['Cortina', 4.04, '/illustrations/road.webp'],
] as const;

export const demoPhotos: FileItem[] = __FILEMINT_DEMO__ ? photos.map(([stem, mb, path]) => ({
  path,
  name: `${stem}.jpg`,
  sizeBytes: Math.round(mb * 1024 ** 2),
  fileType: 'image',
  format: 'JPEG',
  width: 4800,
  height: 3200,
})) : [];

export const demoPdf: FileItem = {
  path: '/demo/Alps.pdf', name: 'Alps.pdf', sizeBytes: 8900000, fileType: 'pdf', format: 'PDF',
};

export function sampleBatch(kind?: 'image' | 'pdf') {
  if (kind === 'image') return [...demoPhotos];
  if (kind === 'pdf') return [demoPdf];
  return [demoPhotos[0], demoPdf, demoPhotos[1]];
}
