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

import { PdfConfigPanel } from './PdfConfigPanel';
import { useFileMintStore } from '../../store/useFileMintStore';
import { translations } from '../../i18n/translations';

describe('PdfConfigPanel UI flows', () => {
  beforeEach(() => {
    useFileMintStore.setState({
      language: 'fr',
      t: translations.fr,
      pdfToolMode: 'compress',
      files: [
        {
          path: '/tmp/report.pdf',
          name: 'report.pdf',
          fileType: 'pdf',
          format: 'PDF',
          sizeBytes: 1_500_000,
        },
      ],
    });
  });

  afterEach(() => {
    cleanup();
  });

  it('changes print density without resetting advanced optimizations', () => {
    render(<PdfConfigPanel />);
    const t = translations.fr;
    fireEvent.click(screen.getByText(t.advancedOptions));
    const optimize = screen.getByRole('checkbox', { name: t.optimizeStructure });
    const wasEnabled = useFileMintStore.getState().pdfOptions.optimize_structure;
    fireEvent.click(optimize);
    fireEvent.click(screen.getByRole('button', { name: new RegExp(t.profileCompact) }));
    expect(useFileMintStore.getState().pdfOptions).toMatchObject({
      profile: 'Compact', optimize_structure: !wasEnabled,
    });
    expect(screen.getByText(t.profileCompactDesc)).toBeVisible();
  });

  it('switches between PDF tool tabs and updates aria-selected state', () => {
    render(<PdfConfigPanel />);

    const compressTab = screen.getByRole('tab', { name: new RegExp(translations.fr.tabPdfCompress) });
    const mergeTab = screen.getByRole('tab', { name: new RegExp(translations.fr.tabPdfMerge) });
    const splitTab = screen.getByRole('tab', { name: new RegExp(translations.fr.tabPdfSplit) });
    const toImageTab = screen.getByRole('tab', { name: new RegExp(translations.fr.tabPdfToImage) });

    expect(compressTab).toHaveAttribute('aria-selected', 'true');
    expect(toImageTab).toHaveAttribute('aria-selected', 'false');

    fireEvent.click(toImageTab);
    expect(useFileMintStore.getState().pdfToolMode).toBe('to_image');
    expect(toImageTab).toHaveAttribute('aria-selected', 'true');
    expect(compressTab).toHaveAttribute('aria-selected', 'false');

    fireEvent.click(splitTab);
    expect(useFileMintStore.getState().pdfToolMode).toBe('split');
    expect(splitTab).toHaveAttribute('aria-selected', 'true');

    const organizeTab = screen.getByRole('tab', { name: new RegExp(translations.fr.tabPdfOrganize) });
    fireEvent.click(organizeTab);
    expect(useFileMintStore.getState().pdfToolMode).toBe('organize');
    expect(organizeTab).toHaveAttribute('aria-selected', 'true');

    fireEvent.click(mergeTab);
    expect(useFileMintStore.getState().pdfToolMode).toBe('merge');
    expect(mergeTab).toHaveAttribute('aria-selected', 'true');
  });

  it('supports WAI-ARIA arrow, Home, and End keyboard navigation with linked tabpanel', () => {
    render(<PdfConfigPanel />);

    const compressTab = screen.getByRole('tab', { name: new RegExp(translations.fr.tabPdfCompress) });
    const mergeTab = screen.getByRole('tab', { name: new RegExp(translations.fr.tabPdfMerge) });
    const metadataTab = screen.getByRole('tab', { name: new RegExp(translations.fr.tabPdfMetadata) });

    compressTab.focus();
    fireEvent.keyDown(compressTab, { key: 'ArrowRight' });
    expect(useFileMintStore.getState().pdfToolMode).toBe('merge');
    expect(mergeTab).toHaveFocus();
    expect(screen.getByRole('tabpanel')).toHaveAttribute('aria-labelledby', 'pdf-tab-merge');

    fireEvent.keyDown(mergeTab, { key: 'End' });
    expect(useFileMintStore.getState().pdfToolMode).toBe('metadata');
    expect(metadataTab).toHaveFocus();
    expect(screen.getByText(translations.fr.pdfMetadataTitle)).toBeInTheDocument();

    fireEvent.keyDown(metadataTab, { key: 'Home' });
    expect(useFileMintStore.getState().pdfToolMode).toBe('compress');
    expect(compressTab).toHaveFocus();

    fireEvent.keyDown(compressTab, { key: 'ArrowLeft' });
    expect(useFileMintStore.getState().pdfToolMode).toBe('metadata');
    expect(metadataTab).toHaveFocus();
  });

  it('toggles Protect/Unlock in SecurityTab and validates password confirmation', () => {
    useFileMintStore.setState({ pdfToolMode: 'security' });
    render(<PdfConfigPanel />);

    const pwd = screen.getByLabelText(translations.fr.pdfSecurityPasswordLabel);
    const confirm = screen.getByLabelText(translations.fr.pdfSecurityConfirmLabel);
    fireEvent.change(pwd, { target: { value: 'Secret123' } });
    fireEvent.change(confirm, { target: { value: 'Different' } });
    expect(screen.getByText(translations.fr.pdfSecurityMismatchError)).toBeInTheDocument();

    fireEvent.click(screen.getByRole('button', { name: translations.fr.pdfSecurityUnlockAction }));
    expect(useFileMintStore.getState().pdfSecurityOptions.action).toBe('unlock');
    expect(screen.queryByLabelText(translations.fr.pdfSecurityConfirmLabel)).not.toBeInTheDocument();
  });

  it('resets only the active PDF tool and preserves the compression profile', () => {
    const { setPdfOptions, setPdfToImageOptions } = useFileMintStore.getState();
    setPdfOptions({ profile: 'Compact' });
    setPdfToImageOptions({ format: 'webp', dpi: 300, transparent_bg: true });
    render(<PdfConfigPanel />);
    const t = translations.fr;
    const first = screen.getByRole('tab', { name: t.tabPdfCompress });
    fireEvent.keyDown(first, { key: 'ArrowDown' });
    expect(screen.getByRole('tab', { name: t.tabPdfSplit })).toHaveFocus();
    fireEvent.click(screen.getByRole('tab', { name: t.tabPdfToImage }));
    fireEvent.click(screen.getByRole('button', { name: t.reset }));
    const state = useFileMintStore.getState();
    expect(state.pdfToImageOptions).toEqual(useFileMintStore.getInitialState().pdfToImageOptions);
    expect(state.pdfOptions.profile).toBe('Compact');
  });

  it('can reorder newly loaded PDFs before a merge order has been created', () => {
    const first = useFileMintStore.getState().files[0];
    useFileMintStore.setState({
      files: [first, { ...first, path: '/tmp/other.pdf', name: 'other.pdf' }],
      pdfToolMode: 'merge',
      pdfMergeOrder: [],
    });
    render(<PdfConfigPanel />);
    fireEvent.click(screen.getByRole('button', { name: 'report.pdf ↓' }));
    expect(useFileMintStore.getState().pdfMergeOrder).toEqual(['/tmp/other.pdf', '/tmp/report.pdf']);
  });

  it('creates, updates, renames, applies, and deletes a custom PDF compression profile', () => {
    const t = translations.fr;
    useFileMintStore.setState({
      pdfToolMode: 'compress',
      customPdfProfiles: useFileMintStore.getInitialState().customPdfProfiles,
      activeCustomPdfProfileId: 'pdf_preset_balanced',
      pdfOptions: { profile: 'Compact', optimize_structure: true, recompress_images: false, target_size_kb: null },
      trayPdfProfile: 'pdf_preset_balanced',
    });
    render(<PdfConfigPanel />);

    // Open profile disclosure and create custom profile
    fireEvent.click(screen.getByRole('button', { name: t.profileBalanced }));
    fireEvent.click(screen.getByRole('button', { name: t.createProfile }));
    fireEvent.change(screen.getByPlaceholderText(t.profileNamePlaceholder), { target: { value: 'Client Mail' } });
    fireEvent.click(screen.getByRole('button', { name: t.save }));

    const created = useFileMintStore.getState().customPdfProfiles.find((p) => p.name === 'Client Mail');
    expect(created).toBeDefined();
    expect(created?.options).toMatchObject({ profile: 'Compact', recompress_images: false });
    expect(useFileMintStore.getState().activeCustomPdfProfileId).toBe(created?.id);

    // Select it for tray, then delete it and confirm fallback
    useFileMintStore.getState().setTrayPdfProfile(created!.id);
    fireEvent.click(screen.getByRole('button', { name: 'Client Mail' }));
    fireEvent.click(screen.getByRole('button', { name: `${t.renameProfile} · Client Mail` }));
    const renameInput = screen.getByPlaceholderText(t.profileNamePlaceholder);
    fireEvent.change(renameInput, { target: { value: 'Mail HD' } });
    fireEvent.click(screen.getByRole('button', { name: t.save }));
    expect(useFileMintStore.getState().customPdfProfiles.some((p) => p.name === 'Mail HD')).toBe(true);

    // Modify options and update profile
    useFileMintStore.getState().setPdfOptions({ profile: 'Readable', recompress_images: true });
    expect(useFileMintStore.getState().activeCustomPdfProfileId).toBeNull();
    fireEvent.click(screen.getByRole('button', { name: `${t.updateProfileWithCurrent} · Mail HD` }));
    expect(useFileMintStore.getState().customPdfProfiles.find((p) => p.name === 'Mail HD')?.options.profile).toBe('Readable');

    // Delete and verify tray fallback
    fireEvent.click(screen.getByRole('button', { name: `${t.deleteProfile} · Mail HD` }));
    expect(useFileMintStore.getState().customPdfProfiles.some((p) => p.name === 'Mail HD')).toBe(false);
    expect(useFileMintStore.getState().trayPdfProfile).toBe('pdf_preset_balanced');
  });
});
