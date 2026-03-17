/**
 * TimerRing
 * SVG circular countdown timer
 */

import { motion } from 'framer-motion';

const RADIUS = 40;
const CIRCUMFERENCE = 2 * Math.PI * RADIUS;

export default function TimerRing({ timeLeft, totalTime = 20 }) {
  const progress = timeLeft !== null ? Math.max(0, timeLeft / totalTime) : 1;
  const dashOffset = CIRCUMFERENCE * (1 - progress);
  const isDanger = timeLeft !== null && timeLeft <= 5;
  const isWarning = timeLeft !== null && timeLeft <= 10 && timeLeft > 5;

  const color = isDanger ? '#f04060' : isWarning ? '#f09040' : '#7c6af7';

  return (
    <div className="flex flex-col items-center gap-1">
      <div className="relative w-24 h-24">
        <svg viewBox="0 0 100 100" className="w-full h-full -rotate-90">
          {/* Background ring */}
          <circle
            cx="50" cy="50" r={RADIUS}
            fill="none"
            stroke="#1a1a26"
            strokeWidth="8"
          />
          {/* Progress ring */}
          <motion.circle
            cx="50" cy="50" r={RADIUS}
            fill="none"
            stroke={color}
            strokeWidth="8"
            strokeLinecap="round"
            strokeDasharray={CIRCUMFERENCE}
            animate={{ strokeDashoffset: dashOffset }}
            transition={{ duration: 0.5, ease: 'linear' }}
            style={{
              filter: `drop-shadow(0 0 6px ${color}80)`,
            }}
          />
        </svg>

        {/* Center text */}
        <div className="absolute inset-0 flex items-center justify-center">
          {timeLeft !== null ? (
            <motion.span
              key={timeLeft}
              initial={{ scale: 1.2 }}
              animate={{ scale: 1 }}
              className={`font-mono font-bold text-2xl ${
                isDanger ? 'text-danger' : isWarning ? 'text-warning' : 'text-white'
              }`}
            >
              {timeLeft}
            </motion.span>
          ) : (
            <span className="text-muted font-mono text-lg">–</span>
          )}
        </div>
      </div>
      <span className="text-xs font-mono text-muted">seconds</span>
    </div>
  );
}
