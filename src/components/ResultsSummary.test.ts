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

import { hasMultipleOutputFolders } from './ResultsSummary';

describe('hasMultipleOutputFolders', () => {
  it('returns false when all generated files share the same folder', () => {
    expect(
      hasMultipleOutputFolders([
        { output_path: 'C:\\Docs\\FileMint\\doc_page_01.jpg' },
        { output_path: 'C:\\Docs\\FileMint\\doc_page_02.jpg' },
      ])
    ).toBe(false);
  });

  it('normalizes mixed slashes and casing when comparing folders', () => {
    expect(
      hasMultipleOutputFolders([
        { output_path: 'C:/Docs/FileMint/a.jpg' },
        { output_path: 'c:\\docs\\filemint\\b.jpg' },
      ])
    ).toBe(false);
  });

  it('returns true when outputs span at least two distinct folders', () => {
    expect(
      hasMultipleOutputFolders([
        { output_path: 'C:\\Photos\\FileMint\\a.webp' },
        { output_path: 'C:\\Docs\\FileMint\\b.pdf' },
      ])
    ).toBe(true);
    expect(
      hasMultipleOutputFolders([
        { output_path: '/Users/alex/Photos/a.jpg' },
        { output_path: '/Users/alex/Downloads/b.jpg' },
      ])
    ).toBe(true);
  });

  it('ignores failed items with null output_path', () => {
    expect(
      hasMultipleOutputFolders([
        { output_path: '/tmp/out/a.jpg' },
        { output_path: null },
      ])
    ).toBe(false);
  });

  it('compares Windows network shares without case distinctions and respects case-sensitive paths', () => {
    expect(hasMultipleOutputFolders([
      { output_path: '//server/Assets/FileMint/a.jpg' },
      { output_path: '//server/assets/FileMint/b.jpg' },
    ])).toBe(false);
    expect(hasMultipleOutputFolders([
      { output_path: '/output/Assets/a.jpg' },
      { output_path: '/output/assets/b.jpg' },
    ])).toBe(true);
    expect(hasMultipleOutputFolders([
      { output_path: 'a.jpg' },
      { output_path: 'b.jpg' },
    ])).toBe(false);
  });
});
