/**
 * GameOverPage
 * Final screen showing winner and game summary
 */

import { useState } from 'react';
import { motion } from 'framer-motion';
import { useGame } from '../context/GameContext';

export default function GameOverPage() {
  const { state, actions } = useGame();
  const { room, playerId } = state;
  const [showHistory, setShowHistory] = useState(false);

  const winner = room?.winner;
  const isWinner = winner?.playerId === playerId;
  const finalPlayers = room?.players
    ? [...room.players].sort((a, b) => b.points - a.points)
    : [];

  const handlePlayAgain = () => {
    // Go back to lobby with same room (host can restart)
    actions.reset();
  };

  const handleLeave = () => {
    actions.reset();
    localStorage.removeItem('bss_playerId');
    localStorage.removeItem('bss_roomCode');
  };

  // Confetti particles for winner
  const particles = Array.from({ length: 20 }, (_, i) => ({
    id: i,
    x: Math.random() * 100,
    delay: Math.random() * 2,
    color: ['#7c6af7', '#f0c040', '#40d0a0', '#f04060'][Math.floor(Math.random() * 4)],
  }));

  return (
    <div className="min-h-screen flex flex-col items-center justify-center px-4 py-8 overflow-hidden relative">
      {/* Confetti for winner */}
      {isWinner && particles.map(p => (
        <motion.div
          key={p.id}
          initial={{ y: -20, x: `${p.x}vw`, opacity: 1, scale: 1 }}
          animate={{ y: '110vh', opacity: 0, rotate: 720, scale: 0.5 }}
          transition={{ duration: 3 + p.delay, delay: p.delay, ease: 'easeIn' }}
          className="fixed top-0 w-3 h-3 rounded-sm pointer-events-none"
          style={{ background: p.color }}
        />
      ))}

      <div className="w-full max-w-lg relative z-10">
        {/* Winner announcement */}
        <motion.div
          initial={{ opacity: 0, scale: 0.5 }}
          animate={{ opacity: 1, scale: 1 }}
          transition={{ type: 'spring', damping: 15, stiffness: 200 }}
          className="text-center mb-8"
        >
          <motion.div
            animate={{ rotate: [0, -10, 10, -10, 0] }}
            transition={{ duration: 1, delay: 0.5 }}
            className="text-7xl mb-4"
          >
            {isWinner ? '🏆' : winner ? '👑' : '🤝'}
          </motion.div>

          <h1 className="font-display font-extrabold text-4xl mb-2">
            {isWinner ? (
              <span className="text-gold glow-text">You Won!</span>
            ) : winner ? (
              <>
                <span className="text-primary">{winner.username}</span>
                <span className="text-white"> Wins!</span>
              </>
            ) : (
              <span className="text-muted">Game Over</span>
            )}
          </h1>

          {isWinner && (
            <motion.p
              initial={{ opacity: 0 }}
              animate={{ opacity: 1 }}
              transition={{ delay: 0.8 }}
              className="text-muted font-body"
            >
              Excellent strategy! You outlasted everyone.
            </motion.p>
          )}

          {!isWinner && winner && (
            <p className="text-muted font-body">
              Better luck next time — study the patterns!
            </p>
          )}
        </motion.div>

        {/* Stats */}
        <motion.div
          initial={{ opacity: 0, y: 20 }}
          animate={{ opacity: 1, y: 0 }}
          transition={{ delay: 0.3 }}
          className="grid grid-cols-3 gap-3 mb-5"
        >
          {[
            { label: 'Rounds Played', value: room?.roundHistory?.length || 0, icon: '🎯' },
            { label: 'Players Started', value: room?.players?.length || 0, icon: '👥' },
            {
              label: 'Your Final Rank',
              value: `#${finalPlayers.findIndex(p => p.playerId === playerId) + 1}`,
              icon: '📊',
            },
          ].map(({ label, value, icon }, i) => (
            <motion.div
              key={label}
              initial={{ opacity: 0, y: 20 }}
              animate={{ opacity: 1, y: 0 }}
              transition={{ delay: 0.3 + i * 0.1 }}
              className="card text-center py-4"
            >
              <div className="text-2xl mb-1">{icon}</div>
              <div className="font-display font-bold text-xl">{value}</div>
              <div className="text-xs text-muted mt-0.5">{label}</div>
            </motion.div>
          ))}
        </motion.div>

        {/* Final leaderboard */}
        <motion.div
          initial={{ opacity: 0, y: 20 }}
          animate={{ opacity: 1, y: 0 }}
          transition={{ delay: 0.5 }}
          className="card mb-5"
        >
          <h3 className="font-display font-semibold text-sm text-muted uppercase tracking-widest mb-4">Final Standings</h3>
          <div className="space-y-2">
            {finalPlayers.map((p, i) => {
              const rankEmoji = i === 0 ? '🥇' : i === 1 ? '🥈' : i === 2 ? '🥉' : `${i + 1}.`;
              const isMe = p.playerId === playerId;
              const isThisWinner = p.playerId === winner?.playerId;

              return (
                <motion.div
                  key={p.playerId}
                  initial={{ opacity: 0, x: -20 }}
                  animate={{ opacity: 1, x: 0 }}
                  transition={{ delay: 0.5 + i * 0.08 }}
                  className={`flex items-center gap-3 p-3 rounded-xl ${
                    isThisWinner ? 'bg-gold/10 border border-gold/20' :
                    isMe ? 'bg-primary/10 border border-primary/20' :
                    'bg-surface/60'
                  }`}
                >
                  <span className="text-lg w-8 text-center">{rankEmoji}</span>
                  <span className="flex-1 font-display font-semibold text-sm truncate">
                    {p.username}
                    {isMe && <span className="text-muted font-normal"> (you)</span>}
                  </span>
                  <span className={`font-mono font-bold ${p.isAlive ? 'text-success' : 'text-danger'}`}>
                    {p.points} pts
                  </span>
                  {!p.isAlive && <span className="text-xs text-muted">💀</span>}
                </motion.div>
              );
            })}
          </div>
        </motion.div>

        {/* Round history toggle */}
        {room?.roundHistory?.length > 0 && (
          <motion.div
            initial={{ opacity: 0 }}
            animate={{ opacity: 1 }}
            transition={{ delay: 0.8 }}
            className="card mb-5"
          >
            <button
              onClick={() => setShowHistory(!showHistory)}
              className="flex items-center justify-between w-full font-display font-semibold text-sm text-muted uppercase tracking-widest"
            >
              <span>Round History ({room.roundHistory.length} rounds)</span>
              <span className="text-primary">{showHistory ? '▲' : '▼'}</span>
            </button>

            {showHistory && (
              <motion.div
                initial={{ opacity: 0, height: 0 }}
                animate={{ opacity: 1, height: 'auto' }}
                className="mt-4 space-y-2 overflow-hidden"
              >
                {room.roundHistory.map((r, i) => (
                  <div key={i} className="text-sm bg-surface rounded-lg p-3">
                    <div className="flex justify-between mb-1">
                      <span className="font-display font-semibold">Round {r.roundNumber}</span>
                      <span className="font-mono text-muted text-xs">
                        avg: {r.average} → target: {r.target}
                      </span>
                    </div>
                    <div className="text-danger text-xs">
                      💀 {r.loser?.username} lost {r.pointsDeducted}pts
                      (picked {r.loser?.number}, distance {typeof r.loser?.distanceFromTarget === 'number' ? r.loser.distanceFromTarget.toFixed(2) : '?'})
                    </div>
                  </div>
                ))}
              </motion.div>
            )}
          </motion.div>
        )}

        {/* Actions */}
        <div className="flex gap-3">
          <button onClick={handleLeave} className="btn-secondary flex-1">
            🏠 Main Menu
          </button>
          <motion.button
            whileHover={{ scale: 1.02 }}
            whileTap={{ scale: 0.97 }}
            onClick={handlePlayAgain}
            className="btn-primary flex-1"
          >
            🎮 Play Again
          </motion.button>
        </div>
      </div>
    </div>
  );
}
