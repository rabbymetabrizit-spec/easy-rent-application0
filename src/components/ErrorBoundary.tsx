import React from 'react';

interface ErrorBoundaryState {
  hasError: boolean;
  message: string;
}

export class ErrorBoundary extends React.Component<
  {children: React.ReactNode},
  ErrorBoundaryState
> {
  constructor(props: {children: React.ReactNode}) {
    super(props);
    this.state = {hasError: false, message: ''};
  }

  static getDerivedStateFromError(error: Error): ErrorBoundaryState {
    let displayMessage = error.message || 'An unexpected error occurred.';
    try {
      const parsed = JSON.parse(displayMessage) as {error?: string; operationType?: string};
      if (parsed?.error) {
        displayMessage = parsed.error;
      }
    } catch {
      // plain text error
    }
    return {hasError: true, message: displayMessage};
  }

  override render() {
    if (this.state.hasError) {
      return (
        <div className="min-h-screen bg-[#F4EFE6] text-[#1C1917] flex items-center justify-center p-6">
          <div className="max-w-md w-full bg-[#FFFDF8] border border-[#E5DDD0] rounded-2xl p-8 text-center space-y-4 tactile-cream-card">
            <h1 className="text-xl font-bold">Something went wrong</h1>
            <p className="text-sm text-[#57534E] break-words">{this.state.message}</p>
            <button
              type="button"
              onClick={() => window.location.reload()}
              className="px-5 py-2.5 text-sm font-semibold rounded-xl bg-[#1C1917] text-[#FAF7F2] hover:opacity-90 cursor-pointer"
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
