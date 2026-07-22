import React from 'react';
import { X } from 'lucide-react';

interface AGGridErrorBoundaryProps {
  children: React.ReactNode;
  fallbackTitle?: string;
  fallbackDescription?: string;
  resetKey?: string | number;
  onError?: (error: Error, errorInfo: React.ErrorInfo) => void;
}

interface AGGridErrorBoundaryState {
  hasError: boolean;
  error?: Error;
}

export class AGGridErrorBoundary extends React.Component<AGGridErrorBoundaryProps, AGGridErrorBoundaryState> {
  override state: AGGridErrorBoundaryState = { hasError: false };

  static getDerivedStateFromError(error: Error): AGGridErrorBoundaryState {
    return { hasError: true, error };
  }

  override componentDidCatch(error: Error, errorInfo: React.ErrorInfo) {
    this.props.onError?.(error, errorInfo);
  }

  override componentDidUpdate(prevProps: AGGridErrorBoundaryProps) {
    if (prevProps.resetKey !== this.props.resetKey && this.state.hasError) {
      this.setState({ hasError: false, error: undefined });
    }
  }

  override render() {
    if (!this.state.hasError) return this.props.children;

    return (
      <div className="flex h-full min-h-[320px] items-center justify-center rounded-xl border p-6 text-center" style={{ borderColor: 'var(--danger, #ef4444)', backgroundColor: 'rgba(239, 68, 68, 0.08)' }}>
        <div>
          <X className="mx-auto mb-3 h-9 w-9" style={{ color: 'var(--danger, #ef4444)' }} />
          <h3 className="mb-1 font-bold" style={{ color: 'var(--danger, #ef4444)' }}>
            {this.props.fallbackTitle || 'خطا در نمایش جدول'}
          </h3>
          <p className="max-w-xl text-sm" style={{ color: 'var(--danger, #ef4444)' }}>
            {this.props.fallbackDescription || 'در زمان نمایش جدول خطایی رخ داد. لطفاً دوباره تلاش کنید.'}
          </p>
        </div>
      </div>
    );
  }
}
