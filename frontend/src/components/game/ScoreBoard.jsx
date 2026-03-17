/**
 * ScoreBoard
 * Live player scores with health indicators
 */

import { motion, AnimatePresence } from 'framer-motion';

const AVATARS = ['🦊', '🐺', '🦁', '🐯', '🦅', '🐲', '🦄', '🤖'];

export default function ScoreBoard({ players, playerId }) {
  if (!players) return null;

  const sorted = [...players].sort((a, b) => {
    if (a.isAlive && !b.isAlive) return -1;
    if (!a.isAlive && b.isAlive) return 1;
    return b.points - a.points;
  });

  return (
    <div className="card">
      <h3 className="font-display font-semibold text-sm text-muted uppercase tracking-widest mb-4">
        Players
      </h3>
      <div className="space-y-2">
        <AnimatePresence>
          {sorted.map((player, i) => {
            const isMe = player.playerId === playerId;
            const hearts = Array.from({ length: 5 });
            const filledHearts = Math.ceil(player.points / 2);

            return (
              <motion.div
                key={player.playerId}
                layout
                initial={{ opacity: 0, x: -10 }}
                animate={{ opacity: player.isAlive ? 1 : 0.4, x: 0 }}
                exit={{ opacity: 0, scale: 0.9 }}
                transition={{ duration: 0.3 }}
                className={`flex items-center gap-3 p-2.5 rounded-xl ${
                  isMe
                    ? 'bg-primary/10 border border-primary/20'
                    : player.isAlive
                    ? 'bg-surface/60'
                    : 'bg-surface/30'
                }`}
              >
                {/* Avatar */}
                <div className="text-xl w-8 text-center flex-shrink-0">
                  {player.isAlive ? AVATARS[player.avatar % AVATARS.length] : '💀'}
                </div>

                {/* Name */}
                <div className="flex-1 min-w-0">
                  <div className="flex items-center gap-1.5">
                    <span className={`font-display font-semibold text-sm truncate ${!player.isAlive ? 'line-through text-muted' : ''}`}>
                      {player.username}
                    </span>
                    {player.isHost && (
                      <span className="text-xs text-gold">👑</span>
                    )}
                    {isMe && (
                      <span className="text-xs text-primary-light">(you)</span>
                    )}
                    {player.hasSubmitted && player.isAlive && (
                      <span className="text-xs text-success">🔒</span>
                    )}
                    {!player.isConnected && player.isAlive && (
                      <span className="text-xs text-warning">⚡</span>
                    )}
                  </div>

                  {/* Heart bar */}
                  <div className="flex gap-0.5 mt-0.5">
                    {hearts.map((_, j) => (
                      <span
                        key={j}
                        className={`text-xs transition-all duration-300 ${
                          j < filledHearts ? 'opacity-100' : 'opacity-10'
                        }`}
                      >
                        ❤️
                      </span>
                    ))}
                  </div>
                </div>

                {/* Points */}
                <div className={`font-mono font-bold text-lg flex-shrink-0 ${
                  !player.isAlive ? 'text-muted' :
                  player.points <= 2 ? 'text-danger' :
                  player.points <= 4 ? 'text-warning' :
                  'text-white'
                }`}>
                  {player.points}
                </div>
              </motion.div>
            );
          })}
        </AnimatePresence>
      </div>
    </div>
  );
}
