'use client';

import { motion } from 'framer-motion';
import { CommunicationSkill } from '@/lib/types';

function barColor(score: number): string {
  if (score >= 8) return 'var(--score-good)';
  if (score >= 6) return 'var(--score-developing)';
  return 'var(--score-critical)';
}

interface Props {
  skills: CommunicationSkill[];
}

export function CommunicationSkills({ skills }: Props) {
  return (
    <div
      className="rounded-lg border"
      style={{
        padding: '20px 24px',
        display: 'grid',
        gridTemplateColumns: 'repeat(3, 1fr)',
        gap: '18px 28px',
        background: 'var(--card)',
        borderColor: 'var(--border)',
      }}
    >
      {skills.map((skill, i) => {
        const color = barColor(skill.score);
        const pct = (skill.score / 10) * 100;
        const scoreDisplay = Number.isInteger(skill.score) ? skill.score : skill.score.toFixed(1);

        return (
          <div key={skill.name} className="flex flex-col gap-[5px] min-w-0">
            <div className="flex items-baseline justify-between gap-3">
              <span className="text-[12.5px] font-medium truncate" style={{ color: 'var(--foreground)', letterSpacing: '-0.005em' }}>
                {skill.name}
              </span>
              <span className="text-[12px] font-medium flex-none" style={{ color: 'var(--muted-foreground)', fontFeatureSettings: '"tnum"' }}>
                {scoreDisplay}
              </span>
            </div>
            <div className="h-1 rounded-full overflow-hidden" style={{ background: 'var(--muted)' }}>
              <motion.div
                className="h-full rounded-full"
                style={{ background: color }}
                initial={{ width: 0 }}
                animate={{ width: `${pct}%` }}
                transition={{ duration: 0.8, ease: [0.32, 0.72, 0, 1], delay: 0.05 * i }}
              />
            </div>
            <div
              className="text-[11.5px] leading-snug overflow-hidden"
              style={{
                color: 'var(--muted-foreground)',
                letterSpacing: '-0.005em',
                display: '-webkit-box',
                WebkitLineClamp: 2,
                WebkitBoxOrient: 'vertical',
              } as React.CSSProperties}
            >
              {skill.note}
            </div>
          </div>
        );
      })}
    </div>
  );
}
