import { describe, it, expect, vi } from 'vitest';

vi.mock('pdfjs-dist', () => ({
  GlobalWorkerOptions: { workerSrc: '' },
  getDocument: vi.fn(),
}));

vi.mock('pdfjs-dist/build/pdf.worker.mjs?url', () => ({
  default: '',
}));

import { parsePageRange, formatPageRange } from './pdfPreviewRenderer';

describe('parsePageRange', () => {
  it('returns empty array for empty, whitespace, or non-positive maxPages', () => {
    expect(parsePageRange('', 10)).toEqual([]);
    expect(parsePageRange('   ', 10)).toEqual([]);
    expect(parsePageRange('1-3', 0)).toEqual([]);
    expect(parsePageRange('1-3', -5)).toEqual([]);
  });

  it('parses single pages, ranges, and semicolons sorted without duplicates', () => {
    expect(parsePageRange('5, 1-3, 2; 4', 10)).toEqual([1, 2, 3, 4, 5]);
    expect(parsePageRange('1 3 5', 10)).toEqual([1, 3, 5]);
  });

  it('handles reversed ranges gracefully', () => {
    expect(parsePageRange('6-3', 10)).toEqual([3, 4, 5, 6]);
  });

  it('supports end / fin keywords', () => {
    expect(parsePageRange('8-fin', 10)).toEqual([8, 9, 10]);
    expect(parsePageRange('8-end', 10)).toEqual([8, 9, 10]);
  });

  it('supports even / pairs, odd / impairs, and all / toutes / * keywords', () => {
    expect(parsePageRange('pairs', 6)).toEqual([2, 4, 6]);
    expect(parsePageRange('even', 6)).toEqual([2, 4, 6]);
    expect(parsePageRange('impairs', 6)).toEqual([1, 3, 5]);
    expect(parsePageRange('odd', 6)).toEqual([1, 3, 5]);
    expect(parsePageRange('toutes', 4)).toEqual([1, 2, 3, 4]);
    expect(parsePageRange('all', 4)).toEqual([1, 2, 3, 4]);
    expect(parsePageRange('*', 4)).toEqual([1, 2, 3, 4]);
  });

  it('clamps out-of-bounds pages and ignores invalid tokens', () => {
    expect(parsePageRange('0, 2, 12, abc, 4-20', 5)).toEqual([2, 4, 5]);
    expect(parsePageRange('99', 5)).toEqual([]);
  });
});

describe('formatPageRange', () => {
  it('returns empty string for empty input', () => {
    expect(formatPageRange([])).toBe('');
  });

  it('compacts contiguous runs and preserves single pages', () => {
    expect(formatPageRange([1, 2, 3, 5, 7, 8, 9, 12])).toBe('1-3, 5, 7-9, 12');
    expect(formatPageRange([4])).toBe('4');
  });

  it('sorts and deduplicates unsorted input', () => {
    expect(formatPageRange([5, 3, 1, 2, 3, 7, 6])).toBe('1-3, 5-7');
  });
});
