import { redirect } from 'next/navigation';
import { createServerClient, createServiceClient } from '@/lib/supabase/server';
import { SDRHome, AnalysisSummary, SDRStats, FrameworkLetterStat } from '@/components/sdr/SDRHome';
import { CallAnalysis } from '@/lib/types';

function tierFromScore(score: number): AnalysisSummary['tier'] {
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

export default async function HomePage() {
  const supabase = await createServerClient();
  const { data: { user } } = await supabase.auth.getUser();
  if (!user) redirect('/login');

  const service = createServiceClient();

  const { data: member } = await service
    .from('workspace_members')
    .select('workspace_id, role')
    .eq('user_id', user.id)
    .single();

  if (!member) redirect('/login');
  if (member.role === 'manager') redirect('/manager');

  const [{ data: ws }, { data: rows }] = await Promise.all([
    service.from('workspaces').select('name').eq('id', member.workspace_id).single(),
    service
      .from('analyses')
      .select('id, call_type, overall_score, badge, created_at, full_result')
      .eq('user_id', user.id)
      .order('created_at', { ascending: false })
      .limit(50),
  ]);

  const userName: string =
    user.user_metadata?.full_name ??
    user.user_metadata?.name ??
    user.email?.split('@')[0] ??
    'Vendedor';

  const analyses: AnalysisSummary[] = (rows ?? []).map((row: {
    id: string; call_type: string; overall_score: number;
    badge: string; created_at: string; full_result: unknown;
  }) => {
    const full = row.full_result as CallAnalysis;
    const highlight: string =
      full.moments?.find((m) => m.type === 'positive')?.quote ??
      full.summary?.slice(0, 160) ??
      '';
    const spiced =
      full.framework_adherence?.components?.length
        ? full.framework_adherence.components.map((c) => ({ letter: c.letter, name: c.name, score: c.score }))
        : null;
    return {
      id:               row.id,
      call_type:        row.call_type,
      overall_score:    row.overall_score,
      tier:             tierFromScore(row.overall_score),
      created_at:       row.created_at,
      highlight,
      spiced_components: spiced,
    };
  });

  // ── Framework letter aggregation (grouped by name — letters can vary across calls) ──
  const nameMap   = new Map<string, { letter: string; name: string; scores: number[]; feedbacks: string[]; melhorias: string[]; issueCount: number }>();
  const nameOrder: string[] = [];
  for (const row of rows ?? []) {
    const full = row.full_result as CallAnalysis;
    for (const comp of full.framework_adherence?.components ?? []) {
      const key = comp.name.trim().toLowerCase();
      if (!nameMap.has(key)) {
        nameMap.set(key, { letter: comp.letter, name: comp.name, scores: [], feedbacks: [], melhorias: [], issueCount: 0 });
        nameOrder.push(key);
      }
      const entry = nameMap.get(key)!;
      entry.scores.push(comp.score);
      if (comp.score < 6) entry.issueCount++;
      // Prefer behavioral diagnosis fields over generic feedback
      const negativo = comp.detalhe?.negativos?.[0]?.trim() || comp.feedback?.trim() || '';
      const melhoria = comp.detalhe?.como_melhorar?.[0]?.trim() || '';
      if (negativo) entry.feedbacks.push(negativo);
      if (melhoria) entry.melhorias.push(melhoria);
    }
  }
  const frameworkBreakdown: FrameworkLetterStat[] = nameOrder.map(key => {
    const d   = nameMap.get(key)!;
    const avg = d.scores.reduce((a, b) => a + b, 0) / d.scores.length;
    return { letter: d.letter, name: d.name, avgScore: Math.round(avg * 10) / 10, sampleCount: d.scores.length, feedbacks: d.feedbacks, melhorias: d.melhorias, issueCount: d.issueCount };
  });

  // ── Stats ─────────────────────────────────────────────────────────────────
  const now    = Date.now();
  const cut7d  = new Date(now - 7  * 86400000).toISOString();
  const cut30d = new Date(now - 30 * 86400000).toISOString();

  const recent7   = analyses.filter(a => a.created_at >= cut7d);
  const recent30  = analyses.filter(a => a.created_at >= cut30d);

  const avgScore7d = recent7.length > 0
    ? Math.round((recent7.reduce((s, a) => s + a.overall_score, 0) / recent7.length) * 10) / 10
    : null;

  const pctAbove85 = analyses.length > 0
    ? Math.round((analyses.filter(a => a.overall_score >= 85).length / analyses.length) * 100)
    : null;

  const bestScore = analyses.length > 0
    ? Math.max(...analyses.map(a => a.overall_score))
    : null;

  // Sparkline: últimos 7 scores em ordem cronológica (mais antigo → mais recente)
  const sparkline = analyses.slice(0, 7).map(a => a.overall_score).reverse();

  // Delta avg: compara 7d atual vs 7 dias anteriores
  const cut14d = new Date(now - 14 * 86400000).toISOString();
  const prev7  = analyses.filter(a => a.created_at >= cut14d && a.created_at < cut7d);
  const avgPrev7d = prev7.length > 0
    ? prev7.reduce((s, a) => s + a.overall_score, 0) / prev7.length
    : null;
  const delta7d = avgScore7d !== null && avgPrev7d !== null
    ? Math.round((avgScore7d - avgPrev7d) * 10) / 10
    : null;

  const trend = calcTrend(analyses.map(a => a.overall_score));

  const stats: SDRStats = {
    avgScore7d,
    callCount7d:  recent7.length,
    callCount30d: recent30.length,
    callCountTotal: analyses.length,
    pctAbove85,
    bestScore,
    sparkline,
    delta7d,
    trend,
  };

  return (
    <SDRHome
      user={{ name: userName, email: user.email ?? '', id: user.id }}
      wsConfig={{ workspaceName: ws?.name ?? 'Workspace' }}
      analyses={analyses}
      stats={stats}
      frameworkBreakdown={frameworkBreakdown}
    />
  );
}
