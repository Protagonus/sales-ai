'use client';

import { BadgeLevel } from '@/lib/types';

const config: Record<BadgeLevel, { bg: string; text: string; border: string }> = {
  'Crítico':            { bg: 'bg-score-critical-subtle',    text: 'text-score-critical',    border: 'border-score-critical/20' },
  'Em Desenvolvimento': { bg: 'bg-score-developing-subtle',  text: 'text-score-developing',  border: 'border-score-developing/20' },
  'Bom':                { bg: 'bg-score-good-subtle',        text: 'text-score-good',        border: 'border-score-good/20' },
  'Elite':              { bg: 'bg-score-elite-subtle',       text: 'text-score-elite',       border: 'border-score-elite/20' },
};

export function BadgeLevel_({ level }: { level: BadgeLevel }) {
  const { bg, text, border } = config[level];
  return (
    <span
      className={`inline-flex items-center px-3 py-1 rounded-full text-xs font-medium border ${bg} ${text} ${border}`}
    >
      {level}
    </span>
  );
}
