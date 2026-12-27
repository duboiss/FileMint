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

import {
  formatFileSize,
  formatResizeSummary,
  getPresetOptions,
  getProfileDisplayName,
  hasActiveImageChanges,
  validateAndSanitizeProfiles,
  MAX_CUSTOM_PROFILES,
  useFileMintStore,
} from './useFileMintStore';
import { translations } from '../i18n/translations';
import type { CustomProfile, FileItem } from '../types';

const makeImageFile = (overrides: Partial<FileItem> = {}): FileItem => ({
  path: '/tmp/photo.jpg',
  name: 'photo.jpg',
  fileType: 'image',
  format: 'JPEG',
  sizeBytes: 1_024_000,
  width: 1920,
  height: 1080,
  ...overrides,
});

describe('formatFileSize', () => {
  it('formats zero and negative bytes according to language', () => {
    expect(formatFileSize(0, 'fr')).toBe('0 octet');
    expect(formatFileSize(-10, 'fr')).toBe('0 octet');
    expect(formatFileSize(0, 'en')).toBe('0 B');
    expect(formatFileSize(0, 'es')).toBe('0 B');
    expect(formatFileSize(0, 'de')).toBe('0 B');
  });

  it('formats bytes, KB/Ko, MB/Mo, and GB/Go', () => {
    expect(formatFileSize(1, 'fr')).toBe('1 octet');
    expect(formatFileSize(512, 'fr')).toBe('512 octets');
    expect(formatFileSize(512, 'en')).toBe('512 B');
    expect(formatFileSize(2048, 'fr')).toBe('2.0 Ko');
    expect(formatFileSize(2048, 'en')).toBe('2.0 KB');
    expect(formatFileSize(5 * 1024 * 1024, 'fr')).toBe('5.00 Mo');
    expect(formatFileSize(5 * 1024 * 1024, 'en')).toBe('5.00 MB');
    expect(formatFileSize(2 * 1024 * 1024 * 1024, 'fr')).toBe('2.00 Go');
    expect(formatFileSize(2 * 1024 * 1024 * 1024, 'de')).toBe('2.00 GB');
  });
});

describe('getProfileDisplayName', () => {
  const makeProfile = (id: string, name: string): CustomProfile => ({
    id,
    name,
    options: getPresetOptions('none'),
    createdAt: 0,
  });

  it('always localizes preset_none regardless of stored name', () => {
    const profile = makeProfile('preset_none', 'None');
    expect(getProfileDisplayName(profile, translations.fr)).toBe('Aucun');
    expect(getProfileDisplayName(profile, translations.en)).toBe('None');
    expect(getProfileDisplayName(profile, translations.es)).toBe('Ninguno');
    expect(getProfileDisplayName(profile, translations.de)).toBe('Keine');
  });

  it('re-localizes legacy built-in profile names across all languages', () => {
    expect(getProfileDisplayName(makeProfile('preset_web', 'Web'), translations.fr)).toBe(
      translations.fr.presetWeb
    );
    expect(getProfileDisplayName(makeProfile('preset_quality', 'Quality'), translations.fr)).toBe(
      translations.fr.presetQuality
    );
    expect(getProfileDisplayName(makeProfile('preset_quality', 'Qualité'), translations.de)).toBe(
      translations.de.presetQuality
    );
    expect(getProfileDisplayName(makeProfile('preset_light', 'Light'), translations.es)).toBe(
      translations.es.presetLight
    );
    expect(getProfileDisplayName(makeProfile('preset_light', 'Leicht'), translations.en)).toBe(
      translations.en.presetLight
    );
  });

  it('preserves user-renamed built-in and custom profile names', () => {
    expect(getProfileDisplayName(makeProfile('preset_quality', 'Mon Preset'), translations.en)).toBe(
      'Mon Preset'
    );
    expect(getProfileDisplayName(makeProfile('custom_1', 'Client Logo'), translations.fr)).toBe(
      'Client Logo'
    );
  });
});

describe('hasActiveImageChanges', () => {
  it('returns false for untouched "none" preset', () => {
    const opts = getPresetOptions('none');
    expect(hasActiveImageChanges(opts, makeImageFile())).toBe(false);
  });

  it('detects percentage resize changes', () => {
    const base = getPresetOptions('none');
    expect(hasActiveImageChanges({ ...base, resize_mode: { Percentage: { percent: 100 } } })).toBe(
      false
    );
    expect(hasActiveImageChanges({ ...base, resize_mode: { Percentage: { percent: 50 } } })).toBe(
      true
    );
  });

  it('evaluates Exact resize against actual file dimensions', () => {
    const base = getPresetOptions('none');
    const file = makeImageFile({ width: 1200, height: 800 });
    expect(
      hasActiveImageChanges({ ...base, resize_mode: { Exact: { width: 1200, height: 800 } } }, file)
    ).toBe(false);
    expect(
      hasActiveImageChanges({ ...base, resize_mode: { Exact: { width: 800, height: 600 } } }, file)
    ).toBe(true);
  });

  it('evaluates MaxBounds only when image exceeds bounds', () => {
    const base = getPresetOptions('none');
    const smallFile = makeImageFile({ width: 800, height: 600 });
    const bigFile = makeImageFile({ width: 4000, height: 3000 });
    const opts = { ...base, resize_mode: { MaxBounds: { max_width: 1920, max_height: 1080 } } };
    expect(hasActiveImageChanges(opts, smallFile)).toBe(false);
    expect(hasActiveImageChanges(opts, bigFile)).toBe(true);
  });

  it('detects format, compression, manipulation, metadata, and target size changes', () => {
    const base = getPresetOptions('none');
    expect(hasActiveImageChanges({ ...base, format: 'Webp' })).toBe(true);
    expect(hasActiveImageChanges({ ...base, compress: true })).toBe(true);
    expect(hasActiveImageChanges({ ...base, rotation: 90 })).toBe(true);
    expect(hasActiveImageChanges({ ...base, rotation: 360 })).toBe(false);
    expect(hasActiveImageChanges({ ...base, flip_horizontal: true })).toBe(true);
    expect(hasActiveImageChanges({ ...base, color_filter: 'sepia' })).toBe(true);
    expect(hasActiveImageChanges({ ...base, metadata_policy: 'RemoveAll' })).toBe(true);
    expect(hasActiveImageChanges({ ...base, target_size_kb: 200, compress: false })).toBe(false);
    expect(hasActiveImageChanges({ ...base, target_size_kb: 200, compress: true })).toBe(true);
  });
});

describe('formatResizeSummary', () => {
  it('formats each resize mode cleanly', () => {
    const base = getPresetOptions('none');
    expect(formatResizeSummary(base)).toBe('100%');
    expect(formatResizeSummary({ ...base, resize_mode: { Percentage: { percent: 75 } } })).toBe(
      '75%'
    );
    expect(
      formatResizeSummary({
        ...base,
        resize_mode: { MaxBounds: { max_width: 1920, max_height: 1080 } },
      })
    ).toBe('Max 1920×1080');
    expect(
      formatResizeSummary({ ...base, resize_mode: { Exact: { width: 800, height: 0 } } })
    ).toBe('800×auto');
  });
});

describe('validateAndSanitizeProfiles', () => {
  it('returns null for invalid payloads or empty arrays', () => {
    expect(validateAndSanitizeProfiles(null)).toBeNull();
    expect(validateAndSanitizeProfiles('invalid')).toBeNull();
    expect(validateAndSanitizeProfiles({})).toBeNull();
    expect(validateAndSanitizeProfiles([])).toBeNull();
  });

  it('accepts wrapper object and sanitizes out-of-range fields', () => {
    const result = validateAndSanitizeProfiles({
      profiles: [
        {
          id: '  my_id  ',
          name: '  ' + 'A'.repeat(80),
          options: {
            format: 'InvalidFormat',
            quality: 150,
            rotation: -90,
            grayscale: true,
            metadata_policy: 'BadPolicy',
          },
        },
      ],
    });

    expect(result).not.toBeNull();
    expect(result).toHaveLength(1);
    expect(result![0].id).toBe('my_id');
    expect(result![0].name.length).toBe(50);
    expect(result![0].options.format).toBe('Webp');
    expect(result![0].options.quality).toBe(80);
    expect(result![0].options.rotation).toBe(270);
    expect(result![0].options.color_filter).toBe('grayscale');
    expect(result![0].options.metadata_policy).toBe('RemoveGps');
  });

  it('caps imported non-none profiles at MAX_CUSTOM_PROFILES', () => {
    const input = Array.from({ length: MAX_CUSTOM_PROFILES + 5 }, (_, i) => ({
      id: `custom_${i}`,
      name: `Profile ${i}`,
      options: getPresetOptions('web'),
    }));
    const result = validateAndSanitizeProfiles(input);
    expect(result).toHaveLength(MAX_CUSTOM_PROFILES);
  });
});

describe('useFileMintStore composition', () => {
  it('exposes initial state from every slice without missing keys', () => {
    const state = useFileMintStore.getState();
    expect(state.screen).toBe('home');
    expect(state.defaultImageTab).toBeDefined();
    expect(state.defaultImagePreset).toBeDefined();
    expect(state.customProfiles.length).toBeGreaterThanOrEqual(4);
    expect(state.pdfToolMode).toBe('compress');
    expect(state.pdfOptions.profile).toBe('Balanced');
    expect(state.destinationConfig.mode).toBe('FileMintSubfolder');
    expect(state.t).toBeDefined();
    expect(typeof state.checkUpdates).toBe('function');
    expect(typeof state.refreshPreview).toBe('function');
    expect(typeof state.executePdfToImage).toBe('function');
  });
});
