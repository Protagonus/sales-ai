import { redirect } from 'next/navigation';
import { createServiceClient } from '@/lib/supabase/server';
import { WorkspaceDetailClient } from '@/components/admin/WorkspaceDetailClient';

export default async function AdminWorkspaceDetailPage({ params }: { params: Promise<{ id: string }> }) {
  const { id } = await params;
  const service = createServiceClient();

  const [wsRes, membersRes, analysesRes, cfgRes, authRes] = await Promise.all([
    service.from('workspaces').select('id, name, slug, status, created_at').eq('id', id).single(),
    service.from('workspace_members').select('user_id, role, created_at, name').eq('workspace_id', id),
    service.from('analyses').select('id, user_id, overall_score, badge, status, created_at')
      .eq('workspace_id', id).order('created_at', { ascending: false }),
    service.from('workspace_config').select('*').eq('workspace_id', id).maybeSingle(),
    service.auth.admin.listUsers({ perPage: 1000 }),
  ]);

  if (wsRes.error || !wsRes.data) redirect('/admin/workspaces');

  const authMap = new Map((authRes.data?.users ?? []).map(u => [
    u.id,
    { email: u.email ?? '', name: u.user_metadata?.name ?? u.user_metadata?.full_name ?? '' }
  ]));

  const statsMap = new Map<string, { scores: number[]; lastAt: string }>();
  (analysesRes.data ?? []).forEach(a => {
    const e = statsMap.get(a.user_id) ?? { scores: [], lastAt: '' };
    e.scores.push(Number(a.overall_score));
    if (!e.lastAt || a.created_at > e.lastAt) e.lastAt = a.created_at;
    statsMap.set(a.user_id, e);
  });

  const members = (membersRes.data ?? []).map(m => {
    const auth  = authMap.get(m.user_id);
    const stats = statsMap.get(m.user_id);
    const avg   = stats && stats.scores.length > 0
      ? Math.round((stats.scores.reduce((s, v) => s + v, 0) / stats.scores.length) * 10) / 10
      : null;
    return {
      userId: m.user_id, role: m.role,
      email:  auth?.email ?? '',
      name:   auth?.name || auth?.email?.split('@')[0] || m.name || 'Usuário',
      joinedAt:   m.created_at,
      callCount:  stats?.scores.length ?? 0,
      avgScore:   avg,
      lastCallAt: stats?.lastAt ?? null,
    };
  });

  // Daily stats (last 30 days)
  const cutoff = new Date(Date.now() - 30 * 86400000);
  const dayMap = new Map<string, number>();
  for (let i = 0; i < 30; i++) {
    const d = new Date(cutoff); d.setDate(d.getDate() + i);
    dayMap.set(d.toISOString().slice(0, 10), 0);
  }
  (analysesRes.data ?? []).forEach(a => {
    const day = a.created_at.slice(0, 10);
    if (dayMap.has(day)) dayMap.set(day, (dayMap.get(day) ?? 0) + 1);
  });
  const dailyStats = Array.from(dayMap.entries()).map(([date, count]) => ({
    date: date.slice(5), // MM-DD
    count,
  }));

  // Badge distribution
  const badgeMap = new Map<string, number>();
  (analysesRes.data ?? []).forEach(a => {
    if (a.badge) badgeMap.set(a.badge, (badgeMap.get(a.badge) ?? 0) + 1);
  });
  const badgeStats = Array.from(badgeMap.entries()).map(([badge, count]) => ({ badge, count }));

  const allScores = (analysesRes.data ?? []).map(a => Number(a.overall_score));
  const avgScore  = allScores.length > 0
    ? Math.round((allScores.reduce((s, v) => s + v, 0) / allScores.length) * 10) / 10
    : null;
  const errorCount = (analysesRes.data ?? []).filter(a => a.status === 'error').length;

  return (
    <WorkspaceDetailClient
      workspace={wsRes.data}
      members={members}
      dailyStats={dailyStats}
      badgeStats={badgeStats}
      totalAnalyses={analysesRes.data?.length ?? 0}
      avgScore={avgScore}
      errorCount={errorCount}
      config={cfgRes.data}
    />
  );
}
