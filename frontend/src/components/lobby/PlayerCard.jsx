/**
 * PlayerCard
 * Lobby player card with ready status
 */

import { motion } from 'framer-motion';

export default function PlayerCard({ player, index, isMe, avatars }) {
  return (
    <motion.div
      initial={{ opacity: 0, y: 10 }}
      animate={{ opacity: 1, y: 0 }}
      exit={{ opacity: 0, x: -20 }}
      transition={{ delay: index * 0.05 }}
      className={`flex items-center gap-3 p-3 rounded-xl border transition-all ${
        isMe
          ? 'bg-primary/10 border-primary/30'
          : 'bg-surface/60 border-border/50'
      }`}
    >
      {/* Avatar */}
      <div className="text-2xl w-10 text-center">
        {avatars[player.avatar % avatars.length]}
      </div>

      {/* Info */}
      <div className="flex-1 min-w-0">
        <div className="flex items-center gap-2">
          <span className={`font-display font-semibold text-sm truncate ${isMe ? 'text-primary-light' : 'text-white'}`}>
            {player.username}
          </span>
          {player.isHost && (
            <span className="badge bg-gold/20 text-gold text-xs">👑 Host</span>
          )}
          {isMe && !player.isHost && (
            <span className="badge bg-primary/20 text-primary-light text-xs">You</span>
          )}
        </div>
        {!player.isConnected && (
          <span className="text-xs text-warning">Reconnecting…</span>
        )}
      </div>

      {/* Ready indicator */}
      <div className={`flex items-center gap-1.5 text-xs font-display font-semibold px-2.5 py-1 rounded-full ${
        player.isReady || player.isHost
          ? 'bg-success/20 text-success'
          : 'bg-muted/10 text-muted'
      }`}>
        <span className={`w-1.5 h-1.5 rounded-full ${player.isReady || player.isHost ? 'bg-success' : 'bg-muted'}`} />
        {player.isHost ? 'Host' : player.isReady ? 'Ready' : 'Waiting'}
      </div>
    </motion.div>
  );
}
