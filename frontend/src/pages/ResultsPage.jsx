/**
 * ResultsPage
 * Animated round results reveal
 */

import { useEffect, useState } from 'react';
import { motion, AnimatePresence } from 'framer-motion';
import { useGame } from '../context/GameContext';

export default function ResultsPage() {
  const { state } = useGame();
  const { lastResult, playerId } = state;
  const [revealed, setRevealed] = useState(false);
  const [showDetail, setShowDetail] = useState(false);

  useEffect(() => {
    setRevealed(false);
    setShowDetail(false);
    const t1 = setTimeout(() => setRevealed(true), 400);
    const t2 = setTimeout(() => setShowDetail(true), 1200);
    return () => { clearTimeout(t1); clearTimeout(t2); };
  }, [lastResult?.roundNumber]);

  if (!lastResult) return null;

  const { roundNumber, submissions, average, target, loser, pointsDeducted, eliminated, eliminatedPlayers, playerStates, isTie, tiedLosers } = lastResult;
  // Am I one of the losers this round?
  const isLoser = isTie
    ? tiedLosers?.some(l => l.playerId === playerId)
    : loser?.playerId === playerId;
  const isEliminated = eliminated && eliminatedPlayers?.some(p => p.playerId === playerId);
  // Safe distance formatter — handles missing values without crashing
  const fmtDist = (val) => (typeof val === 'number' ? val.toFixed(2) : '?');

  return (
    <div className="min-h-screen flex flex-col items-center justify-center px-4 py-8 overflow-hidden">
      {/* Background flash for loser */}
      <AnimatePresence>
        {isLoser && revealed && (
          <motion.div
            initial={{ opacity: 0.4 }}
            animate={{ opacity: 0 }}
            transition={{ duration: 1.5 }}
            className="fixed inset-0 bg-danger pointer-events-none z-0"
          />
        )}
      </AnimatePresence>

      <div className="w-full max-w-lg relative z-10">
        {/* Round header */}
        <motion.div
          initial={{ opacity: 0, y: -20 }}
          animate={{ opacity: 1, y: 0 }}
          className="text-center mb-6"
        >
          <div className="text-xs font-mono text-muted uppercase tracking-widest mb-1">Round {roundNumber} Results</div>
          <h2 className="font-display font-extrabold text-3xl">Numbers Revealed!</h2>
        </motion.div>

        {/* Average & Target cards */}
        <motion.div
          initial={{ opacity: 0, scale: 0.9 }}
          animate={revealed ? { opacity: 1, scale: 1 } : {}}
          transition={{ duration: 0.5, type: 'spring' }}
          className="grid grid-cols-2 gap-4 mb-5"
        >
          <div className="card text-center bg-surface border-border">
            <div className="text-xs font-display text-muted uppercase tracking-widest mb-2">Average</div>
            <div className="font-mono font-bold text-3xl text-white">{average}</div>
            <div className="text-xs text-muted mt-1">of all picks</div>
          </div>
          <div className="card text-center bg-primary/10 border-primary/30">
            <div className="text-xs font-display text-primary uppercase tracking-widest mb-2">🎯 Target</div>
            <div className="font-mono font-bold text-3xl text-primary glow-text">{target}</div>
            <div className="text-xs text-muted mt-1">80% of average</div>
          </div>
        </motion.div>

        {/* Submissions list */}
        <div className="card mb-5">
          <h3 className="font-display font-semibold text-sm text-muted uppercase tracking-widest mb-4">All Picks</h3>
          <div className="space-y-2">
            <AnimatePresence>
              {revealed && submissions.map((sub, i) => {
                const isThisLoser = sub.playerId === loser?.playerId;
                const isMe = sub.playerId === playerId;
                const distanceFromTarget = Math.abs(sub.number - target);
                const maxDistance = Math.max(...submissions.map(s => Math.abs(s.number - target)));
                const barWidth = maxDistance > 0 ? (distanceFromTarget / maxDistance) * 100 : 0;

                return (
                  <motion.div
                    key={sub.playerId}
                    initial={{ opacity: 0, x: -20 }}
                    animate={{ opacity: 1, x: 0 }}
                    transition={{ delay: i * 0.12, duration: 0.4, type: 'spring' }}
                    className={`relative flex items-center gap-3 p-3 rounded-xl border transition-all ${
                      isThisLoser
                        ? 'bg-danger/10 border-danger/30'
                        : isMe
                        ? 'bg-primary/10 border-primary/20'
                        : 'bg-surface border-border/50'
                    }`}
                  >
                    {/* Rank indicator */}
                    <div className={`w-6 h-6 rounded-full flex items-center justify-center text-xs font-mono font-bold flex-shrink-0 ${
                      isThisLoser ? 'bg-danger text-white' : i === submissions.length - 1 ? 'bg-success text-white' : 'bg-border text-muted'
                    }`}>
                      {i + 1}
                    </div>

                    <div className="flex-1 min-w-0">
                      <div className="flex items-center gap-2">
                        <span className="font-display font-semibold text-sm truncate">
                          {sub.username} {isMe && <span className="text-muted">(you)</span>}
                        </span>
                        {isThisLoser && <span className="text-xs">💀</span>}
                      </div>
                      {/* Distance bar */}
                      <div className="mt-1 h-1 bg-surface rounded-full overflow-hidden">
                        <motion.div
                          initial={{ width: 0 }}
                          animate={{ width: `${barWidth}%` }}
                          transition={{ delay: i * 0.12 + 0.3, duration: 0.5 }}
                          className={`h-full rounded-full ${isThisLoser ? 'bg-danger' : 'bg-primary/60'}`}
                        />
                      </div>
                      <div className="text-xs text-muted mt-0.5">
                        distance from target: <span className="font-mono">{fmtDist(distanceFromTarget)}</span>
                      </div>
                    </div>

                    {/* Number badge */}
                    <motion.div
                      initial={{ scale: 0, rotateY: 90 }}
                      animate={{ scale: 1, rotateY: 0 }}
                      transition={{ delay: i * 0.12 + 0.2, duration: 0.4, type: 'spring' }}
                      className={`font-mono font-bold text-2xl ${isThisLoser ? 'text-danger' : isMe ? 'text-primary-light' : 'text-white'}`}
                    >
                      {sub.number}
                    </motion.div>
                  </motion.div>
                );
              })}
            </AnimatePresence>
          </div>
        </div>

        {/* Loser / Tie announcement */}
        <AnimatePresence>
          {showDetail && (
            <motion.div
              initial={{ opacity: 0, y: 20, scale: 0.95 }}
              animate={{ opacity: 1, y: 0, scale: 1 }}
              transition={{ type: 'spring', duration: 0.5 }}
              className={`card mb-5 text-center ${
                isEliminated ? 'bg-danger/10 border-danger/30'
                : isLoser    ? 'bg-warning/10 border-warning/30'
                :              'bg-surface/60'
              }`}
            >
              {isTie ? (
                /* ── TIE: multiple players share max distance ── */
                <>
                  <div className="text-4xl mb-2">⚖️</div>
                  <div className="font-display font-bold text-xl text-warning mb-1">
                    It's a tie! {tiedLosers?.length} players penalised
                  </div>
                  <div className="text-muted text-sm mb-3">
                    All picked equally far from target {target}
                  </div>
                  <div className="flex flex-wrap gap-2 justify-center mb-2">
                    {tiedLosers?.map(l => (
                      <span
                        key={l.playerId}
                        className={`badge ${
                          eliminatedPlayers?.some(e => e.playerId === l.playerId)
                            ? 'bg-danger/20 text-danger'
                            : 'bg-warning/20 text-warning'
                        }`}
                      >
                        {l.username} ({l.number})
                        {eliminatedPlayers?.some(e => e.playerId === l.playerId) && ' 💀'}
                      </span>
                    ))}
                  </div>
                  {isLoser && (
                    <div className={`mt-2 font-display font-semibold ${isEliminated ? 'text-danger' : 'text-warning'}`}>
                      {isEliminated
                        ? "You're eliminated! Watch the rest as spectator."
                        : `You tied — lost ${pointsDeducted} points. Pick differently next round!`}
                    </div>
                  )}
                </>
              ) : eliminated ? (
                /* ── SINGLE ELIMINATION ── */
                <>
                  <div className="text-4xl mb-2">💀</div>
                  <div className="font-display font-bold text-xl text-danger mb-1">
                    {loser.username} eliminated!
                  </div>
                  <div className="text-muted text-sm">
                    Picked {loser.number} — {fmtDist(loser.distanceFromTarget)} away from target {target}
                  </div>
                  {isEliminated && (
                    <div className="mt-3 text-danger font-display font-semibold">
                      You're out! Watch the rest as spectator.
                    </div>
                  )}
                </>
              ) : (
                /* ── SINGLE LOSER, NO ELIMINATION ── */
                <>
                  <div className="text-4xl mb-2">🎯</div>
                  <div className="font-display font-bold text-xl text-warning mb-1">
                    {loser.username} loses {pointsDeducted} points
                  </div>
                  <div className="text-muted text-sm">
                    Picked {loser.number} — {fmtDist(loser.distanceFromTarget)} away from target {target}
                  </div>
                  {isLoser && (
                    <div className="mt-3 text-warning font-display font-semibold">
                      That's you! Pick more strategically next round.
                    </div>
                  )}
                </>
              )}
            </motion.div>
          )}
        </AnimatePresence>

        {/* Updated scores */}
        <AnimatePresence>
          {showDetail && playerStates && (
            <motion.div
              initial={{ opacity: 0 }}
              animate={{ opacity: 1 }}
              transition={{ delay: 0.2 }}
              className="card"
            >
              <h3 className="font-display font-semibold text-sm text-muted uppercase tracking-widest mb-3">Updated Scores</h3>
              <div className="space-y-2">
                {[...playerStates]
                  .sort((a, b) => b.points - a.points)
                  .map((p, i) => (
                    <div key={p.playerId} className={`flex items-center gap-3 ${!p.isAlive ? 'opacity-40' : ''}`}>
                      <span className="font-mono text-xs text-muted w-4">{i + 1}</span>
                      <span className="flex-1 font-display font-medium text-sm truncate">
                        {p.username} {p.playerId === playerId && <span className="text-muted">(you)</span>}
                      </span>
                      <div className="flex gap-1">
                        {Array.from({ length: 5 }).map((_, j) => (
                          <span key={j} className={`text-xs ${j < Math.ceil(p.points / 2) ? 'text-danger' : 'text-muted/20'}`}>
                            ❤️
                          </span>
                        ))}
                      </div>
                      <span className={`font-mono font-bold text-sm ${p.isAlive ? 'text-white' : 'text-muted line-through'}`}>
                        {p.points}pts
                      </span>
                    </div>
                  ))}
              </div>
            </motion.div>
          )}
        </AnimatePresence>

        <motion.p
          initial={{ opacity: 0 }}
          animate={{ opacity: 1 }}
          transition={{ delay: 2 }}
          className="text-center text-muted text-sm mt-6 animate-pulse"
        >
          Next round starting soon…
        </motion.p>
      </div>
    </div>
  );
}
