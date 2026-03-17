/**
 * HomePage
 * Landing screen - set username, create or join room
 */

import { useState } from 'react';
import { motion } from 'framer-motion';
import { useSocket } from '../context/SocketContext';
import { useGame } from '../context/GameContext';
import { useRejoin } from '../hooks/useRejoin';
import LeaderboardPage from './LeaderboardPage';
import toast from 'react-hot-toast';

const AVATARS = ['🦊', '🐺', '🦁', '🐯', '🦅', '🐲', '🦄', '🤖'];

export default function HomePage() {
  const { socket, connected } = useSocket();
  const { state, actions } = useGame();
  const [username, setUsername] = useState(
    state.username || localStorage.getItem('bss_username') || ''
  );
  const [roomCode, setRoomCode] = useState('');
  const [mode, setMode] = useState(null); // null | 'create' | 'join'
  const [loading, setLoading] = useState(false);
  const [showLeaderboard, setShowLeaderboard] = useState(false);

  // Auto-rejoin if returning from a refresh
  useRejoin();

  const handleCreate = () => {
    if (!username.trim()) return toast.error('Enter a username first!');
    if (!connected) return toast.error('Not connected to server');
    setLoading(true);
    actions.setPlayerInfo(username.trim());
    localStorage.setItem('bss_username', username.trim());
    const savedId = localStorage.getItem('bss_playerId');
    socket.emit('create_room', { username: username.trim(), playerId: savedId });
    setTimeout(() => setLoading(false), 3000);
  };

  const handleJoin = () => {
    if (!username.trim()) return toast.error('Enter a username first!');
    if (!roomCode.trim()) return toast.error('Enter a room code!');
    if (!connected) return toast.error('Not connected to server');
    setLoading(true);
    actions.setPlayerInfo(username.trim());
    localStorage.setItem('bss_username', username.trim());
    const savedId = localStorage.getItem('bss_playerId');
    const savedRoom = localStorage.getItem('bss_roomCode');
    socket.emit('join_room', {
      username: username.trim(),
      roomCode: roomCode.trim().toUpperCase(),
      playerId: savedRoom === roomCode.trim().toUpperCase() ? savedId : null,
    });
    setTimeout(() => setLoading(false), 3000);
  };

  return (
    <div className="min-h-screen flex flex-col items-center justify-center px-4 py-12 relative overflow-hidden">
      {/* Leaderboard modal */}
      {showLeaderboard && <LeaderboardPage onClose={() => setShowLeaderboard(false)} />}
      {/* Background decoration */}
      <div className="absolute inset-0 overflow-hidden pointer-events-none">
        <div className="absolute top-1/4 left-1/4 w-96 h-96 rounded-full bg-primary/5 blur-3xl" />
        <div className="absolute bottom-1/4 right-1/4 w-64 h-64 rounded-full bg-gold/5 blur-3xl" />
      </div>

      <motion.div
        initial={{ opacity: 0, y: 30 }}
        animate={{ opacity: 1, y: 0 }}
        transition={{ duration: 0.6, ease: 'easeOut' }}
        className="w-full max-w-md relative z-10"
      >
        {/* Logo / Title */}
        <div className="text-center mb-10">
          <motion.div
            animate={{ rotate: [0, -5, 5, -5, 0] }}
            transition={{ duration: 2, repeat: Infinity, repeatDelay: 4 }}
            className="text-6xl mb-4 inline-block"
          >
            ⚖️
          </motion.div>
          <h1 className="font-display font-extrabold text-4xl md:text-5xl tracking-tight mb-2">
            <span className="text-primary glow-text">Balance</span>
            <br />
            <span className="text-white">Scale Showdown</span>
          </h1>
          <p className="text-muted font-body text-sm mt-3 leading-relaxed">
            Pick a number. Outsmart the average.<br />
            Last one standing wins.
          </p>
        </div>

        {/* Connection indicator */}
        <div className={`flex items-center justify-center gap-2 mb-6 text-xs font-mono ${connected ? 'text-success' : 'text-danger'}`}>
          <span className={`w-2 h-2 rounded-full ${connected ? 'bg-success animate-pulse' : 'bg-danger'}`} />
          {connected ? 'Connected to server' : 'Connecting…'}
        </div>

        <div className="card space-y-5">
          {/* Username */}
          <div>
            <label className="text-xs font-display font-semibold text-muted uppercase tracking-widest mb-2 block">
              Your Name
            </label>
            <input
              className="input font-display text-lg"
              placeholder="Enter username…"
              value={username}
              maxLength={20}
              onChange={e => setUsername(e.target.value)}
              onKeyDown={e => e.key === 'Enter' && mode === 'join' ? handleJoin() : mode === 'create' ? handleCreate() : null}
            />
          </div>

          {/* Mode selector */}
          {!mode && (
            <motion.div
              initial={{ opacity: 0 }}
              animate={{ opacity: 1 }}
              className="grid grid-cols-2 gap-3 pt-1"
            >
              <motion.button
                whileHover={{ scale: 1.02 }}
                whileTap={{ scale: 0.97 }}
                onClick={() => setMode('create')}
                className="btn-primary py-4 text-center"
              >
                <div className="text-2xl mb-1">🏠</div>
                <div className="text-sm">Create Room</div>
              </motion.button>
              <motion.button
                whileHover={{ scale: 1.02 }}
                whileTap={{ scale: 0.97 }}
                onClick={() => setMode('join')}
                className="btn-secondary py-4 text-center"
              >
                <div className="text-2xl mb-1">🚪</div>
                <div className="text-sm">Join Room</div>
              </motion.button>
            </motion.div>
          )}

          {/* Create Room */}
          {mode === 'create' && (
            <motion.div
              initial={{ opacity: 0, y: 10 }}
              animate={{ opacity: 1, y: 0 }}
              className="space-y-3"
            >
              <motion.button
                whileTap={{ scale: 0.97 }}
                onClick={handleCreate}
                disabled={loading || !connected}
                className="btn-primary w-full py-4"
              >
                {loading ? (
                  <span className="flex items-center justify-center gap-2">
                    <span className="w-4 h-4 border-2 border-white/30 border-t-white rounded-full animate-spin" />
                    Creating…
                  </span>
                ) : '🏠 Create Room'}
              </motion.button>
              <button onClick={() => setMode(null)} className="text-muted text-sm w-full hover:text-white transition-colors">
                ← Back
              </button>
            </motion.div>
          )}

          {/* Join Room */}
          {mode === 'join' && (
            <motion.div
              initial={{ opacity: 0, y: 10 }}
              animate={{ opacity: 1, y: 0 }}
              className="space-y-3"
            >
              <input
                className="input font-mono text-xl uppercase tracking-widest text-center"
                placeholder="ROOM CODE"
                value={roomCode}
                maxLength={6}
                onChange={e => setRoomCode(e.target.value.toUpperCase())}
                onKeyDown={e => e.key === 'Enter' && handleJoin()}
              />
              <motion.button
                whileTap={{ scale: 0.97 }}
                onClick={handleJoin}
                disabled={loading || !connected}
                className="btn-primary w-full py-4"
              >
                {loading ? (
                  <span className="flex items-center justify-center gap-2">
                    <span className="w-4 h-4 border-2 border-white/30 border-t-white rounded-full animate-spin" />
                    Joining…
                  </span>
                ) : '🚪 Join Room'}
              </motion.button>
              <button onClick={() => setMode(null)} className="text-muted text-sm w-full hover:text-white transition-colors">
                ← Back
              </button>
            </motion.div>
          )}
        </div>

        {/* How to play */}
        <motion.div
          initial={{ opacity: 0 }}
          animate={{ opacity: 1 }}
          transition={{ delay: 0.4 }}
          className="mt-6 card bg-surface/60"
        >
          <h3 className="font-display font-semibold text-sm text-muted uppercase tracking-widest mb-3">How to Play</h3>
          <ol className="space-y-2 text-sm text-muted/80 font-body">
            {[
              'Each round, pick a number from 0–100',
              'Target = 80% of everyone\'s average',
              'Furthest from the target loses 2 points',
              '0 points = eliminated. Last player wins!',
            ].map((step, i) => (
              <li key={i} className="flex gap-3">
                <span className="text-primary font-mono font-bold w-4 shrink-0">{i + 1}.</span>
                <span>{step}</span>
              </li>
            ))}
          </ol>
        </motion.div>
        {/* Leaderboard link */}
        <motion.div
          initial={{ opacity: 0 }}
          animate={{ opacity: 1 }}
          transition={{ delay: 0.6 }}
          className="mt-4 text-center"
        >
          <button
            onClick={() => setShowLeaderboard(true)}
            className="text-muted text-sm hover:text-primary-light transition-colors font-display underline underline-offset-4"
          >
            🏆 View Leaderboard & Game History
          </button>
        </motion.div>
      </motion.div>
    </div>
  );
}
