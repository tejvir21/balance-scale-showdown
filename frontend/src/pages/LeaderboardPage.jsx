/**
 * LeaderboardPage
 * Shows top winners from saved game history (requires MongoDB).
 * Rendered as a modal/overlay from the Home screen.
 */

import { useState, useEffect } from 'react';
import { motion, AnimatePresence } from 'framer-motion';

const MEDAL = ['🥇', '🥈', '🥉'];

export default function LeaderboardPage({ onClose }) {
  const [tab, setTab] = useState('leaderboard'); // 'leaderboard' | 'history'
  const [leaderboard, setLeaderboard] = useState([]);
  const [history, setHistory] = useState([]);
  const [loading, setLoading] = useState(true);
  const [error, setError] = useState(null);

  useEffect(() => {
    const base = import.meta.env.VITE_BACKEND_URL || '';
    Promise.all([
      fetch(`${base}/api/games/leaderboard`).then(r => r.json()),
      fetch(`${base}/api/games/history`).then(r => r.json()),
    ])
      .then(([lbData, histData]) => {
        setLeaderboard(lbData.leaderboard || []);
        setHistory(histData.games || []);
        setLoading(false);
      })
      .catch(() => {
        setError('Could not load data — is the server running with MongoDB?');
        setLoading(false);
      });
  }, []);

  return (
    <AnimatePresence>
      <motion.div
        initial={{ opacity: 0 }}
        animate={{ opacity: 1 }}
        exit={{ opacity: 0 }}
        className="fixed inset-0 bg-ink/80 backdrop-blur-sm z-50 flex items-center justify-center p-4"
        onClick={onClose}
      >
        <motion.div
          initial={{ scale: 0.9, y: 20 }}
          animate={{ scale: 1, y: 0 }}
          exit={{ scale: 0.9, y: 20 }}
          onClick={e => e.stopPropagation()}
          className="bg-card border border-border rounded-2xl w-full max-w-md max-h-[85vh] flex flex-col overflow-hidden"
        >
          {/* Header */}
          <div className="flex items-center justify-between px-5 py-4 border-b border-border flex-shrink-0">
            <h2 className="font-display font-bold text-lg">🏆 Leaderboard</h2>
            <button onClick={onClose} className="text-muted hover:text-white transition-colors text-lg">
              ✕
            </button>
          </div>

          {/* Tabs */}
          <div className="flex border-b border-border flex-shrink-0">
            {['leaderboard', 'history'].map(t => (
              <button
                key={t}
                onClick={() => setTab(t)}
                className={`flex-1 py-3 text-sm font-display font-semibold capitalize transition-colors ${
                  tab === t
                    ? 'text-primary border-b-2 border-primary'
                    : 'text-muted hover:text-white'
                }`}
              >
                {t === 'leaderboard' ? '🏅 Top Winners' : '📜 Recent Games'}
              </button>
            ))}
          </div>

          {/* Content */}
          <div className="flex-1 overflow-y-auto p-4">
            {loading && (
              <div className="flex items-center justify-center py-12 gap-3 text-muted">
                <span className="w-5 h-5 border-2 border-muted/30 border-t-primary rounded-full animate-spin" />
                Loading…
              </div>
            )}

            {error && (
              <div className="text-center py-10">
                <div className="text-4xl mb-3">📭</div>
                <p className="text-muted text-sm">{error}</p>
              </div>
            )}

            {!loading && !error && tab === 'leaderboard' && (
              <div className="space-y-2">
                {leaderboard.length === 0 ? (
                  <div className="text-center py-10">
                    <div className="text-4xl mb-3">🎯</div>
                    <p className="text-muted text-sm">No games completed yet.<br />Play a game to appear here!</p>
                  </div>
                ) : leaderboard.map((entry, i) => (
                  <motion.div
                    key={entry._id}
                    initial={{ opacity: 0, x: -10 }}
                    animate={{ opacity: 1, x: 0 }}
                    transition={{ delay: i * 0.05 }}
                    className={`flex items-center gap-3 p-3 rounded-xl ${
                      i === 0 ? 'bg-gold/10 border border-gold/20' :
                      i === 1 ? 'bg-muted/5 border border-muted/10' :
                      i === 2 ? 'bg-warning/5 border border-warning/10' :
                      'bg-surface/60'
                    }`}
                  >
                    <span className="text-xl w-8 text-center">
                      {MEDAL[i] || `${i + 1}.`}
                    </span>
                    <span className="flex-1 font-display font-semibold truncate">
                      {entry.username}
                    </span>
                    <span className={`font-mono font-bold text-sm ${
                      i === 0 ? 'text-gold' : 'text-white'
                    }`}>
                      {entry.wins} win{entry.wins !== 1 ? 's' : ''}
                    </span>
                  </motion.div>
                ))}
              </div>
            )}

            {!loading && !error && tab === 'history' && (
              <div className="space-y-3">
                {history.length === 0 ? (
                  <div className="text-center py-10">
                    <div className="text-4xl mb-3">📭</div>
                    <p className="text-muted text-sm">No completed games yet.</p>
                  </div>
                ) : history.map((game, i) => (
                  <motion.div
                    key={game._id || i}
                    initial={{ opacity: 0, y: 8 }}
                    animate={{ opacity: 1, y: 0 }}
                    transition={{ delay: i * 0.04 }}
                    className="bg-surface/80 border border-border/60 rounded-xl p-3"
                  >
                    <div className="flex items-center justify-between mb-2">
                      <span className="font-mono text-xs text-muted">{game.roomCode}</span>
                      <span className="text-xs text-muted">
                        {new Date(game.createdAt).toLocaleDateString()}
                      </span>
                    </div>
                    <div className="flex items-center gap-2">
                      <span className="text-lg">🏆</span>
                      <span className="font-display font-semibold text-sm">
                        {game.winner?.username || 'Unknown'}
                      </span>
                      <span className="text-muted text-xs ml-auto">
                        {game.totalRounds} rounds · {game.players?.length || '?'} players
                      </span>
                    </div>
                  </motion.div>
                ))}
              </div>
            )}
          </div>
        </motion.div>
      </motion.div>
    </AnimatePresence>
  );
}
