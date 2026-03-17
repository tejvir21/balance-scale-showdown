/**
 * App.jsx
 * Root component — registers socket events once, routes screens via game state.
 */

import { Toaster } from 'react-hot-toast';
import { useGame } from './context/GameContext';
import { useSocketEvents } from './hooks/useSocketEvents';
import HomePage from './pages/HomePage';
import LobbyPage from './pages/LobbyPage';
import GamePage from './pages/GamePage';
import ResultsPage from './pages/ResultsPage';
import GameOverPage from './pages/GameOverPage';
import ConnectionBanner from './components/ui/ConnectionBanner';

/**
 * ScreenRouter
 * Reads game state and renders the appropriate page.
 * useSocketEvents is called exactly once here, at the top of the tree
 * (inside GameProvider + SocketProvider, but above any page).
 */
function ScreenRouter() {
  const { state } = useGame();

  // Register all socket event listeners once for the lifetime of the app
  useSocketEvents();

  switch (state.screen) {
    case 'lobby':    return <LobbyPage />;
    case 'game':     return <GamePage />;
    case 'results':  return <ResultsPage />;
    case 'gameover': return <GameOverPage />;
    default:         return <HomePage />;
  }
}

export default function App() {
  return (
    <>
      {/* Subtle noise texture overlay */}
      <div className="noise" aria-hidden="true" />

      {/* Network disconnect/reconnect indicator */}
      <ConnectionBanner />

      <ScreenRouter />

      <Toaster
        position="top-center"
        toastOptions={{
          style: {
            background: '#1a1a26',
            color: '#ffffff',
            border: '1px solid #2a2a3a',
            fontFamily: 'DM Sans, sans-serif',
            fontSize: '14px',
            borderRadius: '12px',
          },
          success: {
            iconTheme: { primary: '#40d0a0', secondary: '#1a1a26' },
          },
          error: {
            iconTheme: { primary: '#f04060', secondary: '#1a1a26' },
          },
          duration: 3000,
        }}
      />
    </>
  );
}
