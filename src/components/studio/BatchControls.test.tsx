// @vitest-environment jsdom
import { act, cleanup, fireEvent, render, screen } from '@testing-library/react';
import { afterEach, beforeEach, describe, expect, it, vi } from 'vitest';
import '@testing-library/jest-dom/vitest';
import { demoPdf, demoPhotos } from '../../demo/files';
import { translations } from '../../i18n/translations';
import { useFileMintStore as store } from '../../store/useFileMintStore';
import { FileList } from '../FileList';
import { ProgressDisplay } from '../results/ProgressDisplay';

const t = translations.fr;
const progress = {
  current_index: 0, total_items: 2, current_file: 'Alps.mp4', file_progress: 0.42,
  saved_bytes: 0, success: true, error_message: null,
};

beforeEach(() => {
  store.setState({ ...store.getInitialState(), t, language: 'fr', cancelBatch: vi.fn() });
});
afterEach(cleanup);

describe('Batch controls', () => {
  it('targets the selected type and keeps files locked until their batch finishes', () => {
    const photo = demoPhotos[0];
    const cancel = store.getState().cancelBatch;
    store.setState({
      files: [photo, demoPdf], batchRunning: true, runningBatchTypes: { pdf: true, image: true },
      fileProgressMap: { [photo.name]: { ...progress, current_file: photo.name } },
    });
    render(<FileList />);
    expect(screen.getByText('42%')).toBeVisible();
    expect(screen.getByRole('button', { name: t.clearAll })).toBeDisabled();
    fireEvent.click(screen.getByRole('button', { name: t.cancelBatch }));
    expect(cancel).toHaveBeenCalledWith('image');
    act(() => store.setState({ activePreviewIndex: 1 }));
    fireEvent.click(screen.getByRole('button', { name: t.cancelBatch }));
    expect(cancel).toHaveBeenLastCalledWith('pdf');
    act(() => store.setState({ runningBatchTypes: { pdf: true } }));
    expect(screen.queryByText('42%')).not.toBeInTheDocument();
    expect(screen.getByRole('button', { name: t.clearAll })).toBeEnabled();
  });

  it('counts partial video progress without counting a completed file twice in Express', () => {
    store.setState({ batchProgress: progress });
    render(<ProgressDisplay title={t.processingTitle} fileCount={2} />);
    expect(screen.getByText(progress.current_file)).toBeVisible();
    expect(screen.getByRole('progressbar')).toHaveAttribute('aria-valuenow', '21');
    act(() => store.setState({ batchProgress: { ...progress, current_index: 1, file_progress: 1 } }));
    expect(screen.getByRole('progressbar')).toHaveAttribute('aria-valuenow', '50');
  });
});
