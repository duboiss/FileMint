import { describe, it, expect, vi, beforeEach, afterEach } from 'vitest';
import {
  DEFAULT_WATERMARK_OPTIONS,
  appendDateToWatermarkText,
  drawWatermarkOnCanvas,
  formatTodayDate,
} from './watermarkRenderer';

describe('watermarkRenderer helpers', () => {
  beforeEach(() => {
    vi.useFakeTimers();
    vi.setSystemTime(new Date('2026-12-28T10:00:00Z'));
  });

  afterEach(() => {
    vi.useRealTimers();
  });

  it('formats today date per language', () => {
    expect(formatTodayDate('fr')).toBe('28/12/2026');
    expect(formatTodayDate('es')).toBe('28/12/2026');
    expect(formatTodayDate('de')).toBe('28.12.2026');
    expect(formatTodayDate('en')).toBe('2026-12-28');
  });

  it('appends today date without duplicating it', () => {
    const first = appendDateToWatermarkText('Location uniquement', 'fr');
    expect(first).toBe('Location uniquement — 28/12/2026');
    expect(appendDateToWatermarkText(first, 'fr')).toBe(first);
    expect(appendDateToWatermarkText('   ', 'en')).toBe('2026-12-28');
  });

  it('draws nothing when watermark text is empty or whitespace', () => {
    const fillText = vi.fn();
    const ctx = {
      save: vi.fn(),
      restore: vi.fn(),
      fillText,
    } as unknown as CanvasRenderingContext2D;

    drawWatermarkOnCanvas(ctx, 800, 600, { ...DEFAULT_WATERMARK_OPTIONS, text: '   ' });
    expect(fillText).not.toHaveBeenCalled();
  });

  it('draws a single centered stamp in center mode and multiple stamps in tiled mode', () => {
    const makeCtx = () => {
      const fillText = vi.fn();
      const strokeText = vi.fn();
      const ctx = {
        save: vi.fn(),
        restore: vi.fn(),
        translate: vi.fn(),
        rotate: vi.fn(),
        scale: vi.fn(),
        measureText: vi.fn(() => ({ width: 180 })),
        fillText,
        strokeText,
        globalAlpha: 1,
        fillStyle: '',
        strokeStyle: '',
        lineWidth: 1,
        lineJoin: 'round',
        font: '',
        textAlign: 'left',
        textBaseline: 'alphabetic',
      } as unknown as CanvasRenderingContext2D;
      return { ctx, fillText, strokeText };
    };

    const centered = makeCtx();
    drawWatermarkOnCanvas(centered.ctx, 800, 600, {
      ...DEFAULT_WATERMARK_OPTIONS,
      text: 'CONFIDENTIEL',
      mode: 'center',
    });
    expect(centered.fillText).toHaveBeenCalledTimes(1);

    const tiled = makeCtx();
    drawWatermarkOnCanvas(tiled.ctx, 800, 600, {
      ...DEFAULT_WATERMARK_OPTIONS,
      text: 'COPIE ID',
      mode: 'tiled',
      color: '#ffffff',
    });
    expect(tiled.fillText.mock.calls.length).toBeGreaterThan(5);
    expect(tiled.strokeText).toHaveBeenCalledTimes(tiled.fillText.mock.calls.length);
  });
});
