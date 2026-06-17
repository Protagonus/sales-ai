'use client';

import { useState } from 'react';
import { motion } from 'framer-motion';
import {
  AreaChart, Area, XAxis, YAxis, CartesianGrid, Tooltip as RechartsTip,
  ReferenceLine, ResponsiveContainer, Dot,
} from 'recharts';
import { ArrowLeft, ChevronRight } from 'lucide-react';

// ── Types ──────────────────────────────────────────────────────────────────────

export interface SDRProfileProps {
  sdr: {
    id: string;
    name: string;
    avatarColor: string;
    callCount: number;
    firstCallDate: string;
  };
  stats: {
    avgScore: number;
    tier: 'Elite' | 'Avançado' | 'Em Desenvolvimento';
    trend: 'up' | 'down' | 'stable';
    trendDelta: number;
    bestScore: number;
    worstScore: number;
    callsThisWeek: number;
  };
  recentAnalyses: {
    id: string;
    date: string;
    callType: string;
    score: number;
    tier: 'Elite' | 'Avançado' | 'Em Desenvolvimento';
    highlight: string;
  }[];
  scoreHistory: { label: string; score: number }[];
  onBack: () => void;
  onAnalysisClick: (id: string) => void;
}

// ── Design tokens ──────────────────────────────────────────────────────────────

const BG    = '#08080b';
const MUTED = '#6b6b7a';
const TEXT  = '#f5f5f7';
const GREEN = '#22c55e';
const BLUE  = '#3b82f6';
const AMBER = '#f59e0b';
const RED   = '#ef4444';

const GLASS: React.CSSProperties = {
  background: 'rgba(255,255,255,0.04)',
  backdropFilter: 'blur(20px)',
  border: '1px solid rgba(255,255,255,0.08)',
  boxShadow: '0 8px 40px rgba(0,0,0,0.55), inset 0 1px 0 rgba(255,255,255,0.07)',
};

function glassCard(extra?: string): React.CSSProperties {
  return {
    ...GLASS,
    boxShadow: `0 8px 40px rgba(0,0,0,0.55), inset 0 1px 0 rgba(255,255,255,0.07)${extra ? `, ${extra}` : ''}`,
    borderRadius: 14,
  };
}

// ── Helpers ────────────────────────────────────────────────────────────────────

function tierStyle(tier: string) {
  if (tier === 'Elite')    return { c: GREEN, bg: 'rgba(34,197,94,0.12)',  bd: 'rgba(34,197,94,0.25)',  rgba: '34,197,94'  };
  if (tier === 'Avançado') return { c: BLUE,  bg: 'rgba(59,130,246,0.12)', bd: 'rgba(59,130,246,0.25)', rgba: '59,130,246' };
  return                          { c: AMBER, bg: 'rgba(245,158,11,0.12)', bd: 'rgba(245,158,11,0.25)', rgba: '245,158,11' };
}

function initials(name: string) {
  return name.split(' ').map(n => n[0]).slice(0, 2).join('').toUpperCase();
}

function scoreColor(score: number) {
  if (score >= 85) return GREEN;
  if (score >= 70) return AMBER;
  return RED;
}

// ── Ambient background ─────────────────────────────────────────────────────────

function AmbientBg() {
  return (
    <div style={{ position: 'fixed', inset: 0, zIndex: 0, pointerEvents: 'none', overflow: 'hidden' }}>
      <div style={{
        position: 'absolute', top: -200, left: -180, width: 700, height: 700,
        background: 'radial-gradient(circle, rgba(34,197,94,0.07) 0%, transparent 55%)',
        filter: 'blur(80px)',
      }} />
      <div style={{
        position: 'absolute', bottom: -180, right: -120, width: 600, height: 600,
        background: 'radial-gradient(circle, rgba(59,130,246,0.06) 0%, transparent 55%)',
        filter: 'blur(80px)',
      }} />
    </div>
  );
}

// ── Accent line (replaces left border) ─────────────────────────────────────────

function AccentLine({ color }: { color: string }) {
  return (
    <div style={{
      height: 1,
      background: `linear-gradient(90deg, transparent 0%, ${color}55 25%, ${color}99 50%, ${color}55 75%, transparent 100%)`,
      marginBottom: 18,
    }} />
  );
}

// ── Custom tooltip ────────────────────────────────────────────────────────────

function ChartTooltip({ active, payload, label }: { active?: boolean; payload?: { value: number }[]; label?: string }) {
  if (!active || !payload?.length) return null;
  const score = payload[0].value;
  return (
    <div style={{ ...GLASS, borderRadius: 8, padding: '8px 12px', fontSize: 12 }}>
      <p style={{ margin: 0, color: MUTED }}>{label}</p>
      <p style={{ margin: '3px 0 0', fontWeight: 700, color: scoreColor(score), fontSize: 16 }}>{score.toFixed(1)}</p>
    </div>
  );
}

// ── Stat mini card ────────────────────────────────────────────────────────────

function StatCard({ label, value, color, suffix }: { label: string; value: number | string; color?: string; suffix?: string }) {
  const glowColor = color === GREEN ? 'rgba(34,197,94,0.2)' : color === RED ? 'rgba(239,68,68,0.18)' : color === AMBER ? 'rgba(245,158,11,0.18)' : undefined;
  return (
    <div style={{ ...glassCard(glowColor ? `0 0 24px ${glowColor}` : undefined), flex: 1, padding: '16px 18px' }}>
      <AccentLine color={color ?? TEXT} />
      <p style={{ margin: 0, fontSize: 13, fontWeight: 600, color: 'rgba(255,255,255,0.55)', letterSpacing: '0.06em', textTransform: 'uppercase' }}>{label}</p>
      <p style={{
        margin: '8px 0 0', fontSize: 30, fontWeight: 700, lineHeight: 1, letterSpacing: '-0.02em',
        color: color ?? TEXT,
        filter: glowColor ? `drop-shadow(0 0 10px ${glowColor})` : undefined,
      }}>
        {typeof value === 'number' ? value.toFixed(1) : value}
        {suffix && <span style={{ fontSize: 16, fontWeight: 500, color: 'rgba(255,255,255,0.5)' }}>{suffix}</span>}
      </p>
    </div>
  );
}

// ── Component ─────────────────────────────────────────────────────────────────

export function SDRProfile({ sdr, stats, recentAnalyses, scoreHistory, onBack, onAnalysisClick }: SDRProfileProps) {
  const [hoveredRow, setHoveredRow] = useState<string | null>(null);
  const ts = tierStyle(stats.tier);
  const trendIcon  = stats.trend === 'up' ? '↑' : stats.trend === 'down' ? '↓' : '→';
  const trendColor = stats.trend === 'up' ? GREEN : stats.trend === 'down' ? RED : MUTED;

  return (
    <div style={{ minHeight: '100vh', background: BG, color: TEXT, fontFamily: "'DM Sans', sans-serif", position: 'relative' }}>
      <AmbientBg />

      {/* ── Navbar ── */}
      <nav style={{
        position: 'sticky', top: 0, zIndex: 50,
        display: 'flex', alignItems: 'center', padding: '0 28px', height: 62,
        background: 'rgba(8,8,11,0.85)', backdropFilter: 'blur(20px)',
        borderBottom: '1px solid rgba(255,255,255,0.06)',
      }}>
        <button
          onClick={onBack}
          style={{ display: 'flex', alignItems: 'center', gap: 7, background: 'none', border: 'none', cursor: 'pointer', color: 'rgba(255,255,255,0.55)', fontSize: 14, padding: 0, transition: 'color 0.15s' }}
          onMouseEnter={e => (e.currentTarget.style.color = TEXT)}
          onMouseLeave={e => (e.currentTarget.style.color = MUTED)}
        >
          <ArrowLeft size={15} /> Voltar para equipe
        </button>
        <div style={{ flex: 1, display: 'flex', alignItems: 'center', justifyContent: 'center', gap: 6 }}>
          <div style={{ width: 28, height: 28, borderRadius: 6, background: GREEN, display: 'grid', placeItems: 'center', fontSize: 14, fontWeight: 700, color: '#fff' }}>S</div>
          <span style={{ fontSize: 15, fontWeight: 600, color: 'rgba(255,255,255,0.55)' }}>Sales AI</span>
        </div>
        <div style={{ minWidth: 140 }} />
      </nav>

      <div style={{ padding: '28px 28px 56px', maxWidth: 1100, margin: '0 auto', position: 'relative', zIndex: 1 }}>

        {/* ── Hero ── */}
        <motion.div
          initial={{ opacity: 0, y: 16 }}
          animate={{ opacity: 1, y: 0 }}
          transition={{ duration: 0.5, ease: 'easeOut' as const }}
          style={{
            ...glassCard(`0 0 40px rgba(${ts.rgba},0.08)`),
            padding: '30px 28px', marginBottom: 14,
            position: 'relative', overflow: 'hidden',
            display: 'flex', alignItems: 'center', gap: 24,
          }}
        >
          {/* Inner glow blobs */}
          <div style={{ position: 'absolute', top: -60, left: -60, width: 220, height: 220, borderRadius: '50%', background: `radial-gradient(circle, rgba(34,197,94,0.09) 0%, transparent 70%)`, pointerEvents: 'none' }} />
          <div style={{ position: 'absolute', bottom: -40, right: -40, width: 160, height: 160, borderRadius: '50%', background: `radial-gradient(circle, rgba(${ts.rgba},0.06) 0%, transparent 70%)`, pointerEvents: 'none' }} />

          {/* Avatar */}
          <div style={{
            width: 80, height: 80, borderRadius: '50%',
            background: sdr.avatarColor,
            display: 'grid', placeItems: 'center',
            fontSize: 28, fontWeight: 700, color: '#fff', flexShrink: 0,
            border: '2px solid rgba(255,255,255,0.12)',
            boxShadow: `0 0 28px ${sdr.avatarColor}55, 0 0 0 6px ${sdr.avatarColor}18`,
          }}>
            {initials(sdr.name)}
          </div>

          {/* Info */}
          <div style={{ flex: 1 }}>
            <h1 style={{ margin: 0, fontSize: 30, fontWeight: 700, letterSpacing: '-0.02em' }}>{sdr.name}</h1>
            <p style={{ margin: '5px 0 0', fontSize: 15, color: 'rgba(255,255,255,0.55)' }}>
              {sdr.callCount} calls analisadas · desde {sdr.firstCallDate}
            </p>
          </div>

          {/* Score */}
          <div style={{ textAlign: 'right', flexShrink: 0 }}>
            <div style={{
              fontSize: 58, fontWeight: 800, color: ts.c, lineHeight: 1, letterSpacing: '-0.04em',
              filter: `drop-shadow(0 0 18px rgba(${ts.rgba},0.45))`,
            }}>
              {stats.avgScore.toFixed(1)}
            </div>
            <div style={{ display: 'flex', alignItems: 'center', justifyContent: 'flex-end', gap: 8, marginTop: 8 }}>
              <span style={{ background: ts.bg, border: `1px solid ${ts.bd}`, borderRadius: 6, padding: '4px 12px', fontSize: 14, fontWeight: 600, color: ts.c }}>
                {stats.tier}
              </span>
              <span style={{ fontSize: 15, fontWeight: 600, color: trendColor }}>
                {trendIcon} {stats.trendDelta > 0 ? '+' : ''}{stats.trendDelta.toFixed(1)}
              </span>
            </div>
          </div>
        </motion.div>

        {/* ── Stat Row ── */}
        <motion.div
          initial={{ opacity: 0, y: 14 }}
          animate={{ opacity: 1, y: 0 }}
          transition={{ duration: 0.45, ease: 'easeOut' as const, delay: 0.1 }}
          style={{ display: 'flex', gap: 12, marginBottom: 14 }}
        >
          <StatCard label="Média Geral"    value={stats.avgScore}      color={scoreColor(stats.avgScore)} />
          <StatCard label="Melhor Score"   value={stats.bestScore}     color={GREEN} />
          <StatCard label="Pior Score"     value={stats.worstScore}    color={RED} />
          <StatCard label="Calls (semana)" value={stats.callsThisWeek} suffix=" calls" />
        </motion.div>

        {/* ── Score Evolution ── */}
        <motion.div
          initial={{ opacity: 0, y: 14 }}
          animate={{ opacity: 1, y: 0 }}
          transition={{ duration: 0.45, ease: 'easeOut' as const, delay: 0.18 }}
          style={{ ...glassCard(), padding: '20px 22px', marginBottom: 14 }}
        >
          <AccentLine color={GREEN} />
          <h2 style={{ margin: '0 0 18px', fontSize: 16, fontWeight: 600 }}>Evolução do Score</h2>
          {scoreHistory.length > 1 ? (
            <ResponsiveContainer width="100%" height={180}>
              <AreaChart data={scoreHistory} margin={{ top: 8, right: 8, bottom: 0, left: -16 }}>
                <defs>
                  <linearGradient id="scoreGrad" x1="0" y1="0" x2="0" y2="1">
                    <stop offset="5%"  stopColor={GREEN} stopOpacity={0.22} />
                    <stop offset="95%" stopColor={GREEN} stopOpacity={0} />
                  </linearGradient>
                </defs>
                <CartesianGrid strokeDasharray="3 3" stroke="rgba(255,255,255,0.04)" vertical={false} />
                <XAxis dataKey="label" tick={{ fill: 'rgba(255,255,255,0.45)', fontSize: 12 }} axisLine={false} tickLine={false} />
                <YAxis domain={[0, 100]} tick={{ fill: 'rgba(255,255,255,0.45)', fontSize: 12 }} axisLine={false} tickLine={false} ticks={[0,20,40,60,80,100]} />
                <RechartsTip content={<ChartTooltip />} />
                <ReferenceLine y={85} stroke={AMBER} strokeDasharray="4 3" strokeWidth={1.5}
                  label={{ value: 'Meta 85', position: 'right', fill: AMBER, fontSize: 12 }} />
                <Area
                  type="monotone"
                  dataKey="score"
                  stroke={GREEN}
                  strokeWidth={2}
                  fill="url(#scoreGrad)"
                  dot={<Dot r={3} fill={GREEN} stroke={BG} strokeWidth={2} />}
                  activeDot={{ r: 5, fill: GREEN, stroke: BG, strokeWidth: 2 }}
                />
              </AreaChart>
            </ResponsiveContainer>
          ) : (
            <div style={{ height: 180, display: 'flex', alignItems: 'center', justifyContent: 'center', color: 'rgba(255,255,255,0.45)', fontSize: 14 }}>
              Análises insuficientes para mostrar evolução
            </div>
          )}
        </motion.div>

        {/* ── Recent Calls (full width) ── */}
        <div>

          {/* Recent Calls */}
          <motion.div
            initial={{ opacity: 0, y: 14 }}
            animate={{ opacity: 1, y: 0 }}
            transition={{ duration: 0.45, ease: 'easeOut' as const, delay: 0.26 }}
            style={{ ...glassCard(), overflow: 'hidden' }}
          >
            <div style={{ padding: '20px 22px 0' }}>
              <AccentLine color={AMBER} />
            </div>
            <div style={{ padding: '0 22px 14px', borderBottom: '1px solid rgba(255,255,255,0.06)' }}>
              <h2 style={{ margin: 0, fontSize: 16, fontWeight: 600 }}>Calls Recentes</h2>
            </div>
            {recentAnalyses.length === 0 ? (
              <div style={{ padding: '32px 22px', textAlign: 'center', color: 'rgba(255,255,255,0.45)', fontSize: 14 }}>Nenhuma análise registrada</div>
            ) : (
              recentAnalyses.slice(0, 8).map((a, i) => {
                const ts2 = tierStyle(a.tier);
                const isHov = hoveredRow === a.id;
                return (
                  <div
                    key={a.id}
                    onMouseEnter={() => setHoveredRow(a.id)}
                    onMouseLeave={() => setHoveredRow(null)}
                    onClick={() => onAnalysisClick(a.id)}
                    style={{
                      padding: '11px 22px', cursor: 'pointer',
                      background: isHov ? 'rgba(255,255,255,0.04)' : 'transparent',
                      borderBottom: i < Math.min(recentAnalyses.length, 8) - 1 ? '1px solid rgba(255,255,255,0.05)' : 'none',
                      transition: 'background 0.15s',
                      display: 'flex', alignItems: 'center', gap: 12,
                    }}
                  >
                    <div style={{ flex: 1, minWidth: 0 }}>
                      <div style={{ display: 'flex', alignItems: 'center', gap: 7, marginBottom: 3 }}>
                        <span style={{ fontSize: 12, fontWeight: 600, background: 'rgba(255,255,255,0.07)', borderRadius: 4, padding: '2px 7px', color: 'rgba(255,255,255,0.5)' }}>
                          {a.callType}
                        </span>
                        <span style={{ fontSize: 12, color: 'rgba(255,255,255,0.45)' }}>{a.date}</span>
                      </div>
                      <p style={{ margin: 0, fontSize: 13, color: 'rgba(255,255,255,0.5)', whiteSpace: 'nowrap', overflow: 'hidden', textOverflow: 'ellipsis', fontStyle: 'italic' }}>
                        "{a.highlight}"
                      </p>
                    </div>
                    <span style={{ fontSize: 22, fontWeight: 700, color: scoreColor(a.score), flexShrink: 0, filter: `drop-shadow(0 0 6px ${scoreColor(a.score)}55)` }}>
                      {a.score.toFixed(1)}
                    </span>
                    <div style={{ flexShrink: 0, background: ts2.bg, border: `1px solid ${ts2.bd}`, borderRadius: 5, padding: '3px 8px', fontSize: 12, fontWeight: 600, color: ts2.c }}>
                      {a.tier}
                    </div>
                    <ChevronRight size={12} color={isHov ? TEXT : MUTED} style={{ flexShrink: 0, transition: 'color 0.15s' }} />
                  </div>
                );
              })
            )}
          </motion.div>
        </div>
      </div>
    </div>
  );
}
