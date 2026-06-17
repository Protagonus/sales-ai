'use client';

import Link from 'next/link';
import { CallAnalysis } from '@/lib/types';

export function SummaryHeader({ analysis }: { analysis: CallAnalysis }) {
  const date = new Date(analysis.analyzed_at).toLocaleDateString('pt-BR', {
    day: '2-digit',
    month: 'short',
    year: 'numeric',
  });

  const initials = analysis.rep_name
    .split(' ')
    .slice(0, 2)
    .map((n) => n[0])
    .join('')
    .toUpperCase();

  return (
    <header
      className="h-[52px] flex items-center justify-between px-6 sticky top-0 z-30 border-b border-border"
      style={{
        background: 'color-mix(in srgb, var(--background) 85%, transparent)',
        backdropFilter: 'saturate(180%) blur(20px)',
        WebkitBackdropFilter: 'saturate(180%) blur(20px)',
      }}
    >
      <div className="flex items-center gap-[18px]">
        <Link href="/" className="flex items-center gap-2 font-medium text-[14px] text-foreground no-underline">
          <div
            className="w-6 h-6 rounded-md grid place-items-center text-primary-foreground text-[13px] font-medium bg-primary"
          >
            S
          </div>
          <span>Sales AI</span>
        </Link>
        <div className="flex items-center gap-2 text-[13px] text-muted-foreground">
          <svg width="10" height="10" viewBox="0 0 10 10" fill="none" style={{ opacity: 0.4 }}>
            <path d="M3 1l4 4-4 4" stroke="currentColor" fill="none" strokeWidth="1.5" strokeLinecap="round"/>
          </svg>
          <span>Calls</span>
          <svg width="10" height="10" viewBox="0 0 10 10" fill="none" style={{ opacity: 0.4 }}>
            <path d="M3 1l4 4-4 4" stroke="currentColor" fill="none" strokeWidth="1.5" strokeLinecap="round"/>
          </svg>
          <span className="text-foreground">
            {analysis.rep_name}{analysis.product ? ` → ${analysis.product}` : ''}
          </span>
        </div>
      </div>

      <div className="flex items-center gap-3">
        <div className="flex items-center gap-3 text-[13px] text-muted-foreground">
          <span>{date}</span>
          <span className="w-[3px] h-[3px] rounded-full bg-muted-foreground" />
          <span>{analysis.call_type}</span>
        </div>
        <div
          className="w-7 h-7 rounded-full grid place-items-center text-primary-foreground text-[12px] font-medium bg-primary"
        >
          {initials}
        </div>
      </div>
    </header>
  );
}
