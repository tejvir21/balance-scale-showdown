/**
 * LobbyPage
 * Waiting room before the game starts
 */

import { motion, AnimatePresence } from 'framer-motion';
import { useSocket } from '../context/SocketContext';
import { useGame } from '../context/GameContext';
import ChatPanel from '../components/ui/ChatPanel';
import PlayerCard from '../components/lobby/PlayerCard';
import toast from 'react-hot-toast';

const AVATARS = ['🦊', '🐺', '🦁', '🐯', '🦅', '🐲', '🦄', '🤖'];

export default function LobbyPage() {
  const { socket } = useSocket();
  const { state, actions } = useGame();
  const { room, roomCode, playerId } = state;

  if (!room) return null;

  const me = room.players.find(p => p.playerId === playerId);
  const isHost = me?.isHost;
  const alivePlayers = room.players.filter(p => !p.isSpectator);
  const allReady = alivePlayers.filter(p => !p.isHost).every(p => p.isReady);
  const canStart = isHost && alivePlayers.length >= 2;

  const handleReady = () => {
    socket.emit('player_ready', { roomCode, playerId });
  };

  const handleStart = () => {
    if (!canStart) return toast.error('Need at least 2 players!');
    socket.emit('start_game', { roomCode, playerId });
  };

  const handleLeave = () => {
    actions.reset();
    localStorage.removeItem('bss_playerId');
    localStorage.removeItem('bss_roomCode');
  };

  const copyRoomCode = () => {
    navigator.clipboard.writeText(roomCode).then(() => toast.success('Room code copied!'));
  };

  return (
    <div className="min-h-screen flex flex-col lg:flex-row">
      {/* Main lobby area */}
      <div className="flex-1 flex flex-col items-center justify-center px-4 py-8">
        <motion.div
          initial={{ opacity: 0, y: 20 }}
          animate={{ opacity: 1, y: 0 }}
          className="w-full max-w-lg"
        >
          {/* Header */}
          <div className="text-center mb-8">
            <div className="text-4xl mb-3">⚖️</div>
            <h2 className="font-display font-bold text-2xl mb-1">Game Lobby</h2>
            <p className="text-muted text-sm">Waiting for players to get ready…</p>
          </div>

          {/* Room code */}
          <div className="card mb-5 text-center">
            <p className="text-xs font-display font-semibold text-muted uppercase tracking-widest mb-2">Room Code</p>
            <button
              onClick={copyRoomCode}
              className="font-mono font-bold text-4xl text-primary tracking-[0.3em] hover:text-primary-light transition-colors hover:glow-text"
            >
              {roomCode}
            </button>
            <p className="text-xs text-muted mt-2">Click to copy • Share with friends</p>
          </div>

          {/* Players grid */}
          <div className="card mb-5">
            <div className="flex items-center justify-between mb-4">
              <h3 className="font-display font-semibold">
                Players <span className="text-muted">({alivePlayers.length}/10)</span>
              </h3>
              <div className="flex gap-1">
                {alivePlayers.map(p => (
                  <span
                    key={p.playerId}
                    className={`w-2 h-2 rounded-full transition-colors ${p.isReady || p.isHost ? 'bg-success' : 'bg-muted'}`}
                  />
                ))}
              </div>
            </div>

            <div className="space-y-2">
              <AnimatePresence>
                {alivePlayers.map((player, i) => (
                  <PlayerCard
                    key={player.playerId}
                    player={player}
                    index={i}
                    isMe={player.playerId === playerId}
                    avatars={AVATARS}
                  />
                ))}
              </AnimatePresence>
            </div>

            {alivePlayers.length < 2 && (
              <p className="text-center text-muted text-sm mt-4 py-2">
                Waiting for more players to join… (min 2)
              </p>
            )}
          </div>

          {/* Game settings summary */}
          <div className="card mb-5 bg-surface/60">
            <h3 className="font-display font-semibold text-sm mb-3 text-muted uppercase tracking-widest">Game Rules</h3>
            <div className="grid grid-cols-2 gap-3 text-sm">
              {[
                { label: 'Starting Points', value: '10 ❤️' },
                { label: 'Points Lost/Round', value: '2 💔' },
                { label: 'Round Timer', value: '20s ⏱️' },
                { label: 'Target', value: '80% avg 🎯' },
              ].map(({ label, value }) => (
                <div key={label} className="bg-card/60 rounded-xl p-3">
                  <div className="text-muted text-xs mb-1">{label}</div>
                  <div className="font-display font-semibold">{value}</div>
                </div>
              ))}
            </div>
          </div>

          {/* Actions */}
          <div className="flex gap-3">
            <button onClick={handleLeave} className="btn-danger flex-shrink-0">
              Leave
            </button>

            {isHost ? (
              <motion.button
                whileTap={{ scale: 0.97 }}
                onClick={handleStart}
                disabled={!canStart}
                className="btn-primary flex-1"
              >
                {canStart ? '🚀 Start Game' : `Need ${Math.max(0, 2 - alivePlayers.length)} more player(s)`}
              </motion.button>
            ) : (
              <motion.button
                whileTap={{ scale: 0.97 }}
                onClick={handleReady}
                className={`flex-1 py-3 rounded-xl font-display font-semibold transition-all duration-200 ${
                  me?.isReady
                    ? 'bg-success/20 border border-success/40 text-success'
                    : 'bg-primary/20 border border-primary/40 text-primary hover:bg-primary/30'
                }`}
              >
                {me?.isReady ? '✓ Ready!' : 'Click to Ready Up'}
              </motion.button>
            )}
          </div>
        </motion.div>
      </div>

      {/* Chat sidebar */}
      <div className="lg:w-80 border-t lg:border-t-0 lg:border-l border-border">
        <ChatPanel />
      </div>
    </div>
  );
}
