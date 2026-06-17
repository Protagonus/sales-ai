'use client';

import { useState } from 'react';
import { useRouter } from 'next/navigation';
import { motion, AnimatePresence } from 'framer-motion';
import { TrendingUp, TrendingDown, Minus, ChevronRight, Plus, Phone } from 'lucide-react';
import { logout } from '@/app/actions/auth';

// ─── Types ────────────────────────────────────────────────────────────────────

export interface SpicedComponent { letter: string; name: string; score: number }

export interface FrameworkLetterStat {
  letter:      string;
  name:        string;
  avgScore:    number; // 0-10 scale
  sampleCount: number;
  issueCount:  number; // calls where score < 6
  feedbacks:   string[]; // detalhe.negativos[0] per call (behavioral issue)
  melhorias:   string[]; // detalhe.como_melhorar[0] per call (action)
}

export interface AnalysisSummary {
  id:                string;
  call_type:         string;
  overall_score:     number;
  tier:              'Elite' | 'Avançado' | 'Em Desenvolvimento';
  created_at:        string;
  highlight:         string;
  spiced_components: SpicedComponent[] | null;
}

export interface SDRStats {
  avgScore7d:     number | null;
  callCount7d:    number;
  callCount30d:   number;
  callCountTotal: number;
  pctAbove85:     number | null;
  bestScore:      number | null;
  sparkline:      number[];
  delta7d:        number | null;
  trend:          'up' | 'down' | 'stable';
}

interface SDRHomeProps {
  user:               { name: string; email: string; id: string };
  wsConfig:           { workspaceName: string };
  analyses:           AnalysisSummary[];
  stats:              SDRStats;
  frameworkBreakdown: FrameworkLetterStat[];
}

// ─── Design tokens ────────────────────────────────────────────────────────────

const BG    = 'var(--background)';
const TEXT  = 'var(--foreground)';
const MUTED = 'var(--muted-foreground)';
const GREEN = '#22c55e';
const AMBER = '#f59e0b';
const RED   = '#ef4444';

const GLASS: React.CSSProperties = {
  background:     'rgba(255,255,255,0.04)',
  backdropFilter: 'blur(20px)',
  border:         '1px solid rgba(255,255,255,0.08)',
  boxShadow:      '0 8px 40px rgba(0,0,0,0.55), inset 0 1px 0 rgba(255,255,255,0.07)',
};

function glassCard(extra?: React.CSSProperties): React.CSSProperties {
  return { ...GLASS, borderRadius: 14, ...extra };
}

// ─── Helpers ──────────────────────────────────────────────────────────────────

const TIER_DARK = {
  'Elite':              { color: '#22c55e', bg: 'rgba(34,197,94,0.12)',  bd: 'rgba(34,197,94,0.25)',  dot: '#22c55e' },
  'Avançado':           { color: '#60a5fa', bg: 'rgba(96,165,250,0.12)', bd: 'rgba(96,165,250,0.25)', dot: '#60a5fa' },
  'Em Desenvolvimento': { color: '#f59e0b', bg: 'rgba(251,191,36,0.12)', bd: 'rgba(251,191,36,0.25)', dot: '#f59e0b' },
};

const TIER_RGB: Record<keyof typeof TIER_DARK, string> = {
  'Elite':              '34,197,94',
  'Avançado':           '96,165,250',
  'Em Desenvolvimento': '251,191,36',
};

const AVATAR_COLORS = ['#7c3aed','#2563eb','#0891b2','#059669','#d97706','#dc2626','#be185d','#6d28d9'];
function avatarColor(id: string) {
  const hash = id.split('').reduce((a, c) => a + c.charCodeAt(0), 0);
  return AVATAR_COLORS[hash % AVATAR_COLORS.length];
}
function initials(name: string) {
  return name.split(' ').map(n => n[0]).slice(0, 2).join('').toUpperCase();
}

function greeting(name: string) {
  const h = new Date().getHours();
  const g = h < 12 ? 'Bom dia' : h < 18 ? 'Boa tarde' : 'Boa noite';
  return `${g}, ${name.split(' ')[0]}`;
}

function formatDate(iso: string): string {
  const d    = new Date(iso);
  const diff = Math.floor((Date.now() - d.getTime()) / 86400000);
  const t    = d.toLocaleTimeString('pt-BR', { hour: '2-digit', minute: '2-digit' });
  if (diff === 0) return `hoje · ${t}`;
  if (diff === 1) return `ontem · ${t}`;
  if (diff < 7)  return ['dom','seg','ter','qua','qui','sex','sáb'][d.getDay()] + ` · ${t}`;
  return d.toLocaleDateString('pt-BR', { day: '2-digit', month: '2-digit' });
}

function scoreDelta(a: number, b: number) {
  const d = Math.round((a - b) * 10) / 10;
  if (d > 0.05) return { label: `+${d.toFixed(1)}`, color: GREEN };
  if (d < -0.05) return { label: d.toFixed(1), color: '#f87171' };
  return null;
}

function getTierProgress(avg: number) {
  if (avg >= 90) return { current: 'Elite',              next: null,       pct: 100, gap: 0 };
  if (avg >= 85) return { current: 'Avançado',           next: 'Elite',    pct: Math.round(((avg - 85) / 5) * 100), gap: +(90 - avg).toFixed(1) };
  return             { current: 'Em Desenvolvimento', next: 'Avançado', pct: Math.round((avg / 85) * 100),           gap: +(85 - avg).toFixed(1) };
}

function sparklineInsight(stats: SDRStats): { text: string; color: string } | null {
  if (stats.callCountTotal === 0) return null;
  const { trend, delta7d, callCountTotal, pctAbove85 } = stats;
  if (trend === 'down' && delta7d !== null && delta7d <= -5)
    return { text: `Queda de ${Math.abs(delta7d).toFixed(1)} pts vs semana passada — revise sua abordagem`, color: '#f87171' };
  if (trend === 'up' && delta7d !== null && delta7d >= 3)
    return { text: `+${delta7d.toFixed(1)} pts vs semana passada · continue o ritmo`, color: GREEN };
  if (pctAbove85 !== null && callCountTotal >= 5) {
    const above = Math.round((pctAbove85 / 100) * callCountTotal);
    const suf   = trend === 'up' ? ' · subindo ↑' : trend === 'down' ? ' · caindo ↓' : ' · estável →';
    return { text: `${above} de ${callCountTotal} calls acima da meta${suf}`, color: MUTED };
  }
  if (trend === 'up')   return { text: 'Tendência de melhora nas últimas calls ↑', color: GREEN };
  if (trend === 'down') return { text: 'Identifique o padrão que está derrubando seu score ↓', color: AMBER };
  return null;
}

// ─── Sub-components ───────────────────────────────────────────────────────────

function TierBadge({ tier }: { tier: AnalysisSummary['tier'] }) {
  const c = TIER_DARK[tier];
  return (
    <span style={{
      background: c.bg, color: c.color, border: `1px solid ${c.bd}`,
      borderRadius: 7, padding: '3px 11px', fontSize: 13, fontWeight: 700,
      display: 'inline-flex', alignItems: 'center', gap: 6, lineHeight: 1.6, flexShrink: 0,
    }}>
      <span style={{ width: 6, height: 6, borderRadius: '50%', background: c.dot }} />
      {tier}
    </span>
  );
}

function TrendIcon({ trend }: { trend: 'up' | 'down' | 'stable' }) {
  if (trend === 'up')   return <TrendingUp  size={15} color={GREEN} />;
  if (trend === 'down') return <TrendingDown size={15} color="#f87171" />;
  return <Minus size={15} color="rgba(255,255,255,0.4)" />;
}

function FullWidthSparkline({ scores, colorRgb = '34,197,94' }: { scores: number[]; colorRgb?: string }) {
  if (scores.length < 2) return null;
  const VW = 600, H = 44, PX = 4, PY = 8;
  const min = Math.min(...scores);
  const max = Math.max(...scores);
  const range = Math.max(max - min, 0.1);
  const pts = scores.map((s, i) => ({
    x: PX + (i / Math.max(scores.length - 1, 1)) * (VW - PX * 2),
    y: H - PY - ((s - min) / range) * (H - PY * 2),
  }));
  const linePoints = pts.map(p => `${p.x.toFixed(1)},${p.y.toFixed(1)}`).join(' ');
  const last = pts[pts.length - 1];
  const areaD = [`M ${pts[0].x.toFixed(1)},${H}`, ...pts.map(p => `L ${p.x.toFixed(1)},${p.y.toFixed(1)}`), `L ${last.x.toFixed(1)},${H}`, 'Z'].join(' ');
  return (
    <svg width="100%" height={H} viewBox={`0 0 ${VW} ${H}`} style={{ display: 'block', overflow: 'visible' }}>
      <defs>
        <linearGradient id="areaGrad" x1="0" y1="0" x2="0" y2="1">
          <stop offset="0%"   stopColor={`rgba(${colorRgb},0.18)`} />
          <stop offset="100%" stopColor={`rgba(${colorRgb},0)`}    />
        </linearGradient>
      </defs>
      <path d={areaD} fill="url(#areaGrad)" />
      <polyline points={linePoints} fill="none" stroke={`rgba(${colorRgb},0.8)`} strokeWidth="2" strokeLinecap="round" strokeLinejoin="round" />
      <circle cx={last.x.toFixed(1)} cy={last.y.toFixed(1)} r="3.5" fill={`rgb(${colorRgb})`} />
      <circle cx={last.x.toFixed(1)} cy={last.y.toFixed(1)} r="6"   fill="none" stroke={`rgba(${colorRgb},0.3)`} strokeWidth="1" />
    </svg>
  );
}

function SparklinePlaceholder({ needed }: { needed: number }) {
  return (
    <div style={{ display: 'flex', alignItems: 'center', gap: 14, height: 40 }}>
      <div style={{ flex: 1, borderTop: '1px dashed rgba(255,255,255,0.12)' }} />
      <span style={{
        fontSize: 13, color: 'rgba(255,255,255,0.5)', whiteSpace: 'nowrap', flexShrink: 0,
        background: 'rgba(255,255,255,0.05)', border: '1px solid rgba(255,255,255,0.1)',
        borderRadius: 20, padding: '6px 16px',
      }}>
        mais {needed} {needed === 1 ? 'call' : 'calls'} para ver sua curva de evolução
      </span>
      <div style={{ flex: 1, borderTop: '1px dashed rgba(255,255,255,0.12)' }} />
    </div>
  );
}

function AmbientBg() {
  return (
    <div style={{ position: 'fixed', inset: 0, zIndex: 0, pointerEvents: 'none', overflow: 'hidden' }}>
      <div style={{ position: 'absolute', top: -300, left: -200, width: 800, height: 800, background: 'radial-gradient(circle, rgba(34,197,94,0.07) 0%, transparent 55%)', filter: 'blur(80px)' }} />
      <div style={{ position: 'absolute', bottom: -200, right: -150, width: 600, height: 600, background: 'radial-gradient(circle, rgba(34,197,94,0.04) 0%, transparent 55%)', filter: 'blur(80px)' }} />
    </div>
  );
}

// ─── Featured call card (coluna esquerda) ─────────────────────────────────────

function FeaturedCallCard({ latest, avgScore7d, delay }: {
  latest: AnalysisSummary;
  avgScore7d: number | null;
  delay: number;
}) {
  const router = useRouter();
  const tc     = TIER_DARK[latest.tier];
  const delta  = avgScore7d != null ? scoreDelta(latest.overall_score, avgScore7d) : null;

  return (
    <motion.div
      initial={{ opacity: 0, y: 16 }} animate={{ opacity: 1, y: 0 }}
      transition={{ duration: 0.4, delay }}
      style={{ display: 'flex', flexDirection: 'column', gap: 10 }}
    >
      <p style={{ fontSize: 13, fontWeight: 700, color: 'rgba(255,255,255,0.5)', letterSpacing: '0.06em', textTransform: 'uppercase', margin: 0 }}>
        Última call
      </p>

      <motion.div
        style={{ ...glassCard(), padding: '24px 26px', cursor: 'pointer', flex: 1 }}
        whileHover={{ boxShadow: '0 16px 56px rgba(0,0,0,0.75), inset 0 1px 0 rgba(255,255,255,0.1)' }}
        onClick={() => router.push(`/analysis/${latest.id}`)}
      >
        {/* Header row */}
        <div style={{ display: 'flex', alignItems: 'center', justifyContent: 'space-between', marginBottom: 22 }}>
          <div style={{ display: 'flex', alignItems: 'center', gap: 10 }}>
            <span style={{
              background: 'rgba(255,255,255,0.08)', border: '1px solid rgba(255,255,255,0.14)',
              borderRadius: 7, padding: '4px 12px', fontSize: 14, fontWeight: 600, color: TEXT,
            }}>
              {latest.call_type}
            </span>
            <span style={{ fontSize: 14, color: 'rgba(255,255,255,0.45)' }}>{formatDate(latest.created_at)}</span>
          </div>
          <span style={{ display: 'flex', alignItems: 'center', gap: 5, fontSize: 14, color: GREEN, fontWeight: 600 }}>
            Ver análise <ChevronRight size={15} />
          </span>
        </div>

        {/* Score */}
        <div style={{ display: 'flex', alignItems: 'flex-end', gap: 16, marginBottom: 20 }}>
          <span style={{
            fontSize: 68, fontWeight: 700, lineHeight: 1,
            letterSpacing: '-3px', fontVariantNumeric: 'tabular-nums',
            color: TIER_DARK[latest.tier].color,
            filter: `drop-shadow(0 0 24px rgba(${TIER_RGB[latest.tier]},0.4))`,
          }}>
            {latest.overall_score.toFixed(1)}
          </span>
          <div style={{ paddingBottom: 10, display: 'flex', flexDirection: 'column', gap: 6 }}>
            <TierBadge tier={latest.tier} />
            <div style={{ display: 'flex', alignItems: 'center', gap: 6 }}>
              <span style={{ fontSize: 13, color: 'rgba(255,255,255,0.45)' }}>score geral</span>
              {delta && (
                <span style={{ fontSize: 13, fontWeight: 700, color: delta.color }}>
                  {delta.label} vs. média
                </span>
              )}
            </div>
          </div>
        </div>

        {/* Highlight quote */}
        {latest.highlight && (
          <div style={{ borderLeft: `3px solid rgba(34,197,94,0.35)`, paddingLeft: 16 }}>
            <p style={{ fontSize: 15, color: 'rgba(255,255,255,0.7)', fontStyle: 'italic', margin: 0, lineHeight: 1.65 }}>
              "{latest.highlight}"
            </p>
          </div>
        )}

        {/* CTA */}
        <div style={{
          marginTop: 22, paddingTop: 18, borderTop: '1px solid rgba(255,255,255,0.07)',
          display: 'flex', alignItems: 'center', justifyContent: 'space-between',
        }}>
          <span style={{ fontSize: 13, color: 'rgba(255,255,255,0.45)' }}>
            {latest.spiced_components?.length
              ? `${latest.spiced_components.length} dimensões analisadas`
              : 'Análise completa disponível'}
          </span>
          <span style={{ display: 'flex', alignItems: 'center', gap: 5, fontSize: 14, color: GREEN, fontWeight: 600 }}>
            Ver breakdown completo <ChevronRight size={14} />
          </span>
        </div>
      </motion.div>
    </motion.div>
  );
}

// ─── History panel (coluna direita) ───────────────────────────────────────────

function HistoryPanel({ history, delay }: { history: AnalysisSummary[]; delay: number }) {
  const router = useRouter();
  const [filter, setFilter]     = useState<string>('all');
  const [hoveredId, setHoveredId] = useState<string | null>(null);

  const types    = ['all', ...Array.from(new Set(history.map(a => a.call_type)))];
  const filtered = filter === 'all' ? history : history.filter(a => a.call_type === filter);

  return (
    <motion.div
      initial={{ opacity: 0, y: 16 }} animate={{ opacity: 1, y: 0 }}
      transition={{ duration: 0.4, delay }}
      style={{ display: 'flex', flexDirection: 'column', gap: 10 }}
    >
      {/* Header com filtros */}
      <div style={{ display: 'flex', alignItems: 'center', justifyContent: 'space-between' }}>
        <p style={{ fontSize: 13, fontWeight: 700, color: 'rgba(255,255,255,0.5)', letterSpacing: '0.06em', textTransform: 'uppercase', margin: 0 }}>
          Histórico
        </p>
        {types.length > 1 && (
          <div style={{ display: 'flex', gap: 2, background: 'rgba(255,255,255,0.05)', borderRadius: 8, padding: 3 }}>
            {types.map(t => (
              <button
                key={t}
                onClick={() => setFilter(t)}
                style={{
                  padding: '4px 12px', borderRadius: 6, border: 'none', cursor: 'pointer',
                  fontSize: 12, fontWeight: 600, transition: 'all 0.15s',
                  background: filter === t ? 'rgba(255,255,255,0.12)' : 'transparent',
                  color: filter === t ? TEXT : 'rgba(255,255,255,0.45)',
                  fontFamily: "'DM Sans', sans-serif",
                }}
              >
                {t === 'all' ? 'Todos' : t}
              </button>
            ))}
          </div>
        )}
      </div>

      {history.length === 0 ? (
        /* Empty state */
        <div style={{
          ...glassCard({ border: '1px dashed rgba(255,255,255,0.1)', background: 'rgba(255,255,255,0.02)' }),
          padding: '32px 20px', textAlign: 'center', flex: 1,
        }}>
          <p style={{ margin: '0 0 8px', fontSize: 15, fontWeight: 600, color: TEXT }}>Seu histórico aparece aqui</p>
          <p style={{ margin: '0 0 20px', fontSize: 14, color: 'rgba(255,255,255,0.5)', lineHeight: 1.5 }}>
            Analise mais calls para acompanhar sua evolução ao longo do tempo.
          </p>
          <motion.a
            href="/new"
            whileHover={{ scale: 1.03 }} whileTap={{ scale: 0.97 }}
            style={{
              display: 'inline-flex', alignItems: 'center', gap: 6,
              height: 36, padding: '0 16px', borderRadius: 8,
              background: 'rgba(34,197,94,0.12)', border: '1px solid rgba(34,197,94,0.3)',
              color: GREEN, fontSize: 14, fontWeight: 600, textDecoration: 'none',
            }}
          >
            <Plus size={14} /> Nova análise
          </motion.a>
        </div>
      ) : filtered.length === 0 ? (
        <div style={{ ...glassCard(), padding: '28px', textAlign: 'center' }}>
          <p style={{ margin: 0, fontSize: 15, color: 'rgba(255,255,255,0.5)' }}>Nenhuma call do tipo "{filter}".</p>
        </div>
      ) : (
        <div style={{ ...GLASS, borderRadius: 14, overflow: 'hidden' }}>
          <AnimatePresence mode="popLayout">
            {filtered.map((a, i) => {
              const next   = filtered[i + 1];
              const tc     = TIER_DARK[a.tier];
              const delta  = next ? scoreDelta(a.overall_score, next.overall_score) : null;
              const isHov  = hoveredId === a.id;
              return (
                <motion.div
                  key={a.id}
                  layout
                  initial={{ opacity: 0, x: -6 }}
                  animate={{ opacity: 1, x: 0, backgroundColor: isHov ? 'rgba(255,255,255,0.06)' : 'rgba(0,0,0,0)' }}
                  exit={{ opacity: 0, x: -6 }}
                  transition={{ duration: 0.22, delay: i * 0.03 }}
                  onMouseEnter={() => setHoveredId(a.id)}
                  onMouseLeave={() => setHoveredId(null)}
                  onClick={() => router.push(`/analysis/${a.id}`)}
                  style={{
                    display: 'flex', alignItems: 'center', gap: 12,
                    padding: '14px 18px', cursor: 'pointer',
                    borderBottom: i < filtered.length - 1 ? '1px solid rgba(255,255,255,0.06)' : 'none',
                  }}
                >
                  {/* Score */}
                  <span style={{ fontSize: 18, fontWeight: 700, color: tc.color, fontVariantNumeric: 'tabular-nums', flexShrink: 0, width: 38 }}>
                    {a.overall_score.toFixed(1)}
                  </span>

                  {/* Type + date */}
                  <div style={{ flex: 1, minWidth: 0 }}>
                    <p style={{ margin: 0, fontSize: 14, fontWeight: 600, color: TEXT, whiteSpace: 'nowrap', overflow: 'hidden', textOverflow: 'ellipsis' }}>
                      {a.call_type}
                    </p>
                    <p style={{ margin: '2px 0 0', fontSize: 12, color: 'rgba(255,255,255,0.4)' }}>
                      {formatDate(a.created_at)}
                    </p>
                  </div>

                  {/* Tier badge */}
                  <span style={{
                    background: tc.bg, color: tc.color, border: `1px solid ${tc.bd}`,
                    borderRadius: 6, padding: '2px 9px', fontSize: 12, fontWeight: 600, flexShrink: 0,
                  }}>
                    {a.tier === 'Em Desenvolvimento' ? 'Em Dev.' : a.tier}
                  </span>

                  {/* Delta */}
                  <span style={{ fontSize: 13, fontWeight: 700, width: 36, textAlign: 'right', flexShrink: 0, fontVariantNumeric: 'tabular-nums', color: delta?.color ?? 'transparent' }}>
                    {delta?.label ?? ''}
                  </span>

                  <ChevronRight size={15} color={isHov ? 'rgba(255,255,255,0.6)' : 'rgba(255,255,255,0.2)'} style={{ flexShrink: 0, transition: 'color 0.15s' }} />
                </motion.div>
              );
            })}
          </AnimatePresence>
        </div>
      )}
    </motion.div>
  );
}

// ─── Framework Breakdown ──────────────────────────────────────────────────────

function compColor(s: number) { return s >= 8 ? GREEN : s >= 6 ? AMBER : RED; }
function compRgb(s: number)   { return s >= 8 ? '34,197,94' : s >= 6 ? '251,191,36' : '239,68,68'; }
function compLabel(s: number) { return s >= 8 ? 'Forte' : s >= 6 ? 'OK' : 'Fraco'; }

function FrameworkBreakdown({ breakdown, delay }: { breakdown: FrameworkLetterStat[]; delay: number }) {
  if (breakdown.length === 0) return null;

  const sorted = [...breakdown].sort((a, b) => a.avgScore - b.avgScore);
  const worst2 = new Set(sorted.slice(0, Math.min(2, sorted.length)).map(l => l.letter));
  const sampleCount = breakdown[0]?.sampleCount ?? 0;

  return (
    <motion.div
      initial={{ opacity: 0, y: 14 }}
      animate={{ opacity: 1, y: 0 }}
      transition={{ duration: 0.4, delay }}
      style={{ ...GLASS, borderRadius: 16, padding: '28px', marginTop: 14 }}
    >
      <div style={{ display: 'flex', alignItems: 'center', justifyContent: 'space-between', marginBottom: 24 }}>
        <p style={{ margin: 0, fontSize: 13, fontWeight: 700, color: 'rgba(255,255,255,0.5)', letterSpacing: '0.06em', textTransform: 'uppercase' }}>
          Performance por Dimensão
        </p>
        <span style={{ fontSize: 13, color: 'rgba(255,255,255,0.4)' }}>
          {sampleCount} call{sampleCount !== 1 ? 's' : ''} analisada{sampleCount !== 1 ? 's' : ''}
        </span>
      </div>

      <div style={{ display: 'flex', flexDirection: 'column' }}>
        {breakdown.map((item, i) => {
          const isWeak   = worst2.has(item.letter);
          const col      = compColor(item.avgScore);
          const rgb      = compRgb(item.avgScore);
          const pct      = Math.min(100, (item.avgScore / 10) * 100);
          const negativo = item.feedbacks[0];
          const melhoria = item.melhorias[0];
          const isLast   = i === breakdown.length - 1;

          return (
            <div
              key={item.letter}
              style={{
                paddingBottom: isLast ? 0 : (isWeak && negativo ? 18 : 12),
                marginBottom:  isLast ? 0 : (isWeak && negativo ? 18 : 12),
                borderBottom:  isLast ? 'none' : '1px solid rgba(255,255,255,0.05)',
              }}
            >
              {/* Row */}
              <div style={{ display: 'flex', alignItems: 'center', gap: 14 }}>
                <div style={{
                  width: 32, height: 32, borderRadius: 8, flexShrink: 0,
                  background: `rgba(${rgb},0.15)`, border: `1px solid rgba(${rgb},0.3)`,
                  display: 'grid', placeItems: 'center',
                  fontSize: 13, fontWeight: 700, color: col,
                }}>
                  {item.letter}
                </div>
                <span style={{ fontSize: 15, color: TEXT, flex: 1, minWidth: 0, whiteSpace: 'nowrap', overflow: 'hidden', textOverflow: 'ellipsis' }}>
                  {item.name}
                </span>
                <span style={{ fontSize: 17, fontWeight: 700, color: col, fontVariantNumeric: 'tabular-nums', flexShrink: 0 }}>
                  {item.avgScore.toFixed(1)}
                </span>
                <span style={{
                  fontSize: 12, fontWeight: 600, flexShrink: 0,
                  color: col, background: `rgba(${rgb},0.1)`, border: `1px solid rgba(${rgb},0.25)`,
                  borderRadius: 5, padding: '3px 9px',
                }}>
                  {compLabel(item.avgScore)}
                </span>
              </div>

              {/* Bar */}
              <div style={{ marginTop: 10, marginLeft: 46, height: 6, background: 'rgba(255,255,255,0.08)', borderRadius: 99, overflow: 'hidden' }}>
                <motion.div
                  style={{ height: '100%', background: col, borderRadius: 99 }}
                  initial={{ width: 0 }}
                  animate={{ width: `${pct}%` }}
                  transition={{ duration: 0.7, delay: delay + i * 0.06, ease: 'easeOut' }}
                />
              </div>

              {/* Diagnosis for worst 2 */}
              {isWeak && negativo && (
                <div style={{ marginTop: 12, marginLeft: 46, display: 'flex', gap: 10, alignItems: 'flex-start' }}>
                  <div style={{ width: 2, minHeight: 40, flexShrink: 0, borderRadius: 99, background: `rgba(${rgb},0.5)`, marginTop: 3 }} />
                  <div style={{ display: 'flex', flexDirection: 'column', gap: 6 }}>
                    {item.issueCount > 1 && (
                      <span style={{ fontSize: 12, fontWeight: 700, color: col, letterSpacing: '0.04em', textTransform: 'uppercase' }}>
                        Recorrente em {item.issueCount} de {item.sampleCount} calls
                      </span>
                    )}
                    <p style={{ margin: 0, fontSize: 13, color: 'rgba(255,255,255,0.65)', lineHeight: 1.55 }}>
                      {negativo.length > 180 ? negativo.slice(0, 180) + '…' : negativo}
                    </p>
                    {melhoria && (
                      <p style={{ margin: 0, fontSize: 13, color: GREEN, lineHeight: 1.55, display: 'flex', alignItems: 'flex-start', gap: 6 }}>
                        <span style={{ flexShrink: 0 }}>→</span>
                        {melhoria.length > 180 ? melhoria.slice(0, 180) + '…' : melhoria}
                      </p>
                    )}
                  </div>
                </div>
              )}
            </div>
          );
        })}
      </div>
    </motion.div>
  );
}

// ─── Main ─────────────────────────────────────────────────────────────────────

export function SDRHome({ user, wsConfig, analyses, stats, frameworkBreakdown }: SDRHomeProps) {
  const router  = useRouter();
  const latest  = analyses[0] ?? null;
  const history = analyses.slice(1);

  const avgTier = stats.avgScore7d != null
    ? (stats.avgScore7d >= 90 ? 'Elite' : stats.avgScore7d >= 85 ? 'Avançado' : 'Em Desenvolvimento') as AnalysisSummary['tier']
    : null;

  const tierProgress    = stats.avgScore7d != null ? getTierProgress(stats.avgScore7d) : null;
  const sparklineNeeded = Math.max(0, 4 - stats.sparkline.length);
  const pctNeeded       = Math.max(0, 5 - stats.callCountTotal);
  const insight         = sparklineInsight(stats);

  const deltaLabel = stats.delta7d != null && stats.delta7d !== 0
    ? {
        text:  stats.delta7d > 0 ? `↑ +${stats.delta7d.toFixed(1)} vs. semana passada` : `↓ ${stats.delta7d.toFixed(1)} vs. semana passada`,
        color: stats.delta7d > 0 ? GREEN : '#f87171',
      }
    : null;

  return (
    <div style={{ minHeight: '100vh', background: BG, color: TEXT, fontFamily: "'DM Sans', sans-serif", position: 'relative' }}>
      <AmbientBg />

      {/* ── Navbar ── */}
      <nav style={{
        position: 'sticky', top: 0, zIndex: 50,
        display: 'flex', alignItems: 'center', padding: '0 28px', height: 62,
        background: 'rgba(8,8,11,0.88)', backdropFilter: 'blur(20px)',
        borderBottom: '1px solid rgba(255,255,255,0.07)', gap: 14,
      }}>
        <div style={{ display: 'flex', alignItems: 'center', gap: 10 }}>
          <div style={{ width: 32, height: 32, borderRadius: 9, background: GREEN, display: 'grid', placeItems: 'center', fontSize: 15, fontWeight: 700, color: '#fff', boxShadow: '0 0 18px rgba(34,197,94,0.5)' }}>S</div>
          <span style={{ fontSize: 15, fontWeight: 700 }}>Sales AI</span>
          <span style={{ fontSize: 14, color: 'rgba(255,255,255,0.3)' }}>·</span>
          <span style={{ fontSize: 14, color: 'rgba(255,255,255,0.5)' }}>{wsConfig.workspaceName}</span>
        </div>
        <div style={{ flex: 1 }} />
        <motion.a
          href="/new"
          whileHover={{ scale: 1.03 }} whileTap={{ scale: 0.97 }}
          style={{
            display: 'inline-flex', alignItems: 'center', gap: 6,
            height: 38, padding: '0 16px', borderRadius: 9,
            background: 'rgba(34,197,94,0.15)', border: '1px solid rgba(34,197,94,0.35)',
            color: GREEN, fontSize: 14, fontWeight: 700, textDecoration: 'none',
          }}
        >
          <Plus size={15} /> Nova análise
        </motion.a>
        <motion.button
          onClick={() => router.push('/profile')}
          whileHover={{ scale: 1.08 }} whileTap={{ scale: 0.95 }}
          title="Meu perfil"
          style={{
            width: 38, height: 38, borderRadius: '50%', border: 'none', cursor: 'pointer',
            background: avatarColor(user.id), display: 'grid', placeItems: 'center',
            fontSize: 14, fontWeight: 700, color: '#fff',
            boxShadow: `0 0 16px ${avatarColor(user.id)}55`, flexShrink: 0,
          }}
        >
          {initials(user.name)}
        </motion.button>
      </nav>

      {/* ── Content ── */}
      <div style={{ position: 'relative', zIndex: 1, maxWidth: 1200, margin: '0 auto', padding: '28px 28px 72px' }}>

        {/* Greeting */}
        <motion.div
          initial={{ opacity: 0, y: 10 }} animate={{ opacity: 1, y: 0 }} transition={{ duration: 0.35 }}
          style={{ marginBottom: 20 }}
        >
          <h1 style={{ margin: 0, fontSize: 28, fontWeight: 700, letterSpacing: '-0.03em' }}>
            {greeting(user.name)}
          </h1>
          <p style={{ margin: '5px 0 0', fontSize: 15, color: 'rgba(255,255,255,0.5)' }}>
            {stats.callCountTotal === 0
              ? 'Envie sua primeira call para começar a acompanhar sua performance.'
              : `${stats.callCountTotal} ${stats.callCountTotal === 1 ? 'call analisada' : 'calls analisadas'} no total`}
          </p>
        </motion.div>

        {analyses.length === 0 ? (
          /* ── Empty State ── */
          <motion.div
            initial={{ opacity: 0, y: 16 }} animate={{ opacity: 1, y: 0 }} transition={{ delay: 0.1, duration: 0.4 }}
            style={{ ...glassCard(), padding: '64px 32px', textAlign: 'center', maxWidth: 480, margin: '0 auto' }}
          >
            <div style={{
              width: 52, height: 52, borderRadius: 14, background: 'rgba(34,197,94,0.12)',
              border: '1px solid rgba(34,197,94,0.25)', display: 'grid', placeItems: 'center', margin: '0 auto 18px',
            }}>
              <Phone size={22} color={GREEN} />
            </div>
            <p style={{ fontSize: 17, fontWeight: 600, color: TEXT, margin: '0 0 6px' }}>Pronto para sua primeira análise?</p>
            <p style={{ fontSize: 13, color: MUTED, margin: '0 0 28px', lineHeight: 1.6 }}>
              Envie a transcrição de uma call e receba score, breakdown por framework e próximos passos acionáveis.
            </p>
            <motion.a
              href="/new"
              whileHover={{ scale: 1.03 }} whileTap={{ scale: 0.97 }}
              style={{
                display: 'inline-flex', alignItems: 'center', gap: 6,
                height: 40, padding: '0 20px', borderRadius: 10,
                background: GREEN, color: '#fff', fontWeight: 600, fontSize: 13,
                textDecoration: 'none', boxShadow: '0 0 20px rgba(34,197,94,0.35)',
              }}
            >
              <Plus size={14} /> Analisar minha primeira call
            </motion.a>
          </motion.div>
        ) : (
          <>
            {/* ═══════════════════════════════════════════
                HERO CARD — score + contexto + sparkline
            ═══════════════════════════════════════════ */}
            <motion.div
              initial={{ opacity: 0, y: 14 }} animate={{ opacity: 1, y: 0 }}
              transition={{ duration: 0.4, delay: 0.05 }}
              style={{ ...glassCard(), padding: '22px 24px 20px', marginBottom: 12 }}
            >
              <p style={{ fontSize: 13, fontWeight: 700, color: 'rgba(255,255,255,0.5)', letterSpacing: '0.06em', textTransform: 'uppercase', margin: '0 0 16px' }}>
                Score médio · 7 dias
              </p>

              <div style={{ display: 'flex', alignItems: 'flex-start', gap: 24 }}>
                {/* Score grande */}
                <div style={{ flex: 1 }}>
                  <div style={{ display: 'flex', alignItems: 'flex-end', gap: 14, flexWrap: 'wrap' }}>
                    <span style={{
                      fontSize: 64, fontWeight: 700, lineHeight: 1, letterSpacing: '-3px',
                      color: avgTier ? TIER_DARK[avgTier].color : MUTED,
                      fontVariantNumeric: 'tabular-nums',
                      filter: avgTier ? `drop-shadow(0 0 24px rgba(${TIER_RGB[avgTier]},0.45))` : undefined,
                    }}>
                      {stats.avgScore7d != null ? stats.avgScore7d.toFixed(1) : '—'}
                    </span>
                    {avgTier && (
                      <div style={{ paddingBottom: 9, display: 'flex', flexDirection: 'column', gap: 5 }}>
                        <div style={{ display: 'flex', alignItems: 'center', gap: 6 }}>
                          <TierBadge tier={avgTier} />
                          <TrendIcon trend={stats.trend} />
                        </div>
                        {deltaLabel && (
                          <span style={{ fontSize: 13, fontWeight: 700, color: deltaLabel.color }}>
                            {deltaLabel.text}
                          </span>
                        )}
                      </div>
                    )}
                  </div>
                </div>

                {/* Métricas secundárias — coluna direita do hero */}
                <div style={{ display: 'flex', gap: 24, alignItems: 'flex-start', paddingTop: 2, flexShrink: 0 }}>
                  {/* Calls */}
                  <div style={{ textAlign: 'center' }}>
                    <p style={{ margin: 0, fontSize: 26, fontWeight: 700, color: TEXT, lineHeight: 1, fontVariantNumeric: 'tabular-nums' }}>{stats.callCount7d}</p>
                    <p style={{ margin: '4px 0 0', fontSize: 13, color: 'rgba(255,255,255,0.45)' }}>calls · 7 dias</p>
                  </div>

                  <div style={{ width: 1, height: 40, background: 'rgba(255,255,255,0.1)', alignSelf: 'center' }} />

                  {/* % ou placeholder */}
                  {stats.callCountTotal >= 5 ? (
                    <div style={{ textAlign: 'center' }}>
                      <p style={{ margin: 0, fontSize: 26, fontWeight: 700, lineHeight: 1, fontVariantNumeric: 'tabular-nums', color: (stats.pctAbove85 ?? 0) >= 50 ? GREEN : 'rgba(255,255,255,0.6)' }}>
                        {stats.pctAbove85}%
                      </p>
                      <p style={{ margin: '4px 0 0', fontSize: 13, color: 'rgba(255,255,255,0.45)' }}>acima de 85</p>
                    </div>
                  ) : (
                    <div style={{ textAlign: 'center' }}>
                      <p style={{ margin: 0, fontSize: 15, fontWeight: 600, color: 'rgba(255,255,255,0.45)', lineHeight: 1 }}>+{pctNeeded}</p>
                      <p style={{ margin: '4px 0 0', fontSize: 12, color: 'rgba(255,255,255,0.3)', letterSpacing: '0.04em', textTransform: 'uppercase' }}>calls p/ %</p>
                    </div>
                  )}

                  {stats.bestScore != null && (
                    <>
                      <div style={{ width: 1, height: 40, background: 'rgba(255,255,255,0.1)', alignSelf: 'center' }} />
                      <div style={{ textAlign: 'center' }}>
                        <p style={{ margin: 0, fontSize: 26, fontWeight: 700, color: TEXT, lineHeight: 1, fontVariantNumeric: 'tabular-nums' }}>{stats.bestScore.toFixed(1)}</p>
                        <p style={{ margin: '4px 0 0', fontSize: 13, color: 'rgba(255,255,255,0.45)' }}>recorde</p>
                      </div>
                    </>
                  )}
                </div>
              </div>

              {/* Sparkline */}
              <div style={{ marginTop: 18, paddingTop: 14, borderTop: '1px solid rgba(255,255,255,0.06)' }}>
                {sparklineNeeded === 0
                  ? <FullWidthSparkline scores={stats.sparkline} colorRgb={avgTier ? TIER_RGB[avgTier] : '34,197,94'} />
                  : <SparklinePlaceholder needed={sparklineNeeded} />}
                {insight && (
                  <p style={{ margin: '12px 0 0', fontSize: 14, fontWeight: 600, color: insight.color, letterSpacing: '0.01em', lineHeight: 1.4 }}>
                    {insight.text}
                  </p>
                )}
              </div>
            </motion.div>

            {/* Tier progress */}
            {tierProgress && tierProgress.next && (
              <motion.div
                initial={{ opacity: 0, y: 10 }} animate={{ opacity: 1, y: 0 }}
                transition={{ duration: 0.35, delay: 0.12 }}
                style={{ ...glassCard(), padding: '12px 18px', marginBottom: 20, display: 'flex', alignItems: 'center', gap: 14 }}
              >
                <TierBadge tier={tierProgress.current as AnalysisSummary['tier']} />
                <div style={{ flex: 1 }}>
                  <div style={{ display: 'flex', justifyContent: 'space-between', marginBottom: 8 }}>
                    <span style={{ fontSize: 14, color: 'rgba(255,255,255,0.55)' }}>
                      Faltam <strong style={{ color: TEXT }}>{tierProgress.gap.toFixed(1)} pts</strong> para {tierProgress.next}
                    </span>
                    <span style={{ fontSize: 13, color: 'rgba(255,255,255,0.4)' }}>{tierProgress.pct}%</span>
                  </div>
                  <div style={{ height: 4, background: 'rgba(255,255,255,0.08)', borderRadius: 99, overflow: 'hidden' }}>
                    <motion.div
                      style={{ height: '100%', background: GREEN, borderRadius: 99 }}
                      initial={{ width: 0 }}
                      animate={{ width: `${tierProgress.pct}%` }}
                      transition={{ duration: 0.8, delay: 0.2, ease: 'easeOut' }}
                    />
                  </div>
                </div>
                <TierBadge tier={tierProgress.next as AnalysisSummary['tier']} />
              </motion.div>
            )}
            {tierProgress && !tierProgress.next && (
              <motion.div
                initial={{ opacity: 0, y: 10 }} animate={{ opacity: 1, y: 0 }}
                transition={{ duration: 0.35, delay: 0.12 }}
                style={{ ...glassCard({ background: 'rgba(34,197,94,0.06)', border: '1px solid rgba(34,197,94,0.2)' }), padding: '12px 18px', marginBottom: 20, display: 'flex', alignItems: 'center', gap: 10 }}
              >
                <TierBadge tier="Elite" />
                <span style={{ fontSize: 15, color: 'rgba(255,255,255,0.6)' }}>Você está no nível máximo. Mantenha o ritmo.</span>
              </motion.div>
            )}

            {/* ═══════════════════════════════════════════════════════
                MAGAZINE GRID — última call (esq) + histórico (dir)
            ═══════════════════════════════════════════════════════ */}
            <div style={{ display: 'grid', gridTemplateColumns: '1.15fr 1fr', gap: 14, alignItems: 'start' }}>
              <FeaturedCallCard latest={latest} avgScore7d={stats.avgScore7d} delay={0.18} />
              <HistoryPanel history={history} delay={0.22} />
            </div>

            {/* Framework breakdown */}
            <FrameworkBreakdown breakdown={frameworkBreakdown} delay={0.28} />
          </>
        )}
      </div>
    </div>
  );
}
