import { notFound, redirect } from 'next/navigation';
import { createServerClient, createServiceClient } from '@/lib/supabase/server';
import { SDRProfileWrapper } from './SDRProfileWrapper';

type Props = { params: Promise<{ id: string }> };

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
  const half = Math.ceil(scores.length / 2);
  const avgR = scores.slice(0, half).reduce((a, b) => a + b, 0) / half;
  const avgO = scores.slice(half).reduce((a, b) => a + b, 0) / (scores.length - half);
  if (avgR - avgO > 0.3) return 'up';
  if (avgO - avgR > 0.3) return 'down';
  return 'stable';
}

function formatDate(iso: string) {
  return new Date(iso).toLocaleDateString('pt-BR', { day: '2-digit', month: 'short' });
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

export default async function SDRProfilePage({ params }: Props) {
  const { id: sdrUserId } = await params;

  const supabase = await createServerClient();
  const { data: { user } } = await supabase.auth.getUser();
  if (!user) redirect('/login');

  const service = createServiceClient();

  // Verify manager role
  const { data: manager } = await service
    .from('workspace_members')
    .select('workspace_id, role')
    .eq('user_id', user.id)
    .single();

  if (!manager || manager.role !== 'manager') redirect('/');

  // Verify SDR belongs to same workspace
  const { data: sdrMember } = await service
    .from('workspace_members')
    .select('user_id')
    .eq('user_id', sdrUserId)
    .eq('workspace_id', manager.workspace_id)
    .single();

  if (!sdrMember) notFound();

  // Load all SDR analyses (no time limit for profile)
  const { data: analyses } = await service
    .from('analyses')
    .select('id, rep_name, call_type, overall_score, created_at, full_result')
    .eq('user_id', sdrUserId)
    .eq('workspace_id', manager.workspace_id)
    .order('created_at', { ascending: false })
    .limit(50);

  if (!analyses || analyses.length === 0) notFound();

  // Derive name and dates
  const sdrName      = analyses[0].rep_name ?? 'Vendedor';
  const firstCallDate = formatDate(analyses[analyses.length - 1].created_at);
  const scores       = analyses.map(a => Number(a.overall_score));
  const avgScore     = scores.reduce((s, v) => s + v, 0) / scores.length;
  const trend        = calcTrend(scores);
  const trendDelta   = scores.length > 1 ? Math.round((scores[0] - scores[scores.length - 1]) * 10) / 10 : 0;

  // Score history for chart (chronological order, last 20)
  const scoreHistory = [...analyses]
    .reverse()
    .slice(-20)
    .map(a => ({ label: formatDate(a.created_at), score: Number(a.overall_score) }));

  // Calls this week
  const weekCutoff     = new Date(Date.now() - 7 * 86400000).toISOString();
  const callsThisWeek  = analyses.filter(a => a.created_at >= weekCutoff).length;

  // Recent analyses list
  const recentAnalyses = analyses.slice(0, 10).map(a => {
    const full = a.full_result as { moments?: { type: string; quote: string }[]; summary?: string };
    const highlight = full?.moments?.find(m => m.type === 'positive')?.quote
      ?? full?.summary?.slice(0, 120)
      ?? '';
    const score = Number(a.overall_score);
    return {
      id:       a.id,
      date:     relativeDate(a.created_at),
      callType: a.call_type,
      score,
      tier:     tierFromScore(score),
      highlight,
    };
  });

  return (
    <SDRProfileWrapper
      sdr={{
        id:            sdrUserId,
        name:          sdrName,
        avatarColor:   avatarColor(sdrUserId),
        callCount:     analyses.length,
        firstCallDate,
      }}
      stats={{
        avgScore:      Math.round(avgScore * 10) / 10,
        tier:          tierFromScore(avgScore),
        trend,
        trendDelta,
        bestScore:     Math.max(...scores),
        worstScore:    Math.min(...scores),
        callsThisWeek,
      }}
      recentAnalyses={recentAnalyses}
      scoreHistory={scoreHistory}
    />
  );
}
