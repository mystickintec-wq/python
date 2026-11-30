import React from 'react';
import { BRAND_LOGO_URL } from '../data/curriculum';
import { reportClientError } from '../lib/serverGraderClient';

interface State {
  hasError: boolean;
  message: string;
}

export class ErrorBoundary extends React.Component<{ children: React.ReactNode }, State> {
  constructor(props: { children: React.ReactNode }) {
    super(props);
    this.state = { hasError: false, message: '' };
  }

  static getDerivedStateFromError(error: Error): State {
    return {
      hasError: true,
      message: error?.message || 'An unexpected error occurred.',
    };
  }

  componentDidCatch(error: Error) {
    console.error('ErrorBoundary caught error:', error);
    reportClientError({
      view: typeof window !== 'undefined' ? window.location.pathname : 'unknown',
      code: 'ErrorBoundary',
      message: error?.message || 'React render boundary error',
    });
  }

  render() {
    if (this.state.hasError) {
      return (
        <div className="min-h-screen flex items-center justify-center bg-[#F8FAFC] dark:bg-[#060E1F] p-6">
          <div className="max-w-md w-full rounded-xl border border-slate-200 dark:border-slate-800 bg-white dark:bg-[#0D1C38] p-8 text-center">
            <img
              src={BRAND_LOGO_URL}
              alt="30 Days of Python Code Quest"
              className="w-16 h-16 mx-auto mb-4 rounded-full object-cover"
              referrerPolicy="no-referrer"
            />
            <h1 className="font-display text-xl font-bold text-[#0A1931] dark:text-slate-100 mb-2">
              Something went wrong
            </h1>
            <p className="text-sm text-slate-600 dark:text-slate-400 mb-6 break-words">
              {this.state.message.startsWith('{')
                ? 'A database permission or connectivity error occurred. Try reloading or signing in again.'
                : this.state.message}
            </p>
            <button
              type="button"
              onClick={() => window.location.reload()}
              className="px-5 py-2.5 rounded-lg bg-[#D4A84B] text-[#060E1F] font-semibold text-sm hover:bg-[#E4BA5E] transition-colors"
            >
              Reload Application
            </button>
          </div>
        </div>
      );
    }
    return this.props.children;
  }
}
