// @vitest-environment jsdom
import { describe, it, expect, vi, afterEach, beforeEach } from 'vitest';
import { render, screen, cleanup, fireEvent, waitFor } from '@testing-library/react';
import '@testing-library/jest-dom/vitest';
import { ErrorBoundary } from './ErrorBoundary';
import { translations } from '../i18n/translations';

const ThrowingChild = ({ message }: { message: string }) => {
  throw new Error(message);
};

describe('ErrorBoundary', () => {
  beforeEach(() => {
    localStorage.clear();
    localStorage.setItem('filemint_language', 'fr');
    vi.spyOn(console, 'error').mockImplementation(() => {});
  });

  afterEach(() => {
    cleanup();
    vi.restoreAllMocks();
  });

  it('renders children normally when no error is thrown', () => {
    render(
      <ErrorBoundary>
        <div>Contenu normal</div>
      </ErrorBoundary>
    );
    expect(screen.getByText('Contenu normal')).toBeInTheDocument();
  });

  it('displays localized fallback UI, error details, and supports copy', async () => {
    const writeText = vi.fn().mockResolvedValue(undefined);
    Object.defineProperty(navigator, 'clipboard', {
      configurable: true,
      value: { writeText },
    });

    render(
      <ErrorBoundary>
        <ThrowingChild message="Boom preview crash" />
      </ErrorBoundary>
    );

    expect(screen.getByText(translations.fr.errorBoundaryTitle)).toBeInTheDocument();
    expect(screen.getByText(translations.fr.errorBoundaryDesc)).toBeInTheDocument();
    expect(screen.getByText(/Boom preview crash/)).toBeInTheDocument();

    fireEvent.click(screen.getByRole('button', { name: translations.fr.errorBoundaryCopy }));

    await waitFor(() => {
      expect(writeText).toHaveBeenCalledTimes(1);
      expect(writeText.mock.calls[0][0]).toContain('Boom preview crash');
      expect(screen.getByText(translations.fr.errorBoundaryCopied)).toBeInTheDocument();
    });
  });

  it('renders English fallback when stored language is "en"', () => {
    localStorage.setItem('filemint_language', 'en');
    render(
      <ErrorBoundary>
        <ThrowingChild message="Oops" />
      </ErrorBoundary>
    );
    expect(screen.getByText(translations.en.errorBoundaryTitle)).toBeInTheDocument();
  });
});
