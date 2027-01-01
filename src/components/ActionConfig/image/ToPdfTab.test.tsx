// @vitest-environment jsdom
import { describe, it, expect, vi, afterEach, beforeEach } from 'vitest';
import { render, screen, cleanup, fireEvent } from '@testing-library/react';
import '@testing-library/jest-dom/vitest';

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

import { ToPdfTab } from './ToPdfTab';
import { DestinationPicker } from '../../DestinationPicker';
import { useFileMintStore } from '../../../store/useFileMintStore';
import { translations } from '../../../i18n/translations';

describe('ToPdfTab UI flows', () => {
  beforeEach(() => {
    useFileMintStore.setState({
      ...useFileMintStore.getInitialState(),
      language: 'fr',
      t: translations.fr,
      activePreviewIndex: 0,
      imagesToPdfScope: 'all',
      imagesToPdfExcluded: [],
      imagesToPdfOrder: [],
      imagesToPdfOptions: {
        page_size: 'a4',
        orientation: 'auto',
        margin_pt: 20,
        jpeg_quality: 85,
        output_name: 'images_combinees',
      },
      files: [
        {
          path: '/tmp/a.png',
          name: 'a.png',
          fileType: 'image',
          format: 'PNG',
          sizeBytes: 120_000,
        },
        {
          path: '/tmp/b.jpg',
          name: 'b.jpg',
          fileType: 'image',
          format: 'JPEG',
          sizeBytes: 240_000,
        },
      ],
    });
  });

  afterEach(() => {
    cleanup();
  });

  it('reorders images, hides orientation for FitImage, and updates output name', () => {
    render(<ToPdfTab />);

    expect(screen.getByText('a.png')).toBeInTheDocument();
    expect(screen.getByText('b.jpg')).toBeInTheDocument();
    expect(screen.getByText(translations.fr.imagesToPdfOrientationLabel)).toBeInTheDocument();
    expect(screen.getByRole('button', { name: translations.fr.imagesToPdfSizeLetter })).toBeInTheDocument();

    // Output filename input must be the first setting before page order / layout
    const nameInput = screen.getByLabelText(translations.fr.imagesToPdfOutputNameLabel);
    const orderHeading = screen.getByText(translations.fr.imagesToPdfOrderLabel);
    expect(Boolean(nameInput.compareDocumentPosition(orderHeading) & Node.DOCUMENT_POSITION_FOLLOWING)).toBe(true);

    fireEvent.click(screen.getByRole('button', { name: 'a.png ↓' }));
    expect(useFileMintStore.getState().imagesToPdfOrder).toEqual(['/tmp/b.jpg', '/tmp/a.png']);

    fireEvent.click(screen.getByRole('button', { name: translations.fr.imagesToPdfSizeFit }));
    expect(useFileMintStore.getState().imagesToPdfOptions.page_size).toBe('fit_image');
    expect(screen.queryByText(translations.fr.imagesToPdfOrientationLabel)).not.toBeInTheDocument();

    fireEvent.change(nameInput, { target: { value: 'mon_dossier' } });
    expect(useFileMintStore.getState().imagesToPdfOptions.output_name).toBe('mon_dossier');
  });

  it('switches between current image only and all open images', async () => {
    render(<ToPdfTab />);

    expect(screen.getByText(translations.fr.imagesToPdfOrderLabel)).toBeInTheDocument();

    fireEvent.click(screen.getByRole('button', { name: translations.fr.imagesToPdfScopeCurrent }));
    expect(useFileMintStore.getState().imagesToPdfScope).toBe('current');
    expect(screen.queryByText(translations.fr.imagesToPdfOrderLabel)).not.toBeInTheDocument();

    const ok = await useFileMintStore.getState().executeImagesToPdf();
    expect(ok).toBe(true);
    expect(useFileMintStore.getState().batchSummary?.total_items).toBe(1);
    expect(useFileMintStore.getState().batchSummary?.items[0].output_path).toBe('/tmp/a.png');
  });

  it('allows selecting specific images via checkboxes in Multiples mode', async () => {
    render(<ToPdfTab />);

    const checkboxA = screen.getByRole('checkbox', { name: /a\.png/i });
    expect(checkboxA).toBeChecked();
    fireEvent.click(checkboxA);
    expect(checkboxA).not.toBeChecked();
    expect(useFileMintStore.getState().imagesToPdfExcluded).toEqual(['/tmp/a.png']);

    const ok = await useFileMintStore.getState().executeImagesToPdf();
    expect(ok).toBe(true);
    expect(useFileMintStore.getState().batchSummary?.total_items).toBe(1);
    expect(useFileMintStore.getState().batchSummary?.items[0].output_path).toBe('/tmp/b.jpg');
  });

  it('keeps the multiple selection and page order when switching back from the current image', () => {
    const t = translations.fr;
    const [first, second] = useFileMintStore.getState().files;
    useFileMintStore.setState({
      files: [first, { ...second, fileType: 'pdf', name: 'c.pdf', path: '/tmp/c.pdf' }, second],
      activePreviewIndex: 2,
    });
    render(<ToPdfTab />);
    fireEvent.click(screen.getByRole('button', { name: 'a.png ↓' }));
    fireEvent.click(screen.getByRole('checkbox', { name: second.name }));
    fireEvent.click(screen.getByRole('button', { name: t.imagesToPdfScopeCurrent }));
    expect(screen.getByText(second.name)).toBeVisible();
    expect(screen.queryByText(first.name)).not.toBeInTheDocument();
    fireEvent.click(screen.getByRole('button', { name: t.imagesToPdfScopeAll + ' (1)' }));
    const checkboxes = screen.getAllByRole('checkbox');
    expect(checkboxes).toHaveLength(2);
    expect(checkboxes[0]).toHaveAccessibleName(second.name);
    expect(checkboxes[0]).not.toBeChecked();
    expect(checkboxes[1]).toBeChecked();
    fireEvent.click(screen.getByRole('button', { name: t.pdfSelectAll }));
    expect(checkboxes[0]).toBeChecked();
  });

  it('can reselect the last remaining file after unchecked images are closed', () => {
    const [file] = useFileMintStore.getState().files;
    useFileMintStore.setState({ files: [file], imagesToPdfExcluded: [file.path] });
    render(<ToPdfTab />);
    fireEvent.click(screen.getByRole('checkbox', { name: file.name }));
    expect(useFileMintStore.getState().imagesToPdfExcluded).toEqual([]);
  });

  it('blocks the export shortcut while an image batch is running', () => {
    const executeImagesToPdf = vi.fn();
    useFileMintStore.setState({
      activeImageTab: 'to_pdf', runningBatchTypes: { image: true }, batchRunning: true, executeImagesToPdf,
    });
    render(<DestinationPicker />);
    const submit = screen.getByRole('button', { name: translations.fr.exportInProgress });
    expect(submit).toBeDisabled();
    expect(submit).toHaveAttribute('aria-busy', 'true');
    expect(submit).toHaveAttribute('title', translations.fr.batchAlreadyRunning);
    fireEvent.keyDown(window, { key: 'Enter', ctrlKey: true });
    expect(executeImagesToPdf).not.toHaveBeenCalled();
  });

  it('disables the Create PDF button in DestinationPicker when Tout décocher is clicked', () => {
    useFileMintStore.setState({ activeImageTab: 'to_pdf' });
    render(
      <>
        <ToPdfTab />
        <DestinationPicker />
      </>
    );

    const launchBtn = screen.getByRole('button', { name: /Créer le PDF \(2\)/i });
    expect(launchBtn).toBeEnabled();

    fireEvent.click(screen.getByRole('button', { name: translations.fr.pdfDeselectAll }));
    expect(screen.getByRole('button', { name: /Créer le PDF \(0\)/i })).toBeDisabled();
  });
});
