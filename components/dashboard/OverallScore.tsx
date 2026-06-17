'use client';

import { useEffect, useRef, useState } from 'react';
import { motion } from 'framer-motion';

function scoreColor(score: number): string {
  if (score < 60) return 'var(--score-critical)';
  if (score < 80) return 'var(--score-developing)';
  return 'var(--score-good)';
}

export function OverallScore({ score }: { score: number }) {
  const [displayed, setDisplayed] = useState(0);
  const animRef = useRef<ReturnType<typeof setTimeout> | null>(null);
  const color = scoreColor(score);

  useEffect(() => {
    const duration = 1200;
    const steps = 60;
    const increment = score / steps;
    let current = 0;

    const tick = () => {
      current = Math.min(current + increment, score);
      setDisplayed(Math.round(current));
      if (current < score) {
        animRef.current = setTimeout(tick, duration / steps);
      }
    };
    tick();
    return () => { if (animRef.current) clearTimeout(animRef.current); };
  }, [score]);

  const size = 96;
  const strokeWidth = 6;
  const radius = (size - strokeWidth) / 2;
  const circumference = 2 * Math.PI * radius;
  const offset = circumference - (score / 100) * circumference;

  return (
    <div className="flex flex-col items-center gap-2">
      <div className="relative" style={{ width: size, height: size }}>
        <svg width={size} height={size} className="-rotate-90">
          <circle
            cx={size / 2}
            cy={size / 2}
            r={radius}
            fill="none"
            stroke="var(--muted)"
            strokeWidth={strokeWidth}
          />
          <motion.circle
            cx={size / 2}
            cy={size / 2}
            r={radius}
            fill="none"
            stroke={color}
            strokeWidth={strokeWidth}
            strokeLinecap="round"
            strokeDasharray={circumference}
            initial={{ strokeDashoffset: circumference }}
            animate={{ strokeDashoffset: offset }}
            transition={{ duration: 1.2, ease: 'easeOut' }}
          />
        </svg>
        <div className="absolute inset-0 flex items-center justify-center">
          <span
            className="font-bold tabular-nums"
            style={{ fontSize: 28, color, letterSpacing: '-1px' }}
          >
            {displayed}
          </span>
        </div>
      </div>
    </div>
  );
}
