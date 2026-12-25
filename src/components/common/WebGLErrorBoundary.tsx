import React from 'react';

interface ErrorBoundaryState {
  hasError: boolean;
}

export class WebGLErrorBoundary extends React.Component<
  { children: React.ReactNode; fallback?: React.ReactNode },
  ErrorBoundaryState
> {
  state: ErrorBoundaryState = { hasError: false };

  static getDerivedStateFromError(): ErrorBoundaryState {
    return { hasError: true };
  }

  componentDidCatch(error: unknown) {
    console.error('3D Stage boundary caught error:', error);
  }

  render() {
    if (this.state.hasError) {
      return (
        this.props.fallback || (
          <div className="flex h-full w-full flex-col items-center justify-center bg-[#050505] p-8 text-center">
            <img
              src="/renders/original.png"
              alt="Red Bull Original"
              className="h-72 w-auto object-contain opacity-90"
            />
            <p className="mt-4 font-mono text-xs uppercase tracking-[0.2em] text-[#C8C8C8]">
              Interactive 3D fallback active
            </p>
          </div>
        )
      );
    }
    return this.props.children;
  }
}
