// @vitest-environment jsdom
import { afterEach, beforeEach, describe, expect, it, vi } from 'vitest';
import { cleanup, fireEvent, render, screen } from '@testing-library/react';
import '@testing-library/jest-dom/vitest';
import { BatchProgress } from './BatchProgress';
import { translations } from '../i18n/translations';
import { useFileMintStore } from '../store/useFileMintStore';

const initialState = useFileMintStore.getState();

describe('BatchProgress', () => {
  beforeEach(() => {
    useFileMintStore.setState({
      t: translations.fr, language: 'fr', batchRunning: true,
      batchProgress: null, cancelBatch: vi.fn(),
    });
  });

  afterEach(() => {
    cleanup();
    useFileMintStore.setState(initialState);
  });

  it('announces initialization and lets the user stop the batch', () => {
    render(<BatchProgress />);
    expect(screen.getByText(translations.fr.initializing)).toBeVisible();
    expect(screen.getByRole('progressbar', { name: translations.fr.progressLabel })).toHaveAttribute('aria-valuenow', '0');
    fireEvent.click(screen.getByRole('button', { name: translations.fr.cancelBatch }));
    expect(useFileMintStore.getState().cancelBatch).toHaveBeenCalledOnce();
  });

  it.each([
    [2, 3, 67], [499, 500, 99], [4, 4, 100], [5, 4, 100],
  ])('reports %d out of %d without announcing completion too early', (index, total, percentage) => {
    useFileMintStore.setState({
      batchProgress: {
        current_index: index, total_items: total, current_file: 'Dolomites.webp',
        success: true, error_message: null, saved_bytes: 1_572_864,
      },
    });
    render(<BatchProgress />);
    expect(screen.getByRole('progressbar')).toHaveAttribute('aria-valuenow', String(percentage));
    expect(screen.getByText('Dolomites.webp')).toHaveAttribute('aria-live', 'polite');
    expect(screen.getByText(translations.fr.alreadySavedCount.replace('{amount}', '1,50 Mo'))).toBeVisible();
  });
});
