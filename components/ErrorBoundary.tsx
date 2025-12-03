import React, { Component, ErrorInfo, ReactNode } from 'react';
import { logFatalError } from '../services/monitoring';

interface Props {
  children: ReactNode;
}

interface State {
  hasError: boolean;
  error?: Error;
}

// FIX: Change extends Component to extends React.Component to avoid potential import ambiguity.
class ErrorBoundary extends Component<Props, State> {
  public state: State = {
    hasError: false,
  };

  public static getDerivedStateFromError(error: Error): State {
    return { hasError: true, error };
  }

  public componentDidCatch(error: Error, errorInfo: ErrorInfo) {
    console.error("Uncaught error:", error, errorInfo);
    
    // Log to Firebase Analytics and error tracking
    logFatalError(error, {
      componentStack: errorInfo.componentStack?.substring(0, 500),
      errorBoundary: true,
    });
  }

  public render() {
    if (this.state.hasError) {
      return (
        <div className="flex flex-col items-center justify-center h-screen bg-background text-center p-4">
          <h1 className="text-3xl font-bold text-danger mb-4">Something went wrong.</h1>
          <p className="text-text-muted mb-6">We're sorry for the inconvenience. Please try refreshing the page.</p>
          <button
            onClick={() => window.location.reload()}
            className="px-6 py-3 bg-primary text-white rounded-lg hover:bg-primary-dark transition-colors"
          >
            Refresh Page
          </button>
          {this.state.error && (
            <details className="mt-6 text-left p-4 bg-surface-1 dark:bg-gray-800 rounded-lg w-full max-w-2xl border border-border-hairline dark:border-gray-700">
                <summary className="cursor-pointer font-semibold text-text-primary">Error Details (for debugging)</summary>
                <pre className="mt-2 text-sm whitespace-pre-wrap text-text-muted">
                    {this.state.error.toString()}
                    <br />
                    {this.state.error.stack}
                </pre>
            </details>
          )}
        </div>
      );
    }

    return this.props.children;
  }
}

export default ErrorBoundary;