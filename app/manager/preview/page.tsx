'use client';

import { useState } from 'react';
import { useRouter } from 'next/navigation';
import { ManagerDashboard, ManagerDashboardProps } from '@/components/manager/ManagerDashboard';

// ── Mock helpers ───────────────────────────────────────────────────────────────

function scores7(base: number, variance: number): number[] {
  return Array.from({ length: 7 }, (_, i) => {
    const v = base + (Math.sin(i * 1.3) * variance) + (Math.random() * 0.4 - 0.2);
    return Math.max(1, Math.min(10, Math.round(v * 10) / 10));
  });
}

function last5(base: number, variance: number): number[] {
  return scores7(base, variance).slice(2);
}

// ── Mock data ──────────────────────────────────────────────────────────────────

const MOCK_RANKING: ManagerDashboardProps['ranking'] = [
  {
    id: 'sdr-1',
    name: 'Lucas Ferreira',
    avatarColor: '#7c3aed',
    avgScore: 9.2,
    tier: 'Elite',
    trend: 'up',
    lastCallDate: 'hoje',
    recentScores: [8.8, 9.0, 9.1, 9.3, 9.2],
    callCount: 34,
  },
  {
    id: 'sdr-2',
    name: 'Juliana Costa',
    avatarColor: '#0891b2',
    avgScore: 9.0,
    tier: 'Elite',
    trend: 'stable',
    lastCallDate: 'hoje',
    recentScores: [9.1, 8.9, 9.0, 9.2, 9.0],
    callCount: 28,
  },
  {
    id: 'sdr-3',
    name: 'Rafael Mendes',
    avatarColor: '#059669',
    avgScore: 8.7,
    tier: 'Avançado',
    trend: 'up',
    lastCallDate: 'ontem',
    recentScores: [8.2, 8.4, 8.5, 8.6, 8.7],
    callCount: 22,
  },
  {
    id: 'sdr-4',
    name: 'Camila Rodrigues',
    avatarColor: '#be185d',
    avgScore: 8.5,
    tier: 'Avançado',
    trend: 'up',
    lastCallDate: 'ontem',
    recentScores: [7.9, 8.1, 8.2, 8.4, 8.5],
    callCount: 19,
  },
  {
    id: 'sdr-5',
    name: 'Thiago Almeida',
    avatarColor: '#d97706',
    avgScore: 7.8,
    tier: 'Em Desenvolvimento',
    trend: 'stable',
    lastCallDate: '2d atrás',
    recentScores: [7.6, 8.0, 7.7, 7.9, 7.8],
    callCount: 16,
  },
  {
    id: 'sdr-6',
    name: 'Beatriz Lima',
    avatarColor: '#dc2626',
    avgScore: 6.9,
    tier: 'Em Desenvolvimento',
    trend: 'down',
    lastCallDate: '3d atrás',
    recentScores: [7.8, 7.5, 7.2, 7.0, 6.9],
    callCount: 11,
  },
];

const MOCK_TRAINING: ManagerDashboardProps['trainingAlerts'] = [
  {
    sdrId: 'sdr-5',
    sdrName: 'Thiago Almeida',
    avatarColor: '#d97706',
    avgScore: 7.8,
    gaps: [
      { component: 'Impacto', score: 5.2 },
      { component: 'Decisão', score: 4.8 },
    ],
  },
  {
    sdrId: 'sdr-6',
    sdrName: 'Beatriz Lima',
    avatarColor: '#dc2626',
    avgScore: 6.9,
    gaps: [
      { component: 'Contexto', score: 5.8 },
      { component: 'Impacto', score: 4.1 },
      { component: 'Engajamento', score: 3.9 },
    ],
  },
];

// ── Page ───────────────────────────────────────────────────────────────────────

export default function ManagerPreviewPage() {
  const router = useRouter();
  const [period, setPeriod] = useState<'7d' | '30d' | 'all'>('7d');

  const kpis: ManagerDashboardProps['kpis'] = {
    teamAvgScore:        8.4,
    teamAvgTrend:        'up',
    teamAvgDelta:        0.3,
    callsTotal:          period === '7d' ? 42 : period === '30d' ? 130 : 284,
    callsDelta:          period === '7d' ? 12 : period === '30d' ? 8 : 22,
    sdrsAboveThreshold:  4,
    sdrsTotal:           6,
    topPerformer:        { name: 'Lucas Ferreira', score: 9.2, trend: 'up' },
  };

  return (
    <ManagerDashboard
      user={{ name: 'Eduardo Silva' }}
      workspace={{ name: 'V4 Company — SP1' }}
      period={period}
      onPeriodChange={setPeriod}
      kpis={kpis}
      tierDistribution={{ elite: 2, avancado: 2, emDesenvolvimento: 2 }}
      ranking={MOCK_RANKING}
      trainingAlerts={MOCK_TRAINING}
      onSDRClick={(id) => router.push(`/manager/sdr/preview?sdr=${id}`)}
      onLogout={() => alert('Logout')}
    />
  );
}
