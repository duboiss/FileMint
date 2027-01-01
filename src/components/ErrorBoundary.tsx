import React from 'react';
import { ChevronDown, AlertTriangle, Copy, Check, RotateCcw } from './icons';
import { getSystemLanguage, Language, translations } from '../i18n/translations';
import packageJson from '../../package.json';

interface ErrorBoundaryProps {
  children: React.ReactNode;
}

interface ErrorBoundaryState {
  hasError: boolean;
  error: Error | null;
  componentStack: string | null;
  copied: boolean;
}

function resolveLanguage(): Language {
  try {
    const saved = localStorage.getItem('filemint_language');
    if (saved === 'fr' || saved === 'en' || saved === 'es' || saved === 'de') {
      return saved;
    }
  } catch {
    // Ignore storage access errors
  }
  return getSystemLanguage();
}

export class ErrorBoundary extends React.Component<ErrorBoundaryProps, ErrorBoundaryState> {
  constructor(props: ErrorBoundaryProps) {
    super(props);
    this.state = {
      hasError: false,
      error: null,
      componentStack: null,
      copied: false,
    };
  }

  static getDerivedStateFromError(error: Error): Partial<ErrorBoundaryState> {
    return {
      hasError: true,
      error,
    };
  }

  componentDidCatch(error: Error, info: React.ErrorInfo): void {
    console.error('FileMint ErrorBoundary caught an error:', error, info);
    this.setState({
      componentStack: info.componentStack || null,
    });
  }

  private getReportText(): string {
    const { error, componentStack } = this.state;
    const lines = [
      `FileMint v${packageJson.version}`,
      `Error: ${error?.name || 'Error'}: ${error?.message || 'Unknown error'}`,
    ];
    if (error?.stack) {
      lines.push('', 'Stack:', error.stack);
    }
    if (componentStack) {
      lines.push('', 'Component stack:', componentStack.trim());
    }
    return lines.join('\n');
  }

  private handleCopy = async (): Promise<void> => {
    try {
      await navigator.clipboard.writeText(this.getReportText());
      this.setState({ copied: true });
      setTimeout(() => {
        this.setState({ copied: false });
      }, 2500);
    } catch {
      // Ignore clipboard failures in restricted environments
    }
  };

  private handleReload = (): void => {
    window.location.reload();
  };

  render(): React.ReactNode {
    if (!this.state.hasError) {
      return this.props.children;
    }

    const lang = resolveLanguage();
    const t = translations[lang];
    const reportText = this.getReportText();

    return (
      <div className="min-h-screen w-screen bg-slate-50 dark:bg-slate-950 text-slate-900 dark:text-slate-100 flex items-center justify-center p-6 select-text">
        <div className="w-full max-w-lg rounded-3xl bg-white dark:bg-slate-900 border border-slate-200 dark:border-slate-800 shadow-2xl p-7 flex flex-col items-center text-center">
          <div className="h-14 w-14 rounded-2xl bg-red-500/10 text-red-500 flex items-center justify-center mb-4">
            <AlertTriangle className="w-7 h-7" />
          </div>

          <h1 className="text-lg font-extrabold tracking-tight text-slate-900 dark:text-white mb-2">
            {t.errorBoundaryTitle}
          </h1>

          <p className="text-xs text-slate-500 dark:text-slate-400 leading-relaxed mb-5 max-w-md">
            {t.errorBoundaryDesc}
          </p>

          <div className="flex flex-wrap items-center justify-center gap-2.5 mb-5">
            <button
              type="button"
              onClick={this.handleReload}
              className="px-5 py-2.5 rounded-xl bg-mint-500 hover:bg-mint-600 text-slate-950 font-bold text-xs shadow-lg shadow-mint-500/20 transition-all flex items-center gap-2 cursor-pointer"
            >
              <RotateCcw className="w-4 h-4" />
              <span>{t.errorBoundaryReload}</span>
            </button>

            <button
              type="button"
              onClick={this.handleCopy}
              className="px-4 py-2.5 rounded-xl border border-slate-200 dark:border-slate-700 bg-slate-50 dark:bg-slate-800 hover:bg-slate-100 dark:hover:bg-slate-700 text-slate-700 dark:text-slate-200 font-semibold text-xs transition-colors flex items-center gap-2 cursor-pointer"
            >
              {this.state.copied ? (
                <>
                  <Check className="w-4 h-4 text-mint-500" />
                  <span className="text-mint-600 dark:text-mint-400">{t.errorBoundaryCopied}</span>
                </>
              ) : (
                <>
                  <Copy className="w-4 h-4" />
                  <span>{t.errorBoundaryCopy}</span>
                </>
              )}
            </button>
          </div>

          <details className="group w-full text-left rounded-2xl border border-slate-200 dark:border-slate-800 bg-slate-50 dark:bg-slate-950/60 overflow-hidden">
            <summary className="flex items-center justify-between px-4 py-2.5 text-[11px] font-semibold text-slate-500 dark:text-slate-400 cursor-pointer hover:text-slate-700 dark:hover:text-slate-200 select-none">
              {t.errorBoundaryDetails}
              <ChevronDown size={14} className="transition-transform group-open:rotate-180" />
            </summary>
            <pre className="px-4 pb-3 pt-1 text-[10px] font-mono text-slate-600 dark:text-slate-400 overflow-x-auto max-h-48 whitespace-pre-wrap break-words">
              {reportText}
            </pre>
          </details>
        </div>
      </div>
    );
  }
}
