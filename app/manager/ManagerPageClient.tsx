'use client';

import { useState, useMemo } from 'react';
import { useRouter } from 'next/navigation';
import { ManagerDashboard, SDRRankingItem, TrainingAlert } from '@/components/manager/ManagerDashboard';
import { logout } from '@/app/actions/auth';

interface RawAnalysis {
  id: string;
  userId: string;
  repName: string;
  callType: string;
  score: number;
  createdAt: string;
  fullResult: {
    framework_adherence?: {
      components?: { letter: string; name: string; score: number }[];
    } | null;
    moments?: { type: string; quote: string }[];
  };
}

interface Member {
  userId: string;
  name: string;
}

interface Props {
  currentUser: { name: string };
  workspace: { name: string };
  members: Member[];
  analyses: RawAnalysis[];
  hasPlaybook: boolean;
}

// ── Helpers ────────────────────────────────────────────────────────────────────

const AVATAR_COLORS = ['#7c3aed','#2563eb','#0891b2','#059669','#d97706','#dc2626','#be185d','#6d28d9'];

function avatarColor(userId: string) {
  const hash = userId.split('').reduce((a, c) => a + c.charCodeAt(0), 0);
  return AVATAR_COLORS[hash % AVATAR_COLORS.length];
}

function tierFromScore(score: number): 'Elite' | 'Avançado' | 'Em Desenvolvimento' {
  if (score >= 90) return 'Elite';
  if (score >= 85) return 'Avançado';
  return 'Em Desenvolvimento';
}

function calcTrend(scores: number[]): 'up' | 'down' | 'stable' {
  if (scores.length < 2) return 'stable';
  const half   = Math.ceil(scores.length / 2);
  const recent = scores.slice(0, half);
  const older  = scores.slice(half);
  const avgR   = recent.reduce((a, b) => a + b, 0) / recent.length;
  const avgO   = older.reduce((a, b) => a + b, 0) / older.length;
  if (avgR - avgO > 0.3) return 'up';
  if (avgO - avgR > 0.3) return 'down';
  return 'stable';
}

function relativeDate(iso: string) {
  const diff = Date.now() - new Date(iso).getTime();
  const days = Math.floor(diff / 86400000);
  if (days === 0) return 'hoje';
  if (days === 1) return 'ontem';
  if (days < 7)  return `${days}d atrás`;
  if (days < 30) return `${Math.floor(days / 7)}sem atrás`;
  return `${Math.floor(days / 30)}m atrás`;
}

function periodCutoff(period: '7d' | '30d' | 'all'): string | null {
  if (period === 'all') return null;
  const days = period === '7d' ? 7 : 30;
  return new Date(Date.now() - days * 86400000).toISOString();
}

// ── Component ──────────────────────────────────────────────────────────────────

export function ManagerPageClient({ currentUser, workspace, members, analyses, hasPlaybook }: Props) {
  const router = useRouter();
  const [period, setPeriod] = useState<'7d' | '30d' | 'all'>('7d');

  const { kpis, tierDistribution, ranking, trainingAlerts } = useMemo(() => {
    const cutoff = periodCutoff(period);
    const filtered = cutoff ? analyses.filter(a => a.createdAt >= cutoff) : analyses;

    // Per-SDR data
    type SDRData = { name: string; userId: string; scores: number[]; lastCallAt: string };
    const sdrMap = new Map<string, SDRData>();

    members.forEach(m => {
      sdrMap.set(m.userId, { name: m.name, userId: m.userId, scores: [], lastCallAt: '' });
    });

    filtered.forEach(a => {
      const entry = sdrMap.get(a.userId);
      if (!entry) return;
      entry.scores.push(a.score);
      if (!entry.lastCallAt || a.createdAt > entry.lastCallAt) entry.lastCallAt = a.createdAt;
    });

    // Ranking
    const rankingItems: SDRRankingItem[] = [];
    sdrMap.forEach((sdr) => {
      if (sdr.scores.length === 0) return;
      const sorted = [...sdr.scores].sort((a, b) => b - a);
      const avg = sdr.scores.reduce((s, v) => s + v, 0) / sdr.scores.length;
      rankingItems.push({
        id:           sdr.userId,
        name:         sdr.name,
        avatarColor:  avatarColor(sdr.userId),
        avgScore:     Math.round(avg * 10) / 10,
        tier:         tierFromScore(avg),
        trend:        calcTrend(sdr.scores),
        lastCallDate: sdr.lastCallAt ? relativeDate(sdr.lastCallAt) : '—',
        recentScores: sdr.scores.slice(-5),
        callCount:    sdr.scores.length,
      });
      void sorted; // avoid unused var
    });
    rankingItems.sort((a, b) => b.avgScore - a.avgScore);

    // KPIs
    const allScores = rankingItems.map(r => r.avgScore);
    const teamAvg = allScores.length > 0 ? allScores.reduce((s, v) => s + v, 0) / allScores.length : 0;
    const topPerformer = rankingItems[0] ?? { name: '—', avgScore: 0, trend: 'stable' as const };

    // Previous period for delta
    const prevCutoff = period === 'all' ? null
      : new Date(Date.now() - (period === '7d' ? 14 : 60) * 86400000).toISOString();
    const prevCurrent = periodCutoff(period);
    const prevFiltered = prevCutoff && prevCurrent
      ? analyses.filter(a => a.createdAt >= prevCutoff && a.createdAt < prevCurrent)
      : [];
    const prevAvg = prevFiltered.length > 0
      ? prevFiltered.reduce((s, a) => s + a.score, 0) / prevFiltered.length
      : teamAvg;

    // Tier distribution
    const td = { elite: 0, avancado: 0, emDesenvolvimento: 0 };
    rankingItems.forEach(r => {
      if (r.tier === 'Elite')            td.elite++;
      else if (r.tier === 'Avançado')    td.avancado++;
      else                               td.emDesenvolvimento++;
    });

    // Training alerts: SDRs with avg < 85 AND SPICED component < 60
    const alerts: TrainingAlert[] = [];
    sdrMap.forEach((sdr) => {
      if (sdr.scores.length === 0) return;
      const avg = sdr.scores.reduce((s, v) => s + v, 0) / sdr.scores.length;
      if (avg >= 85) return;

      // Aggregate SPICED gaps from full_result
      const sdrAnalyses = filtered.filter(a => a.userId === sdr.userId);
      const componentMap = new Map<string, number[]>();
      sdrAnalyses.forEach(a => {
        const comps = a.fullResult?.framework_adherence?.components ?? [];
        comps.forEach(c => {
          if (!componentMap.has(c.letter)) componentMap.set(c.letter, []);
          componentMap.get(c.letter)!.push(c.score);
        });
      });

      const gaps: { component: string; score: number }[] = [];
      componentMap.forEach((scores, letter) => {
        const avgComp = scores.reduce((s, v) => s + v, 0) / scores.length;
        if (avgComp < 6.0) gaps.push({ component: letter, score: Math.round(avgComp * 10) / 10 });
      });

      alerts.push({
        sdrId:      sdr.userId,
        sdrName:    sdr.name,
        avatarColor: avatarColor(sdr.userId),
        avgScore:   Math.round(avg * 10) / 10,
        gaps:       gaps.sort((a, b) => a.score - b.score),
      });
    });
    alerts.sort((a, b) => a.avgScore - b.avgScore);

    const callsDelta = prevFiltered.length > 0
      ? Math.round(((filtered.length - prevFiltered.length) / prevFiltered.length) * 100)
      : 0;

    return {
      kpis: {
        teamAvgScore:       Math.round(teamAvg * 10) / 10,
        teamAvgTrend:       teamAvg >= prevAvg + 0.3 ? 'up' as const : teamAvg <= prevAvg - 0.3 ? 'down' as const : 'stable' as const,
        teamAvgDelta:       Math.round((teamAvg - prevAvg) * 10) / 10,
        callsTotal:         filtered.length,
        callsDelta,
        sdrsAboveThreshold: rankingItems.filter(r => r.avgScore >= 85).length,
        sdrsTotal:          rankingItems.length,
        topPerformer:       { name: topPerformer.name, score: topPerformer.avgScore, trend: topPerformer.trend },
      },
      tierDistribution: td,
      ranking:          rankingItems,
      trainingAlerts:   alerts,
    };
  }, [period, analyses, members]);

  return (
    <ManagerDashboard
      user={currentUser}
      workspace={workspace}
      period={period}
      onPeriodChange={setPeriod}
      kpis={kpis}
      tierDistribution={tierDistribution}
      ranking={ranking}
      trainingAlerts={trainingAlerts}
      hasPlaybook={hasPlaybook}
      onSDRClick={(id) => router.push(`/manager/sdr/${id}`)}
      onLogout={async () => { await logout(); }}
    />
  );
}
