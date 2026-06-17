'use client';

import { motion } from 'framer-motion';
import { ICPFit } from '@/lib/types';

const STATUS = {
  positivo:     { icon: '✓', bg: 'var(--score-good-subtle)',      mark: 'var(--score-good)',      markText: 'var(--primary-foreground)' },
  inconclusivo: { icon: '?', bg: 'var(--score-developing-subtle)', mark: 'var(--score-developing)', markText: 'var(--primary-foreground)' },
  negativo:     { icon: '✗', bg: 'var(--score-critical-subtle)',  mark: 'var(--score-critical)',  markText: 'var(--primary-foreground)' },
};

interface Props {
  data: ICPFit;
}

export function ICPSection({ data }: Props) {
  const isGood = data.score >= 70;

  return (
    <div
      className="rounded-lg border overflow-hidden"
      style={{ background: 'var(--card)', borderColor: 'var(--border)' }}
    >
      <div
        className="grid gap-2.5"
        style={{ padding: 14, gridTemplateColumns: '1fr 1fr' }}
      >
        {data.criterios.map((c, i) => {
          const s = STATUS[c.status];
          return (
            <motion.div
              key={i}
              initial={{ opacity: 0, scale: 0.97 }}
              animate={{ opacity: 1, scale: 1 }}
              transition={{ duration: 0.25, delay: 0.05 * i }}
              className="flex items-center gap-3 rounded-lg border"
              style={{ padding: '12px 14px', backgroundColor: s.bg, borderColor: 'transparent' }}
            >
              <div
                className="w-5 h-5 rounded-full grid place-items-center text-[11px] font-medium flex-none"
                style={{ backgroundColor: s.mark, color: s.markText }}
              >
                {s.icon}
              </div>
              <div className="flex flex-col gap-0.5 min-w-0">
                <span className="text-[10px] uppercase tracking-[0.08em] font-medium text-muted-foreground">
                  {c.criterio}
                </span>
                <span className="text-[13px] font-medium truncate text-foreground" style={{ letterSpacing: '-0.005em' }}>
                  {c.valor_prospect}
                </span>
              </div>
            </motion.div>
          );
        })}
      </div>

      <div
        className="flex items-center gap-2.5 text-[13px] rounded-lg mx-3.5 mb-3.5 text-foreground"
        style={{
          padding: '12px 16px',
          background: isGood ? 'var(--score-good-subtle)' : 'var(--score-developing-subtle)',
        }}
      >
        <div
          className="w-5 h-5 rounded-full grid place-items-center flex-none"
          style={{ background: isGood ? 'var(--score-good)' : 'var(--score-developing)' }}
        >
          {isGood ? (
            <svg width="11" height="11" viewBox="0 0 12 12" fill="none">
              <path d="M2 6l3 3 5-7" stroke="white" strokeWidth="1.8" strokeLinecap="round" strokeLinejoin="round"/>
            </svg>
          ) : (
            <span className="text-white text-[11px] font-medium">!</span>
          )}
        </div>
        <span>{data.veredicto}</span>
      </div>
    </div>
  );
}
