// @vitest-environment jsdom
import { act, cleanup, fireEvent, render, screen, waitFor, within } from '@testing-library/react';
import '@testing-library/jest-dom/vitest';
import { afterEach, beforeEach, describe, expect, it, vi } from 'vitest';
import { translations } from '../../i18n/translations';
import { clearPreviewDebounce } from '../../store/runtime';
import { getPresetOptions, useFileMintStore as store } from '../../store/useFileMintStore';
import type { FileItem, PreviewResult } from '../../types';
import { SideBySidePreview } from './SideBySidePreview';

const file: FileItem = {
  path: '/Dolomites.jpg', name: 'Dolomites.jpg', fileType: 'image',
  width: 4800, height: 3200, sizeBytes: 4 * 1024 ** 2, format: 'JPEG',
};
const preview: PreviewResult = {
  data_url: '/after.webp', original_data_url: '/before.jpg',
  original_width: 4800, original_height: 3200, new_width: 1620, new_height: 1080,
  original_bytes: file.sizeBytes, estimated_bytes: 1024 ** 2, saved_percentage: 75,
  transparency_loss_warning: false,
};
const pdf: FileItem = { path: '/Alps.pdf', name: 'Alps.pdf', fileType: 'pdf', format: 'PDF', sizeBytes: file.sizeBytes };
const t = translations.fr;

beforeEach(() => {
  store.setState({
    ...store.getInitialState(),
    language: 'fr', t, files: [file], activePreviewIndex: 0, preview,
    imageOptions: getPresetOptions('web'), activeImageTab: 'presets',
  });
});

afterEach(() => {
  cleanup();
  clearPreviewDebounce();
  vi.restoreAllMocks();
  vi.unstubAllGlobals();
});

describe('Studio preview', () => {
  it.each(['fr', 'en', 'de', 'es'] as const)('labels the comparison and estimate in %s', (language) => {
    const labels = translations[language];
    store.setState({ language, t: labels });
    render(<SideBySidePreview />);
    expect(screen.getByRole('slider', { name: labels.previewCompareLabel })).toHaveValue('52');
    expect(screen.getByRole('status')).toHaveTextContent(labels.previewEstimate);
    expect(screen.getByRole('status')).toHaveTextContent(/−75\s?%/);
    expect(screen.getByText(labels.zoomFit)).toBeVisible();
    expect(screen.getByText('WebP')).toBeInTheDocument();
    expect(screen.getByAltText(labels.previewOriginal)).toHaveAttribute('src', preview.original_data_url);
    expect(screen.getByAltText(labels.previewResultLabel)).toHaveAttribute('src', preview.data_url);
  });

  it('keeps the slider position across modes, pans the two images together, and resets zoom for a new file', () => {
    render(<SideBySidePreview />);
    const slider = screen.getByRole('slider');
    fireEvent.pointerDown(screen.getByAltText(t.previewResultLabel), { button: 0, pointerId: 1, clientX: 1 });
    fireEvent.pointerUp(screen.getByAltText(t.previewResultLabel), { pointerId: 1 });
    expect(slider).toHaveFocus();
    fireEvent.change(slider, { target: { value: '35' } });
    expect(screen.getByAltText(t.previewOriginal).parentElement).toHaveStyle({ clipPath: 'inset(0 65% 0 0)' });
    fireEvent.click(screen.getByRole('button', { name: t.viewSideBySide }));
    expect(screen.queryByRole('slider')).toBeNull();
    fireEvent.click(screen.getByRole('button', { name: t.zoomIn }));
    expect(screen.getByRole('button', { name: t.resetZoom })).toHaveTextContent('125 %');
    const original = screen.getByAltText(t.previewOriginal);
    const result = screen.getByAltText(t.previewResultLabel);
    expect(original.style.transform).toContain('scale(1.25)');
    const before = result.style.transform;
    fireEvent.pointerDown(result, { pointerId: 1, button: 0, clientX: 1, clientY: 1 });
    fireEvent.pointerMove(result, { pointerId: 1, clientX: 0, clientY: 0 });
    fireEvent.pointerUp(result, { pointerId: 1 });
    expect(result.style.transform).not.toBe(before);
    expect(result.style.transform).toBe(original.style.transform);
    fireEvent.click(screen.getByRole('button', { name: t.viewSplit }));
    expect(screen.getByRole('slider')).toHaveValue('35');
    act(() => store.setState({ files: [{ ...file, path: '/new.jpg' }], previewLoading: true }));
    expect(screen.getByText(t.zoomFit)).toBeVisible();
    expect(screen.queryByAltText(t.previewOriginal)).toBeNull();
    expect(screen.getByText(t.previewLoading)).toBeInTheDocument();
    act(() => store.setState({ previewLoading: false, preview: { ...preview, data_url: '/new.webp' } }));
    expect(screen.getByRole('slider')).toHaveValue('35');
  });

  it('distinguishes a larger output from a reduction and shows a localized target size', () => {
    store.setState({ preview: { ...preview, estimated_bytes: 5 * 1024 ** 2, saved_percentage: 0 } });
    render(<SideBySidePreview />);
    expect(screen.getByRole('status')).toHaveTextContent(/\+25\s%/);
    act(() => store.setState({ imageOptions: { ...getPresetOptions('web'), target_size_kb: 512 } }));
    expect(screen.getByTitle(t.targetSizeTitle)).toHaveTextContent('≤ 512 Ko');
  });

  it('explains significant JPEG size changes when rotated without compression', () => {
    store.setState({
      imageOptions: { ...getPresetOptions('none'), rotation: 90, compress: false },
      preview: { ...preview, estimated_bytes: Math.round(file.sizeBytes * 0.6), saved_percentage: 40 },
    });
    render(<SideBySidePreview />);

    const hintBtn = screen.getByRole('button', { name: t.previewReencodeHint });
    expect(hintBtn).toBeVisible();
    fireEvent.click(hintBtn);
    expect(screen.getByRole('tooltip')).toHaveTextContent(t.previewReencodeHint);

    // Hidden when compression is explicitly enabled
    act(() => store.setState({ imageOptions: { ...getPresetOptions('quality'), rotation: 90 } }));
    expect(screen.queryByRole('button', { name: t.previewReencodeHint })).toBeNull();
  });

  it('explains why an already-compressed image grows when output exceeds original size', () => {
    store.setState({
      imageOptions: { ...getPresetOptions('quality'), format: 'Jpeg', quality: 100 },
      preview: { ...preview, estimated_bytes: Math.round(file.sizeBytes * 1.56), saved_percentage: 0 },
    });
    render(<SideBySidePreview />);

    const hintBtn = screen.getByRole('button', { name: t.previewLargerHint });
    expect(hintBtn).toBeVisible();
    fireEvent.click(hintBtn);
    expect(screen.getByRole('tooltip')).toHaveTextContent(t.previewLargerHint);
  });

  it('hides inactive comparisons and renders transformed results without stretching the original', () => {
    store.setState({ imageOptions: getPresetOptions('none') });
    render(<SideBySidePreview />);
    expect(screen.getByRole('button', { name: t.viewSplit })).toBeDisabled();
    expect(screen.queryByRole('slider')).toBeNull();
    expect(screen.getByRole('status')).not.toHaveTextContent(t.previewEstimate);
    act(() => store.setState({
      imageOptions: { ...getPresetOptions('none'), rotation: 90 },
      preview: { ...preview, new_width: 3200, new_height: 4800 },
    }));
    fireEvent.click(screen.getByRole('button', { name: t.viewSideBySide }));
    const frameRatio = (alt: string) => parseFloat(
      screen.getByAltText(alt).closest<HTMLElement>('.fm-preview-frame')!.style.aspectRatio,
    );
    expect(frameRatio(t.previewResultLabel)).toBeCloseTo(3200 / 4800);
    expect(frameRatio(t.previewOriginal)).toBeCloseTo(1.5);
  });

  it('fits small previews to each stage and uses decoded dimensions only for the matching source', async () => {
    vi.stubGlobal('ResizeObserver', undefined);
    store.setState({ preview: { ...preview, new_width: 480, new_height: 320 } });
    render(<SideBySidePreview />);
    const stage = document.querySelector<HTMLElement>('.fm-preview-stage')!;
    vi.spyOn(stage, 'getBoundingClientRect').mockReturnValue(new DOMRect(0, 0, 810, 360));
    fireEvent(window, new Event('resize'));
    const frame = (image: HTMLElement) => image.closest('.fm-preview-frame')!;
    expect(frame(screen.getByAltText(t.previewResultLabel))).toHaveStyle({ width: '540px', height: '360px' });

    fireEvent.click(screen.getByRole('button', { name: t.viewSideBySide }));
    const result = screen.getByAltText(t.previewResultLabel);
    expect(frame(result)).toHaveTextContent('480 × 320 px');
    expect(frame(result)).toHaveStyle({ width: '400px', height: '267px' });
    Object.defineProperties(result, { naturalWidth: { value: 120 }, naturalHeight: { value: 240 } });
    fireEvent.load(result);
    expect(frame(result)).toHaveStyle({ width: '180px', height: '360px' });
    expect(frame(screen.getByAltText(t.previewOriginal))).toHaveStyle({ width: '400px', height: '267px' });
    act(() => store.setState({ preview: { ...preview, data_url: '/updated.webp' } }));
    expect(frame(result)).toHaveStyle({ width: '400px', height: '267px' });

    fireEvent.click(screen.getByRole('button', { name: t.enlarge }));
    const modal = await screen.findByRole('dialog');
    // The lazy dialog can render before its resize listener is attached.
    await waitFor(() => expect(modal.contains(document.activeElement)).toBe(true));
    const fullStage = modal.querySelector<HTMLElement>('.fm-preview-stage')!;
    vi.spyOn(fullStage, 'getBoundingClientRect').mockReturnValue(new DOMRect(0, 0, 1010, 480));
    fireEvent(window, new Event('resize'));
    const dialog = within(modal);
    expect(frame(dialog.getByAltText(t.previewResultLabel))).toHaveStyle({ width: '500px', height: '333px' });
    fireEvent.click(dialog.getByRole('button', { name: t.viewSingle }));
    expect(frame(dialog.getByAltText(t.previewResultLabel))).toHaveStyle({ width: '720px', height: '480px' });
  });

  it('supports full-screen keyboard controls, the A/B lens and focus restoration', async () => {
    render(<SideBySidePreview />);
    const enlarge = screen.getByRole('button', { name: t.enlarge });
    enlarge.focus();
    fireEvent.click(enlarge);
    const modal = await screen.findByRole('dialog', { name: file.name });
    await waitFor(() => expect(modal.contains(document.activeElement)).toBe(true));
    const dialog = within(modal);
    fireEvent.keyDown(window, { key: '+' });
    expect(dialog.getByRole('button', { name: t.resetZoom })).toHaveTextContent('125 %');
    fireEvent.keyDown(window, { key: '0' });
    expect(dialog.getByText(t.zoomFit)).toBeInTheDocument();
    fireEvent.keyDown(window, { key: '[' });
    expect(store.getState().imageOptions.quality).toBe(70);
    fireEvent.keyDown(window, { key: 'l' });
    fireEvent.pointerMove(dialog.getByAltText(t.previewResultLabel), { clientX: 200, clientY: 180 });
    expect(document.querySelector('.fm-preview-lens')).toHaveTextContent('200%');
    fireEvent.keyDown(window, { key: ' ' });
    expect(document.querySelector('.fm-preview-lens')).toHaveTextContent('400%');
    fireEvent.keyDown(window, { key: 'Escape' });
    expect(screen.queryByRole('dialog')).toBeNull();
    expect(enlarge).toHaveFocus();
  });

  it('does not invent a PDF estimate or carry it into unrelated PDF tools', () => {
    store.setState({ files: [pdf], pdfToolMode: 'compress', preview: null, previewLoading: true });
    render(<SideBySidePreview />);
    expect(screen.getByRole('status')).not.toHaveTextContent(t.previewEstimate);
    act(() => store.setState({ pdfOptions: { ...store.getState().pdfOptions, target_size_kb: 2048 } }));
    expect(screen.getByRole('status')).toHaveTextContent('2,00 Mo');
    expect(screen.getByRole('status')).toHaveTextContent(/−50\s%/);
    act(() => store.setState({ pdfToolMode: 'merge', preview, previewLoading: false }));
    expect(screen.getByRole('status')).not.toHaveTextContent(t.previewEstimate);
  });

  it('routes PDF selection, organization and watermark views without losing their controls', async () => {
    store.setState({ files: [pdf], pdfToolMode: 'split', activePdfTotalPages: 3 });
    render(<SideBySidePreview />);
    await screen.findAllByRole('checkbox');
    fireEvent.click(screen.getByRole('button', { name: t.pdfSelectOdd }));
    expect(store.getState().selectedPdfPages).toEqual([1, 3]);
    act(() => store.setState({ pdfToolMode: 'to_image' }));
    expect(screen.getByRole('checkbox', { name: `${t.pdfPageNumber} 3` })).toBeChecked();
    act(() => store.setState({ pdfToolMode: 'organize' }));
    const rotate = await screen.findAllByRole('button', { name: t.pdfOrganizeRotateRight });
    fireEvent.click(rotate[0]);
    expect(store.getState().pdfOrganizePages[0].rotation_delta).toBe(90);
    fireEvent.click(screen.getAllByRole('button', { name: t.pdfOrganizeMoveRight })[0]);
    expect(store.getState().pdfOrganizePages[1].page_number).toBe(1);
    const insertButtons = screen.getAllByRole('button', { name: t.pdfOrganizeInsertPdf });
    expect(insertButtons).toHaveLength(2);
    fireEvent.click(insertButtons[1]);
    expect(store.getState().pdfOrganizePages).toHaveLength(5);
    act(() => store.setState({ pdfToolMode: 'watermark', watermarkOptions: { ...store.getState().watermarkOptions, text: '' } }));
    expect(await screen.findByText(t.previewWatermarkPrompt)).toBeVisible();
  });

  it('compares the engine-rendered image watermark without overlaying a second watermark', () => {
    const options = getPresetOptions('none');
    store.setState({ activeImageTab: 'watermark', imageOptions: options });
    render(<SideBySidePreview />);
    expect(screen.queryByRole('slider')).toBeNull();
    act(() => store.setState({
      imageOptions: {
        ...options,
        watermark: { text: 'Test', mode: 'center', opacity: 50, font_size: 24, angle: 0, spacing: 100, color: '#ffffff' },
      },
    }));
    expect(screen.getByRole('slider', { name: t.previewCompareLabel })).toBeVisible();
    expect(screen.getByAltText(t.previewResultLabel)).toHaveAttribute('src', preview.data_url);
    expect(document.querySelector('canvas')).toBeNull();
  });
});
