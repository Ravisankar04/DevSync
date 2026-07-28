import { Component, type ErrorInfo, type ReactNode } from 'react';
import { Button } from '@/components/ui/Button';

type Props = { children: ReactNode; fallbackTitle?: string };
type State = { hasError: boolean; message?: string };

export class ErrorBoundary extends Component<Props, State> {
  state: State = { hasError: false };

  static getDerivedStateFromError(error: Error): State {
    return { hasError: true, message: error.message };
  }

  componentDidCatch(error: Error, info: ErrorInfo) {
    console.error('UI error boundary', error, info);
  }

  render() {
    if (this.state.hasError) {
      return (
        <div
          role="alert"
          className="flex min-h-[40vh] flex-col items-center justify-center gap-4 border border-border bg-surface p-8 text-center"
        >
          <p className="font-mono text-xs uppercase tracking-[0.2em] text-accent">Error</p>
          <h2 className="font-display text-2xl">{this.props.fallbackTitle ?? 'Something went wrong'}</h2>
          <p className="max-w-md text-text-muted">{this.state.message}</p>
          <Button onClick={() => this.setState({ hasError: false, message: undefined })}>
            Try again
          </Button>
        </div>
      );
    }
    return this.props.children;
  }
}
