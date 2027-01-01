import { describe, it, expect, vi } from 'vitest';

vi.mock('pdfjs-dist', () => ({
  GlobalWorkerOptions: { workerSrc: '' },
  getDocument: vi.fn(),
}));

vi.mock('pdfjs-dist/build/pdf.worker.mjs?url', () => ({
  default: '',
}));

vi.mock('@tauri-apps/api/core', () => ({
  invoke: vi.fn(),
}));

vi.mock('@tauri-apps/plugin-dialog', () => ({
  open: vi.fn(),
}));

import { formatPreviewName } from './DestinationPicker';
import { getPresetOptions } from '../store/useFileMintStore';
import type { FileItem, PdfCompressionOptions, PreviewResult } from '../types';

const sampleImage: FileItem = {
  path: '/tmp/Sunset.jpeg',
  name: 'Sunset.jpeg',
  fileType: 'image',
  format: 'JPEG',
  sizeBytes: 500_000,
  width: 2400,
  height: 1600,
};

const samplePdf: FileItem = {
  path: '/tmp/Contract.pdf',
  name: 'Contract.pdf',
  fileType: 'pdf',
  format: 'PDF',
  sizeBytes: 1_200_000,
};

const defaultPdfOpts: PdfCompressionOptions = {
  profile: 'Balanced',
  optimize_structure: true,
  recompress_images: true,
};

describe('formatPreviewName', () => {
  it('uses the video output extension and profile regardless of image export settings', () => {
    const clip: FileItem = { ...sampleImage, name: 'Alps.mov', fileType: 'video', format: 'MOV' };
    const result = formatPreviewName(
      '{nom}_{profile}_{index}', clip, getPresetOptions('web'), defaultPdfOpts, null, 2, 'en',
      { output_format: 'webm_vp9', profile: 'high' }
    );
    expect(result).toBe('Alps_high_02.webm');
  });

  it('replaces image tokens using preview dimensions and mapped extension', () => {
    const preview: PreviewResult = {
      data_url: '',
      original_width: 2400,
      original_height: 1600,
      new_width: 1200,
      new_height: 800,
      estimated_bytes: 120_000,
      original_bytes: 500_000,
      saved_percentage: 76,
      transparency_loss_warning: false,
    };
    const opts = { ...getPresetOptions('web'), format: 'Webp' as const, quality: 82 };
    const result = formatPreviewName(
      '{nom}_{largeur}x{hauteur}_q{qualite}_{index}',
      sampleImage,
      opts,
      defaultPdfOpts,
      preview,
      3,
      'fr'
    );
    expect(result).toBe('Sunset_1200x800_q82_03.webp');
  });

  it('normalizes jpeg extension to jpg when keeping Original format', () => {
    const opts = { ...getPresetOptions('none'), format: 'Original' as const };
    expect(formatPreviewName('{nom}', sampleImage, opts, defaultPdfOpts, null, 1, 'en')).toBe(
      'Sunset.jpg'
    );
  });

  it('cleans image-specific tokens for PDFs and localizes profile slugs', () => {
    const opts = getPresetOptions('web');
    expect(
      formatPreviewName(
        '{nom}_{largeur}x{hauteur}_q{qualite}_{profil}',
        samplePdf,
        opts,
        { ...defaultPdfOpts, profile: 'Readable' },
        null,
        1,
        'fr'
      )
    ).toBe('Contract_lisible.pdf');
    expect(
      formatPreviewName(
        '{nom}_{profile}',
        samplePdf,
        opts,
        { ...defaultPdfOpts, profile: 'Balanced' },
        null,
        1,
        'de'
      )
    ).toBe('Contract_ausgewogen.pdf');
    expect(
      formatPreviewName(
        '{nom}_{profile}',
        samplePdf,
        opts,
        { ...defaultPdfOpts, profile: 'Readable' },
        null,
        1,
        'es'
      )
    ).toBe('Contract_legible.pdf');
  });

  it('sanitizes forbidden filename characters and trims stray separators', () => {
    const opts = { ...getPresetOptions('none'), format: 'Png' as const };
    expect(
      formatPreviewName('__my:bad*file?name__--', sampleImage, opts, defaultPdfOpts, null, 1, 'en')
    ).toBe('my_bad_file_name.png');
  });
});
