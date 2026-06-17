'use client';

import { motion } from 'framer-motion';
import { FrameworkAdherence } from '@/lib/types';

function cardTheme(score: number): { tag: string; tagText: string; pill: string; pillText: string } {
  if (score >= 8) return {
    tag: 'var(--score-elite-subtle)', tagText: 'var(--score-elite)',
    pill: 'var(--score-elite-subtle)', pillText: 'var(--score-elite)',
  };
  if (score >= 5) return {
    tag: 'var(--score-developing-subtle)', tagText: 'var(--score-developing)',
    pill: 'var(--score-developing-subtle)', pillText: 'var(--score-developing)',
  };
  return {
    tag: 'var(--score-critical-subtle)', tagText: 'var(--score-critical)',
    pill: 'var(--score-critical-subtle)', pillText: 'var(--score-critical)',
  };
}

interface Props {
  data: FrameworkAdherence;
}

export function FrameworkCards({ data }: Props) {
  const components = data.components ?? [];
  const cols = Math.min(components.length, 4);

  return (
    <div
      className="grid gap-6"
      style={{ gridTemplateColumns: `repeat(${cols}, 1fr)` }}
    >
      {components.map((comp, i) => {
        const t = cardTheme(comp.score);
        const scoreDisplay = Number.isInteger(comp.score) ? comp.score : comp.score.toFixed(1);
        const pillScore = Math.round(comp.score);

        return (
          <motion.div
            key={comp.letter}
            initial={{ opacity: 0, y: 12 }}
            animate={{ opacity: 1, y: 0 }}
            transition={{ duration: 0.4, delay: 0.06 * i, ease: [0.32, 0.72, 0, 1] }}
            className="rounded-lg border"
            style={{
              padding: '22px 24px',
              minHeight: 220,
              display: 'grid',
              gridTemplateColumns: 'auto 1fr',
              gridTemplateRows: 'auto 1fr',
              columnGap: 22,
              rowGap: 14,
              background: 'var(--card)',
              borderColor: 'var(--border)',
              transition: 'transform 0.3s',
            }}
            whileHover={{ y: -2 }}
          >
            <div style={{ gridColumn: '1 / -1', display: 'flex', alignItems: 'center', justifyContent: 'space-between', gap: 10 }}>
              <div className="flex items-center gap-2.5">
                <span
                  className="text-[18px] font-medium leading-none grid place-items-center rounded-md"
                  style={{ width: 30, height: 30, letterSpacing: '-0.02em', backgroundColor: t.tag, color: t.tagText }}
                >
                  {comp.letter}
                </span>
                <span className="text-[11px] uppercase tracking-[0.1em] font-medium" style={{ color: 'var(--muted-foreground)' }}>
                  {comp.name}
                </span>
              </div>
              <span
                className="text-[11px] font-medium px-[9px] py-[3px] rounded-full flex-none"
                style={{ letterSpacing: '-0.005em', backgroundColor: t.pill, color: t.pillText }}
              >
                {pillScore}/10
              </span>
            </div>

            <span
              className="text-[64px] font-medium leading-none self-center justify-self-center"
              style={{ letterSpacing: '-0.04em', fontFeatureSettings: '"tnum"', color: 'var(--foreground)', padding: '0 4px' }}
            >
              {scoreDisplay}
            </span>

            <ul
              className="self-center"
              style={{
                listStyle: 'none', padding: 0, margin: 0,
                fontSize: 13, lineHeight: 1.4, color: 'var(--muted-foreground)',
                letterSpacing: '-0.005em',
              }}
            >
              <li style={{ position: 'relative', paddingLeft: 14 }}>
                <span style={{ position: 'absolute', left: 0, top: 8, width: 4, height: 4, borderRadius: '50%', background: 'var(--muted-foreground)', display: 'block' }} />
                {comp.feedback}
              </li>
            </ul>
          </motion.div>
        );
      })}
    </div>
  );
}
