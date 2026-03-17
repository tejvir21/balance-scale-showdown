/**
 * ErrorBoundary
 * Catches unexpected React render errors and shows a friendly recovery UI
 * instead of a blank white screen.
 */

import { Component } from 'react';

export default class ErrorBoundary extends Component {
  constructor(props) {
    super(props);
    this.state = { hasError: false, error: null };
  }

  static getDerivedStateFromError(error) {
    return { hasError: true, error };
  }

  componentDidCatch(error, info) {
    console.error('ErrorBoundary caught:', error, info);
  }

  handleReset = () => {
    // Clear potentially corrupt localStorage state
    localStorage.removeItem('bss_playerId');
    localStorage.removeItem('bss_roomCode');
    this.setState({ hasError: false, error: null });
    window.location.reload();
  };

  render() {
    if (this.state.hasError) {
      return (
        <div className="min-h-screen flex flex-col items-center justify-center px-4 text-center">
          <div className="text-6xl mb-6">⚖️💥</div>
          <h1 className="font-display font-bold text-2xl text-white mb-2">
            Something went wrong
          </h1>
          <p className="text-muted font-body mb-2 max-w-sm">
            An unexpected error crashed the game. Your room may still be active —
            refreshing will attempt to rejoin automatically.
          </p>
          {process.env.NODE_ENV !== 'production' && this.state.error && (
            <pre className="text-left text-xs text-danger/80 bg-surface border border-border rounded-xl p-4 max-w-lg overflow-auto mb-6 font-mono">
              {this.state.error.toString()}
            </pre>
          )}
          <button
            onClick={this.handleReset}
            className="btn-primary mt-4"
          >
            Reload Game
          </button>
        </div>
      );
    }

    return this.props.children;
  }
}
