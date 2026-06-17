'use client';

import { useState, useEffect } from 'react';
import { motion } from 'framer-motion';
import {
  BarChart, Bar, LineChart, Line, PieChart, Pie, Cell,
  ResponsiveContainer, Tooltip as RechartsTip,
} from 'recharts';
import { LogOut, ChevronRight, AlertTriangle } from 'lucide-react';
import { ManagerDashboardProps } from '@/components/manager/ManagerDashboard';

// ── Tokens ─────────────────────────────────────────────────────────────────────

const TEXT   = 'rgba(255,255,255,0.95)';
const MUTED  = 'rgba(255,255,255,0.45)';
const GREEN  = '#4ade80';
const BLUE   = '#60a5fa';
const AMBER  = '#fbbf24';
const RED    = '#f87171';

// Glass layers — precisa de opacidade suficiente para o efeito ser visível
const GLASS_BASE: React.CSSProperties = {
  background: 'rgba(255,255,255,0.07)',
  backdropFilter: 'blur(48px) saturate(2.5) brightness(1.1)',
  WebkitBackdropFilter: 'blur(48px) saturate(2.5) brightness(1.1)',
  border: '1px solid rgba(255,255,255,0.18)',
  boxShadow: '0 8px 40px rgba(0,0,0,0.4), inset 0 1.5px 0 rgba(255,255,255,0.22), inset 0 -1px 0 rgba(255,255,255,0.04)',
  borderRadius: 22,
};

const GLASS_INNER: React.CSSProperties = {
  background: 'rgba(255,255,255,0.08)',
  backdropFilter: 'blur(20px) saturate(2)',
  WebkitBackdropFilter: 'blur(20px) saturate(2)',
  border: '1px solid rgba(255,255,255,0.14)',
  boxShadow: 'inset 0 1px 0 rgba(255,255,255,0.22)',
  borderRadius: 14,
};

function glass(extra?: Partial<React.CSSProperties>): React.CSSProperties {
  return { ...GLASS_BASE, ...extra };
}
function glassInner(extra?: Partial<React.CSSProperties>): React.CSSProperties {
  return { ...GLASS_INNER, ...extra };
}

// ── Helpers ────────────────────────────────────────────────────────────────────

function tierStyle(tier: string) {
  if (tier === 'Elite')    return { c: GREEN, bg: 'rgba(74,222,128,0.15)',  bd: 'rgba(74,222,128,0.3)',  rgba: '74,222,128'   };
  if (tier === 'Avançado') return { c: BLUE,  bg: 'rgba(96,165,250,0.15)', bd: 'rgba(96,165,250,0.3)',  rgba: '96,165,250'   };
  return                          { c: AMBER, bg: 'rgba(251,191,36,0.15)', bd: 'rgba(251,191,36,0.3)',  rgba: '251,191,36'   };
}

function initials(name: string) {
  return name.split(' ').map(n => n[0]).slice(0, 2).join('').toUpperCase();
}

function rankColor(i: number) {
  if (i === 0) return '#fbbf24';
  if (i === 1) return 'rgba(255,255,255,0.6)';
  if (i === 2) return '#fb923c';
  return MUTED;
}

function seedSparkline(base: number): { v: number }[] {
  return [0.2, -0.4, 0.6, -0.2, 0.8, -0.3, 0.5]
    .map(o => ({ v: Math.max(1, Math.min(10, +(base + o).toFixed(1))) }));
}

// ── Scene background — vivid enough to make glass effect visible ───────────────

function SceneBg() {
  return (
    <div style={{
      position: 'fixed', inset: 0, zIndex: 0, pointerEvents: 'none', overflow: 'hidden',
      background: 'linear-gradient(145deg, #060d1a 0%, #0a1020 50%, #070e1c 100%)',
    }}>
      {/* PRIMARY blobs — cores fortes e visíveis */}
      <div style={{
        position: 'absolute', top: -120, left: -80, width: 680, height: 680,
        background: 'radial-gradient(circle, rgba(59,130,246,0.55) 0%, rgba(99,102,241,0.25) 40%, transparent 65%)',
        filter: 'blur(70px)',
      }} />
      <div style={{
        position: 'absolute', bottom: -100, right: -60, width: 620, height: 620,
        background: 'radial-gradient(circle, rgba(34,197,94,0.5) 0%, rgba(16,185,129,0.2) 40%, transparent 65%)',
        filter: 'blur(65px)',
      }} />
      <div style={{
        position: 'absolute', top: '30%', right: '8%', width: 480, height: 480,
        background: 'radial-gradient(circle, rgba(168,85,247,0.45) 0%, rgba(139,92,246,0.18) 40%, transparent 65%)',
        filter: 'blur(60px)',
      }} />
      <div style={{
        position: 'absolute', bottom: '20%', left: '18%', width: 400, height: 400,
        background: 'radial-gradient(circle, rgba(251,191,36,0.35) 0%, rgba(245,158,11,0.12) 45%, transparent 65%)',
        filter: 'blur(55px)',
      }} />
      {/* ACCENT spots — pequenos e mais definidos para mostrar no blur */}
      <div style={{
        position: 'absolute', top: '12%', left: '35%', width: 220, height: 220,
        background: 'radial-gradient(circle, rgba(14,165,233,0.6) 0%, transparent 60%)',
        filter: 'blur(40px)',
      }} />
      <div style={{
        position: 'absolute', bottom: '35%', right: '28%', width: 180, height: 180,
        background: 'radial-gradient(circle, rgba(236,72,153,0.5) 0%, transparent 60%)',
        filter: 'blur(35px)',
      }} />
      <div style={{
        position: 'absolute', top: '65%', left: '5%', width: 200, height: 200,
        background: 'radial-gradient(circle, rgba(52,211,153,0.45) 0%, transparent 60%)',
        filter: 'blur(38px)',
      }} />

      {/* Dot grid — cria textura visível atrás do vidro */}
      <div style={{
        position: 'absolute', inset: 0,
        backgroundImage: 'radial-gradient(circle, rgba(255,255,255,0.18) 1px, transparent 1px)',
        backgroundSize: '32px 32px',
        maskImage: 'radial-gradient(ellipse 80% 80% at 50% 50%, black 40%, transparent 100%)',
        WebkitMaskImage: 'radial-gradient(ellipse 80% 80% at 50% 50%, black 40%, transparent 100%)',
      }} />

      {/* Diagonal light streaks */}
      <div style={{
        position: 'absolute', top: '-10%', left: '15%', width: 2, height: '130%',
        background: 'linear-gradient(180deg, transparent 0%, rgba(99,102,241,0.25) 30%, rgba(59,130,246,0.15) 60%, transparent 100%)',
        transform: 'rotate(15deg)',
        filter: 'blur(6px)',
      }} />
      <div style={{
        position: 'absolute', top: '-10%', left: '52%', width: 1, height: '130%',
        background: 'linear-gradient(180deg, transparent 0%, rgba(34,197,94,0.2) 40%, transparent 100%)',
        transform: 'rotate(-8deg)',
        filter: 'blur(4px)',
      }} />
    </div>
  );
}

// ── Tooltip ───────────────────────────────────────────────────────────────────

function SparkTip({ active, payload }: { active?: boolean; payload?: { value: number }[] }) {
  if (!active || !payload?.length) return null;
  return (
    <div style={{ ...glassInner(), padding: '4px 9px', fontSize: 11, color: TEXT }}>
      {payload[0].value}
    </div>
  );
}

// ── CountUp ───────────────────────────────────────────────────────────────────

function CountUp({ target, dec = 0 }: { target: number; dec?: number }) {
  const [v, setV] = useState(0);
  useEffect(() => {
    let i = 0; const steps = 32;
    const t = setInterval(() => {
      i++; setV(+(target * Math.min(i / steps, 1)).toFixed(dec));
      if (i >= steps) clearInterval(t);
    }, 14);
    return () => clearInterval(t);
  }, [target, dec]);
  return <>{v.toFixed(dec)}</>;
}

// ── Mini sparkline (ranking) ──────────────────────────────────────────────────

function MiniLine({ scores, color }: { scores: number[]; color: string }) {
  return (
    <div style={{ width: 72, height: 26, flexShrink: 0 }}>
      <ResponsiveContainer width="100%" height={26}>
        <LineChart data={scores.map(v => ({ v }))} margin={{ top: 2, bottom: 2, left: 0, right: 0 }}>
          <Line type="monotone" dataKey="v" stroke={color} strokeWidth={1.5} dot={false} />
        </LineChart>
      </ResponsiveContainer>
    </div>
  );
}

// ── Main component ─────────────────────────────────────────────────────────────

export function ManagerDashboardLight({
  user, workspace, period, onPeriodChange,
  kpis, tierDistribution, ranking, trainingAlerts,
  onSDRClick, onLogout,
}: ManagerDashboardProps) {
  const [hoveredRow, setHoveredRow] = useState<string | null>(null);

  const spark7     = seedSparkline(kpis.teamAvgScore);
  const sparkCalls = seedSparkline((kpis.callsTotal / 10) % 10);
  const totalSDRs  = tierDistribution.elite + tierDistribution.avancado + tierDistribution.emDesenvolvimento;
  const abovePct   = kpis.sdrsTotal > 0 ? Math.round((kpis.sdrsAboveThreshold / kpis.sdrsTotal) * 100) : 0;

  const donut = [
    { name: 'Elite',            value: tierDistribution.elite,            color: GREEN },
    { name: 'Avançado',         value: tierDistribution.avancado,         color: BLUE  },
    { name: 'Em Desenvolvimento', value: tierDistribution.emDesenvolvimento, color: AMBER },
  ];

  const trendIcon  = (t: string) => t === 'up' ? '↑' : t === 'down' ? '↓' : '→';
  const trendColor = (t: string) => t === 'up' ? GREEN : t === 'down' ? RED : MUTED;

  return (
    <div style={{ minHeight: '100vh', color: TEXT, fontFamily: "'DM Sans', sans-serif", position: 'relative', overflowX: 'hidden' }}>
      <SceneBg />

      {/* ── Navbar ── */}
      <nav style={{
        position: 'sticky', top: 0, zIndex: 50,
        display: 'flex', alignItems: 'center', padding: '0 28px', height: 58,
        background: 'rgba(15,22,35,0.7)',
        backdropFilter: 'blur(40px) saturate(2)',
        WebkitBackdropFilter: 'blur(40px) saturate(2)',
        borderBottom: '1px solid rgba(255,255,255,0.08)',
        boxShadow: '0 1px 0 rgba(255,255,255,0.04)',
      }}>
        <div style={{ display: 'flex', alignItems: 'center', gap: 8 }}>
          <div style={{
            width: 28, height: 28, borderRadius: 9, background: 'linear-gradient(135deg, #4ade80, #22c55e)',
            display: 'grid', placeItems: 'center', fontSize: 13, fontWeight: 800, color: '#fff',
            boxShadow: '0 0 16px rgba(74,222,128,0.45)',
          }}>S</div>
          <span style={{ fontSize: 14, fontWeight: 700, color: TEXT }}>Sales AI</span>
        </div>

        <div style={{ flex: 1, display: 'flex', justifyContent: 'center' }}>
          <span style={{ fontSize: 13, fontWeight: 500, color: MUTED }}>{workspace.name}</span>
        </div>

        <div style={{ display: 'flex', alignItems: 'center', gap: 10 }}>
          {/* Period pills */}
          <div style={{
            display: 'flex', alignItems: 'center',
            ...glassInner({ borderRadius: 12, padding: '3px' }),
          }}>
            {(['7d', '30d', 'all'] as const).map(p => (
              <button key={p} onClick={() => onPeriodChange(p)} style={{
                border: 'none', cursor: 'pointer', fontSize: 12, fontWeight: 600,
                padding: '4px 13px', borderRadius: 9, transition: 'all 0.18s',
                background: period === p ? 'rgba(255,255,255,0.14)' : 'transparent',
                color: period === p ? TEXT : MUTED,
                boxShadow: period === p ? 'inset 0 1px 0 rgba(255,255,255,0.2), 0 2px 8px rgba(0,0,0,0.3)' : 'none',
              }}>
                {p === 'all' ? 'Tudo' : p}
              </button>
            ))}
          </div>
          <button onClick={onLogout} style={{
            display: 'flex', alignItems: 'center', gap: 5,
            ...glassInner({ borderRadius: 9, padding: '6px 13px' }),
            border: '1px solid rgba(255,255,255,0.1)',
            cursor: 'pointer', fontSize: 12, fontWeight: 600, color: MUTED, transition: 'color 0.15s',
          }}
            onMouseEnter={e => (e.currentTarget.style.color = TEXT)}
            onMouseLeave={e => (e.currentTarget.style.color = MUTED)}
          >
            <LogOut size={13} /> Sair
          </button>
        </div>
      </nav>

      <div style={{ padding: '24px 24px 60px', maxWidth: 1320, margin: '0 auto', position: 'relative', zIndex: 1 }}>

        {/* ── ROW 1: KPIs ── */}
        <div style={{ display: 'grid', gridTemplateColumns: 'repeat(4,1fr)', gap: 12, marginBottom: 12 }}>

          {/* KPI: Score Médio */}
          <motion.div initial={{ opacity: 0, y: 20 }} animate={{ opacity: 1, y: 0 }} transition={{ duration: 0.5, ease: 'easeOut' as const, delay: 0 }}
            style={glass({ padding: '22px 22px 16px' })}>
            <p style={{ margin: '0 0 12px', fontSize: 10, fontWeight: 700, color: MUTED, letterSpacing: '0.08em', textTransform: 'uppercase' }}>Score Médio</p>
            <div style={{ display: 'flex', alignItems: 'baseline', gap: 8, marginBottom: 14 }}>
              <span style={{ fontSize: 42, fontWeight: 800, letterSpacing: '-0.04em', color: TEXT, filter: 'drop-shadow(0 0 16px rgba(74,222,128,0.5))' }}>
                <CountUp target={kpis.teamAvgScore} dec={1} />
              </span>
              <span style={{
                fontSize: 12, fontWeight: 700, padding: '2px 8px', borderRadius: 7,
                color: trendColor(kpis.teamAvgTrend),
                background: kpis.teamAvgTrend === 'up' ? 'rgba(74,222,128,0.15)' : 'rgba(248,113,113,0.15)',
                border: `1px solid ${kpis.teamAvgTrend === 'up' ? 'rgba(74,222,128,0.3)' : 'rgba(248,113,113,0.3)'}`,
              }}>
                {trendIcon(kpis.teamAvgTrend)} {kpis.teamAvgDelta > 0 ? '+' : ''}{kpis.teamAvgDelta.toFixed(1)}
              </span>
            </div>
            {/* Sparkline */}
            <div style={{ ...glassInner({ borderRadius: 10, padding: '6px 6px 2px' }) }}>
              <ResponsiveContainer width="100%" height={34}>
                <BarChart data={spark7} barSize={6} margin={{ top: 0, bottom: 0, left: 0, right: 0 }}>
                  <RechartsTip content={<SparkTip />} cursor={false} />
                  <Bar dataKey="v" radius={[3, 3, 0, 0]}>
                    {spark7.map((_, i) => (
                      <Cell key={i} fill={i === spark7.length - 1 ? GREEN : 'rgba(74,222,128,0.28)'} />
                    ))}
                  </Bar>
                </BarChart>
              </ResponsiveContainer>
            </div>
          </motion.div>

          {/* KPI: Calls */}
          <motion.div initial={{ opacity: 0, y: 20 }} animate={{ opacity: 1, y: 0 }} transition={{ duration: 0.5, ease: 'easeOut' as const, delay: 0.06 }}
            style={glass({ padding: '22px 22px 16px' })}>
            <p style={{ margin: '0 0 12px', fontSize: 10, fontWeight: 700, color: MUTED, letterSpacing: '0.08em', textTransform: 'uppercase' }}>Calls Analisadas</p>
            <div style={{ display: 'flex', alignItems: 'baseline', gap: 8, marginBottom: 14 }}>
              <span style={{ fontSize: 42, fontWeight: 800, letterSpacing: '-0.04em', color: TEXT }}>
                <CountUp target={kpis.callsTotal} />
              </span>
              <span style={{
                fontSize: 12, fontWeight: 700, padding: '2px 8px', borderRadius: 7,
                color: kpis.callsDelta >= 0 ? GREEN : RED,
                background: kpis.callsDelta >= 0 ? 'rgba(74,222,128,0.15)' : 'rgba(248,113,113,0.15)',
                border: `1px solid ${kpis.callsDelta >= 0 ? 'rgba(74,222,128,0.3)' : 'rgba(248,113,113,0.3)'}`,
              }}>
                {kpis.callsDelta >= 0 ? '↑' : '↓'} {Math.abs(kpis.callsDelta)}%
              </span>
            </div>
            <div style={{ ...glassInner({ borderRadius: 10, padding: '6px 6px 2px' }) }}>
              <ResponsiveContainer width="100%" height={34}>
                <BarChart data={sparkCalls} barSize={6} margin={{ top: 0, bottom: 0, left: 0, right: 0 }}>
                  <RechartsTip content={<SparkTip />} cursor={false} />
                  <Bar dataKey="v" radius={[3, 3, 0, 0]}>
                    {sparkCalls.map((_, i) => (
                      <Cell key={i} fill={i === sparkCalls.length - 1 ? BLUE : 'rgba(96,165,250,0.28)'} />
                    ))}
                  </Bar>
                </BarChart>
              </ResponsiveContainer>
            </div>
          </motion.div>

          {/* KPI: Acima 85 */}
          <motion.div initial={{ opacity: 0, y: 20 }} animate={{ opacity: 1, y: 0 }} transition={{ duration: 0.5, ease: 'easeOut' as const, delay: 0.12 }}
            style={glass({ padding: '22px 22px 20px' })}>
            <p style={{ margin: '0 0 12px', fontSize: 10, fontWeight: 700, color: MUTED, letterSpacing: '0.08em', textTransform: 'uppercase' }}>Acima de 85</p>
            <div style={{ display: 'flex', alignItems: 'baseline', gap: 6, marginBottom: 16 }}>
              <span style={{ fontSize: 42, fontWeight: 800, letterSpacing: '-0.04em', color: TEXT }}>
                <CountUp target={kpis.sdrsAboveThreshold} />
              </span>
              <span style={{ fontSize: 16, color: MUTED, fontWeight: 500 }}>/ {kpis.sdrsTotal}</span>
            </div>
            {/* Progress bar with glass track */}
            <div style={{ ...glassInner({ borderRadius: 99, height: 6, padding: 0, overflow: 'hidden' }) }}>
              <motion.div
                initial={{ width: 0 }}
                animate={{ width: `${abovePct}%` }}
                transition={{ duration: 1.1, ease: 'easeOut' as const, delay: 0.4 }}
                style={{ height: '100%', borderRadius: 99, background: `linear-gradient(90deg, ${AMBER}, ${GREEN})`, boxShadow: `0 0 10px rgba(74,222,128,0.5)` }}
              />
            </div>
            <p style={{ margin: '7px 0 0', fontSize: 11, color: MUTED }}>{abovePct}% da equipe acima da meta</p>
          </motion.div>

          {/* KPI: Destaque */}
          <motion.div initial={{ opacity: 0, y: 20 }} animate={{ opacity: 1, y: 0 }} transition={{ duration: 0.5, ease: 'easeOut' as const, delay: 0.18 }}
            style={glass({ padding: '22px 22px 20px', border: '1px solid rgba(74,222,128,0.2)', boxShadow: '0 8px 40px rgba(0,0,0,0.35), 0 0 40px rgba(74,222,128,0.06), inset 0 1px 0 rgba(255,255,255,0.15)' })}>
            <p style={{ margin: '0 0 14px', fontSize: 10, fontWeight: 700, color: MUTED, letterSpacing: '0.08em', textTransform: 'uppercase' }}>Destaque da Semana</p>
            <div style={{ display: 'flex', alignItems: 'center', gap: 13 }}>
              <div style={{
                width: 50, height: 50, borderRadius: '50%',
                background: 'linear-gradient(135deg, rgba(74,222,128,0.4), rgba(74,222,128,0.15))',
                border: '1px solid rgba(74,222,128,0.35)',
                display: 'grid', placeItems: 'center', fontSize: 17, fontWeight: 700, color: TEXT, flexShrink: 0,
                boxShadow: '0 0 24px rgba(74,222,128,0.3), inset 0 1px 0 rgba(255,255,255,0.25)',
              }}>
                {initials(kpis.topPerformer.name)}
              </div>
              <div>
                <p style={{ margin: 0, fontSize: 14, fontWeight: 700, color: TEXT }}>{kpis.topPerformer.name}</p>
                <div style={{ display: 'flex', alignItems: 'center', gap: 7, marginTop: 5 }}>
                  <span style={{ fontSize: 24, fontWeight: 800, color: GREEN, filter: 'drop-shadow(0 0 10px rgba(74,222,128,0.6))' }}>
                    {kpis.topPerformer.score.toFixed(1)}
                  </span>
                  <span style={{ background: 'rgba(74,222,128,0.15)', border: '1px solid rgba(74,222,128,0.3)', borderRadius: 7, padding: '2px 8px', fontSize: 10, fontWeight: 700, color: GREEN }}>
                    Elite
                  </span>
                </div>
              </div>
            </div>
          </motion.div>
        </div>

        {/* ── ROW 2: Ranking + Tiers ── */}
        <div style={{ display: 'grid', gridTemplateColumns: '1.55fr 1fr', gap: 12, marginBottom: 12 }}>

          {/* Ranking */}
          <motion.div initial={{ opacity: 0, y: 16 }} animate={{ opacity: 1, y: 0 }} transition={{ duration: 0.5, ease: 'easeOut' as const, delay: 0.22 }}
            style={glass({ overflow: 'hidden' })}>
            <div style={{ padding: '20px 22px 14px', borderBottom: '1px solid rgba(255,255,255,0.07)' }}>
              <div style={{ display: 'flex', alignItems: 'center', justifyContent: 'space-between' }}>
                <h2 style={{ margin: 0, fontSize: 15, fontWeight: 700, color: TEXT }}>Ranking da Equipe</h2>
                <span style={{ ...glassInner({ borderRadius: 99, padding: '2px 10px' }), fontSize: 11, fontWeight: 600, color: MUTED }}>{ranking.length} SDRs</span>
              </div>
            </div>

            {ranking.map((sdr, i) => {
              const ts    = tierStyle(sdr.tier);
              const isHov = hoveredRow === sdr.id;
              return (
                <motion.div key={sdr.id}
                  initial={{ opacity: 0, x: -14 }}
                  animate={{ opacity: 1, x: 0 }}
                  transition={{ duration: 0.38, ease: 'easeOut' as const, delay: 0.28 + i * 0.05 }}
                  onMouseEnter={() => setHoveredRow(sdr.id)}
                  onMouseLeave={() => setHoveredRow(null)}
                  onClick={() => onSDRClick(sdr.id)}
                  style={{
                    display: 'flex', alignItems: 'center', gap: 12,
                    padding: '10px 22px',
                    background: isHov ? 'rgba(255,255,255,0.06)' : 'transparent',
                    borderBottom: i < ranking.length - 1 ? '1px solid rgba(255,255,255,0.05)' : 'none',
                    cursor: 'pointer', transition: 'all 0.15s',
                    transform: isHov ? 'translateX(4px)' : 'none',
                  }}
                >
                  <span style={{ width: 18, fontSize: 12, fontWeight: 800, color: rankColor(i), flexShrink: 0, textAlign: 'center' }}>{i + 1}</span>

                  {/* Avatar */}
                  <div style={{
                    width: 36, height: 36, borderRadius: '50%', flexShrink: 0,
                    background: `linear-gradient(135deg, ${sdr.avatarColor}cc, ${sdr.avatarColor}66)`,
                    border: `1px solid ${sdr.avatarColor}55`,
                    display: 'grid', placeItems: 'center', fontSize: 12, fontWeight: 700, color: '#fff',
                    boxShadow: `0 0 14px ${sdr.avatarColor}44, inset 0 1px 0 rgba(255,255,255,0.25)`,
                  }}>
                    {initials(sdr.name)}
                  </div>

                  <div style={{ flex: 1, minWidth: 0 }}>
                    <p style={{ margin: 0, fontSize: 13, fontWeight: 600, color: TEXT, whiteSpace: 'nowrap', overflow: 'hidden', textOverflow: 'ellipsis' }}>{sdr.name}</p>
                    <p style={{ margin: 0, fontSize: 11, color: MUTED }}>{sdr.callCount} calls</p>
                  </div>

                  <MiniLine scores={sdr.recentScores} color={ts.c} />

                  <span style={{ fontSize: 19, fontWeight: 800, color: ts.c, minWidth: 40, textAlign: 'right', filter: `drop-shadow(0 0 8px ${ts.c}88)` }}>
                    {sdr.avgScore.toFixed(1)}
                  </span>

                  <span style={{ ...glassInner({ borderRadius: 7, padding: '2px 8px' }), fontSize: 10, fontWeight: 700, color: ts.c, flexShrink: 0, border: `1px solid ${ts.bd}` }}>
                    {sdr.tier}
                  </span>

                  <span style={{ fontSize: 13, color: trendColor(sdr.trend), flexShrink: 0 }}>
                    {trendIcon(sdr.trend)}
                  </span>

                  <span style={{ fontSize: 11, color: MUTED, minWidth: 50, textAlign: 'right', flexShrink: 0 }}>{sdr.lastCallDate}</span>
                  <ChevronRight size={13} color={isHov ? TEXT : MUTED} style={{ flexShrink: 0, transition: 'color 0.15s' }} />
                </motion.div>
              );
            })}
          </motion.div>

          {/* Tiers */}
          <motion.div initial={{ opacity: 0, y: 16 }} animate={{ opacity: 1, y: 0 }} transition={{ duration: 0.5, ease: 'easeOut' as const, delay: 0.28 }}
            style={glass({ padding: '20px 20px 18px', display: 'flex', flexDirection: 'column' })}>
            <div style={{ display: 'flex', alignItems: 'center', justifyContent: 'space-between', marginBottom: 16 }}>
              <h2 style={{ margin: 0, fontSize: 15, fontWeight: 700, color: TEXT }}>Distribuição de Tiers</h2>
              <span style={{ ...glassInner({ borderRadius: 99, padding: '2px 10px' }), fontSize: 11, fontWeight: 600, color: MUTED }}>{totalSDRs} SDRs</span>
            </div>

            {/* Donut */}
            <div style={{ position: 'relative', height: 150, marginBottom: 14 }}>
              <ResponsiveContainer width="100%" height={150}>
                <PieChart>
                  <Pie data={donut} cx="50%" cy="50%" innerRadius={50} outerRadius={68} paddingAngle={4} dataKey="value" stroke="none">
                    {donut.map((d, i) => (
                      <Cell key={i} fill={d.color} style={{ filter: `drop-shadow(0 0 6px ${d.color}66)` }} />
                    ))}
                  </Pie>
                </PieChart>
              </ResponsiveContainer>
              <div style={{ position: 'absolute', inset: 0, display: 'grid', placeItems: 'center', pointerEvents: 'none' }}>
                <div style={{ textAlign: 'center' }}>
                  <div style={{ fontSize: 28, fontWeight: 800, color: TEXT, lineHeight: 1 }}>{totalSDRs}</div>
                  <div style={{ fontSize: 9, color: MUTED, fontWeight: 700, letterSpacing: '0.07em', textTransform: 'uppercase', marginTop: 3 }}>total</div>
                </div>
              </div>
            </div>

            {/* Stat rows */}
            <div style={{ display: 'flex', flexDirection: 'column', gap: 6, marginBottom: 12 }}>
              {donut.map(d => (
                <div key={d.name} style={{ display: 'flex', alignItems: 'center', gap: 8 }}>
                  <div style={{ width: 7, height: 7, borderRadius: '50%', background: d.color, boxShadow: `0 0 6px ${d.color}88`, flexShrink: 0 }} />
                  <span style={{ flex: 1, fontSize: 12, color: MUTED }}>{d.name}</span>
                  <span style={{ fontSize: 13, fontWeight: 700, color: TEXT }}>{d.value}</span>
                  <span style={{ fontSize: 11, color: MUTED, minWidth: 30, textAlign: 'right' }}>
                    {totalSDRs > 0 ? Math.round((d.value / totalSDRs) * 100) : 0}%
                  </span>
                </div>
              ))}
            </div>

            {/* Tier block cards — glass inside glass */}
            <div style={{ display: 'flex', flexDirection: 'column', gap: 7 }}>
              {donut.map(d => {
                const pct  = totalSDRs > 0 ? Math.round((d.value / totalSDRs) * 100) : 0;
                const rgba = d.name === 'Elite' ? '74,222,128' : d.name === 'Avançado' ? '96,165,250' : '251,191,36';
                return (
                  <div key={d.name} style={{
                    background: `rgba(${rgba},0.08)`,
                    backdropFilter: 'blur(12px)',
                    border: `1px solid rgba(${rgba},0.22)`,
                    borderRadius: 12, padding: '9px 13px',
                    display: 'flex', alignItems: 'center', justifyContent: 'space-between',
                    boxShadow: `0 0 20px rgba(${rgba},0.08), inset 0 1px 0 rgba(${rgba},0.15)`,
                  }}>
                    <div style={{ display: 'flex', alignItems: 'center', gap: 8 }}>
                      <div style={{ width: 6, height: 6, borderRadius: '50%', background: d.color, boxShadow: `0 0 8px ${d.color}` }} />
                      <span style={{ fontSize: 12, fontWeight: 600, color: d.color }}>{d.name}</span>
                    </div>
                    <div style={{ textAlign: 'right' }}>
                      <span style={{ fontSize: 22, fontWeight: 800, color: d.color, filter: `drop-shadow(0 0 8px ${d.color}66)` }}>{d.value}</span>
                      <span style={{ fontSize: 11, color: MUTED, marginLeft: 5 }}>{pct}%</span>
                    </div>
                  </div>
                );
              })}
            </div>
          </motion.div>
        </div>

        {/* ── ROW 3: Training alerts ── */}
        {trainingAlerts.length > 0 && (
          <motion.div initial={{ opacity: 0, y: 14 }} animate={{ opacity: 1, y: 0 }} transition={{ duration: 0.45, ease: 'easeOut' as const, delay: 0.38 }}>
            <div style={{ display: 'flex', alignItems: 'center', gap: 8, marginBottom: 12 }}>
              <AlertTriangle size={14} color={AMBER} />
              <span style={{ fontSize: 13, fontWeight: 700, color: TEXT }}>Atenção necessária</span>
              <span style={{
                background: 'rgba(251,191,36,0.15)', border: '1px solid rgba(251,191,36,0.3)',
                borderRadius: 99, padding: '1px 9px', fontSize: 11, fontWeight: 700, color: AMBER,
              }}>{trainingAlerts.length}</span>
            </div>

            <div style={{ display: 'flex', gap: 12, overflowX: 'auto', paddingBottom: 4 }}>
              {trainingAlerts.map((alert, i) => (
                <motion.div key={alert.sdrId}
                  initial={{ opacity: 0, scale: 0.96 }}
                  animate={{ opacity: 1, scale: 1 }}
                  transition={{ duration: 0.35, ease: 'easeOut' as const, delay: 0.42 + i * 0.07 }}
                  onClick={() => onSDRClick(alert.sdrId)}
                  style={glass({
                    padding: '18px 18px', minWidth: 250, flexShrink: 0, cursor: 'pointer',
                    border: '1px solid rgba(251,191,36,0.2)',
                    boxShadow: '0 8px 40px rgba(0,0,0,0.35), 0 0 30px rgba(251,191,36,0.08), inset 0 1px 0 rgba(255,255,255,0.15)',
                  })}
                >
                  {/* Top accent line */}
                  <div style={{ height: 1, background: 'linear-gradient(90deg, transparent, rgba(251,191,36,0.7) 50%, transparent)', marginBottom: 14 }} />

                  <div style={{ display: 'flex', alignItems: 'center', gap: 11, marginBottom: 12 }}>
                    <div style={{
                      width: 38, height: 38, borderRadius: '50%', flexShrink: 0,
                      background: `linear-gradient(135deg, ${alert.avatarColor}bb, ${alert.avatarColor}55)`,
                      border: `1px solid ${alert.avatarColor}44`,
                      display: 'grid', placeItems: 'center', fontSize: 13, fontWeight: 700, color: '#fff',
                      boxShadow: `0 0 16px ${alert.avatarColor}44, inset 0 1px 0 rgba(255,255,255,0.2)`,
                    }}>
                      {initials(alert.sdrName)}
                    </div>
                    <div>
                      <p style={{ margin: 0, fontSize: 13, fontWeight: 700, color: TEXT }}>{alert.sdrName}</p>
                      <p style={{ margin: '2px 0 0', fontSize: 12, fontWeight: 700, color: AMBER }}>
                        {alert.avgScore.toFixed(1)} <span style={{ fontWeight: 400, color: MUTED }}>média</span>
                      </p>
                    </div>
                  </div>

                  <div style={{ display: 'flex', flexWrap: 'wrap', gap: 5 }}>
                    {alert.gaps.map((g, j) => (
                      <span key={j} style={{
                        ...glassInner({ borderRadius: 6, padding: '2px 8px' }),
                        fontSize: 10, fontWeight: 700, color: RED,
                        border: '1px solid rgba(248,113,113,0.25)',
                      }}>
                        {g.component} {g.score.toFixed(1)}
                      </span>
                    ))}
                  </div>
                </motion.div>
              ))}
            </div>
          </motion.div>
        )}
      </div>
    </div>
  );
}
