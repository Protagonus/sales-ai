'use client';

const BG     = 'var(--background)';
const BORDER = 'var(--border)';
const TEXT   = 'var(--foreground)';
const MUTED  = 'var(--muted-foreground)';
const GREEN  = 'var(--primary)';
const RED    = '#f87171';
const AMBER  = '#fbbf24';

const GLASS: React.CSSProperties = {
  background:   'rgba(255,255,255,0.04)',
  backdropFilter: 'blur(20px)',
  border:       `1px solid rgba(255,255,255,0.08)`,
  borderRadius: 16,
  padding:      '20px 24px',
};

interface AdminKPICardProps {
  label: string;
  value: string | number;
  sub?: string;
  accent?: 'green' | 'red' | 'amber' | 'neutral';
}

export function AdminKPICard({ label, value, sub, accent = 'neutral' }: AdminKPICardProps) {
  const accentColor = accent === 'green' ? GREEN : accent === 'red' ? RED : accent === 'amber' ? AMBER : MUTED;

  return (
    <div style={{ ...GLASS, position: 'relative', overflow: 'hidden' }}>
      <div style={{
        position: 'absolute', top: 0, left: 0, right: 0, height: 2,
        background: accentColor, opacity: 0.7,
      }} />
      <p style={{ fontSize: 12, fontWeight: 600, color: MUTED, textTransform: 'uppercase', letterSpacing: '0.06em', margin: '0 0 10px' }}>
        {label}
      </p>
      <p style={{ fontSize: 32, fontWeight: 700, color: TEXT, margin: 0, lineHeight: 1 }}>
        {value}
      </p>
      {sub && (
        <p style={{ fontSize: 12, color: MUTED, margin: '6px 0 0' }}>{sub}</p>
      )}
    </div>
  );
}
