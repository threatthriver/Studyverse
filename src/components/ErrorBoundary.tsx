import { Orbit, RotateCw } from 'lucide-react';
import { Component, ErrorInfo, ReactNode } from 'react';

interface ErrorBoundaryProps {
  children: ReactNode;
}

interface ErrorBoundaryState {
  hasError: boolean;
  message: string;
}

export class ErrorBoundary extends Component<ErrorBoundaryProps, ErrorBoundaryState> {
  state: ErrorBoundaryState = { hasError: false, message: '' };

  static getDerivedStateFromError(error: Error): ErrorBoundaryState {
    return {
      hasError: true,
      message: error.message || 'An unexpected error occurred.',
    };
  }

  componentDidCatch(error: Error, info: ErrorInfo) {
    console.error('StudyVerse ErrorBoundary caught:', error, info);
  }

  render() {
    if (this.state.hasError) {
      return (
        <div className="min-h-screen w-full bg-[#0E0722] text-white flex items-center justify-center p-6">
          <div className="w-full max-w-md rounded-2xl bg-[#190F36] border border-[#2D1F5B] p-6 text-center space-y-4 shadow-2xl">
            <div className="w-12 h-12 mx-auto rounded-full bg-gradient-to-tr from-blue-500 via-violet-500 to-fuchsia-500 flex items-center justify-center">
              <Orbit className="w-6 h-6 text-white" />
            </div>
            <h1 className="text-lg font-bold text-white">Something went wrong</h1>
            <p className="text-xs text-[#9E95C2] break-words">{this.state.message}</p>
            <button
              type="button"
              onClick={() => window.location.reload()}
              className="inline-flex items-center gap-2 px-4 py-2.5 rounded-xl bg-violet-600 hover:bg-violet-500 text-xs font-bold text-white cursor-pointer">
              <RotateCw className="w-3.5 h-3.5" />
              Reload StudyVerse
            </button>
          </div>
        </div>
      );
    }
    return this.props.children;
  }
}
