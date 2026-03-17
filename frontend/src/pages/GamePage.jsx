/**
 * GamePage
 * Main gameplay screen with number selector and timer
 */

import { useState, useEffect } from 'react';
import { motion, AnimatePresence } from 'framer-motion';
import { useSocket } from '../context/SocketContext';
import { useGame } from '../context/GameContext';
import TimerRing from '../components/game/TimerRing';
import ScoreBoard from '../components/game/ScoreBoard';
import ChatPanel from '../components/ui/ChatPanel';

export default function GamePage() {
  const { socket } = useSocket();
  const { state } = useGame();
  const { room, roomCode, playerId, hasSubmitted, submittedNumber, timeLeft, totalTime, currentRound } = state;

  const [selectedNumber, setSelectedNumber] = useState(50);
  const [showChat, setShowChat] = useState(false);

  const me = room?.players.find(p => p.playerId === playerId);
  const isAlive = me?.isAlive && !me?.isSpectator;
  const alivePlayers = room?.players.filter(p => p.isAlive && !p.isSpectator) || [];

  useEffect(() => {
    setSelectedNumber(50);
  }, [currentRound]);

  const handleSubmit = () => {
    if (hasSubmitted || !isAlive) return;
    socket.emit('submit_number', { roomCode, playerId, number: selectedNumber });
  };

  const submittedCount = room?.submittedCount || 0;
  const totalCount = alivePlayers.length;
  const timerPercent = totalTime ? (timeLeft / totalTime) : 1;
  const timerDanger = timeLeft !== null && timeLeft <= 5;

  if (!room) return null;

  return (
    <div className="min-h-screen flex flex-col lg:flex-row">
      {/* Main game area */}
      <div className="flex-1 flex flex-col px-4 py-6 overflow-y-auto">
        {/* Header bar */}
        <div className="flex items-center justify-between mb-6 max-w-2xl mx-auto w-full">
          <div>
            <div className="text-xs font-mono text-muted uppercase tracking-widest">Round</div>
            <div className="font-display font-bold text-3xl text-white">{currentRound}</div>
          </div>

          {/* Timer */}
          <div className="flex flex-col items-center">
            <TimerRing timeLeft={timeLeft} totalTime={totalTime || 20} />
          </div>

          <div className="text-right">
            <div className="text-xs font-mono text-muted uppercase tracking-widest">Submitted</div>
            <div className="font-display font-bold text-3xl">
              <span className="text-success">{submittedCount}</span>
              <span className="text-muted text-xl">/{totalCount}</span>
            </div>
          </div>
        </div>

        {/* Status badges */}
        <div className="flex justify-center gap-2 mb-6 flex-wrap">
          {me && (
            <span className={`badge ${me.isSpectator ? 'bg-muted/20 text-muted' : me.isAlive ? 'bg-success/20 text-success' : 'bg-danger/20 text-danger'}`}>
              {me.isSpectator ? '👁️ Spectating' : me.isAlive ? '❤️ Alive' : '💀 Eliminated'}
            </span>
          )}
          {hasSubmitted && (
            <span className="badge bg-primary/20 text-primary-light">
              🔒 Locked in: {submittedNumber}
            </span>
          )}
          {timerDanger && !hasSubmitted && isAlive && (
            <motion.span
              animate={{ scale: [1, 1.05, 1] }}
              transition={{ repeat: Infinity, duration: 0.5 }}
              className="badge bg-danger/20 text-danger"
            >
              ⚠️ Pick fast!
            </motion.span>
          )}
        </div>

        {/* Number selector area */}
        <div className="max-w-2xl mx-auto w-full">
          {isAlive && !hasSubmitted ? (
            <motion.div
              initial={{ opacity: 0, scale: 0.95 }}
              animate={{ opacity: 1, scale: 1 }}
              className="card mb-6"
            >
              <div className="text-center mb-6">
                <p className="text-muted text-sm mb-1 font-body">Pick your number</p>
                <motion.div
                  key={selectedNumber}
                  initial={{ scale: 0.8 }}
                  animate={{ scale: 1 }}
                  className={`font-display font-extrabold text-7xl ${timerDanger ? 'text-danger' : 'text-primary'} glow-text`}
                >
                  {selectedNumber}
                </motion.div>
              </div>

              {/* Slider */}
              <div className="px-2 mb-6">
                <input
                  type="range"
                  min="0"
                  max="100"
                  value={selectedNumber}
                  onChange={e => setSelectedNumber(Number(e.target.value))}
                  className="number-slider w-full"
                />
                <div className="flex justify-between text-xs font-mono text-muted mt-2">
                  <span>0</span>
                  <span>25</span>
                  <span>50</span>
                  <span>75</span>
                  <span>100</span>
                </div>
              </div>

              {/* Quick select buttons */}
              <div className="grid grid-cols-5 gap-2 mb-6">
                {[0, 25, 50, 75, 100].map(n => (
                  <button
                    key={n}
                    onClick={() => setSelectedNumber(n)}
                    className={`py-2 rounded-lg font-mono font-bold text-sm transition-all duration-150 ${
                      selectedNumber === n
                        ? 'bg-primary text-white shadow-[0_0_12px_rgba(124,106,247,0.4)]'
                        : 'bg-surface border border-border text-muted hover:border-primary/40 hover:text-white'
                    }`}
                  >
                    {n}
                  </button>
                ))}
              </div>

              <motion.button
                whileHover={{ scale: 1.02 }}
                whileTap={{ scale: 0.97 }}
                onClick={handleSubmit}
                className={`btn-primary w-full py-4 text-lg ${timerDanger ? 'bg-danger hover:bg-danger/80 shadow-[0_0_20px_rgba(240,64,96,0.4)]' : ''}`}
              >
                🔒 Lock In {selectedNumber}
              </motion.button>
            </motion.div>
          ) : (
            <div className="card mb-6 text-center py-10">
              {!isAlive ? (
                <>
                  <div className="text-5xl mb-3">💀</div>
                  <p className="font-display font-bold text-xl text-danger">You're eliminated</p>
                  <p className="text-muted text-sm mt-1">Spectating the rest of the game</p>
                </>
              ) : (
                <>
                  <div className="text-5xl mb-3 animate-float">🔒</div>
                  <p className="font-display font-bold text-xl text-success">Number locked in!</p>
                  <p className="text-primary-light font-mono font-bold text-3xl mt-2">{submittedNumber}</p>
                  <p className="text-muted text-sm mt-2">Waiting for others…</p>
                  <div className="mt-4">
                    <div className="h-1.5 bg-surface rounded-full overflow-hidden">
                      <motion.div
                        className="h-full bg-primary rounded-full"
                        initial={{ width: 0 }}
                        animate={{ width: `${(submittedCount / totalCount) * 100}%` }}
                        transition={{ duration: 0.3 }}
                      />
                    </div>
                    <p className="text-xs text-muted mt-1">{submittedCount}/{totalCount} submitted</p>
                  </div>
                </>
              )}
            </div>
          )}

          {/* Scoreboard */}
          <ScoreBoard players={room.players} playerId={playerId} />
        </div>
      </div>

      {/* Chat panel - desktop sidebar, mobile drawer */}
      <div className="hidden lg:block lg:w-80 border-l border-border">
        <ChatPanel />
      </div>

      {/* Mobile chat toggle */}
      <div className="lg:hidden fixed bottom-4 right-4">
        <button
          onClick={() => setShowChat(!showChat)}
          className="w-12 h-12 bg-primary rounded-full shadow-lg flex items-center justify-center text-xl"
        >
          💬
        </button>
      </div>

      <AnimatePresence>
        {showChat && (
          <motion.div
            initial={{ opacity: 0, y: '100%' }}
            animate={{ opacity: 1, y: 0 }}
            exit={{ opacity: 0, y: '100%' }}
            className="lg:hidden fixed inset-0 bg-ink/95 z-50 flex flex-col"
          >
            <div className="flex items-center justify-between p-4 border-b border-border">
              <h3 className="font-display font-bold">Chat</h3>
              <button onClick={() => setShowChat(false)} className="text-muted hover:text-white">✕</button>
            </div>
            <div className="flex-1 overflow-hidden">
              <ChatPanel />
            </div>
          </motion.div>
        )}
      </AnimatePresence>
    </div>
  );
}
