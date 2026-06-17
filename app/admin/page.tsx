import { createServiceClient } from '@/lib/supabase/server';
import { OverviewClient } from '@/components/admin/OverviewClient';

export default async function AdminOverviewPage() {
  const service = createServiceClient();

  const todayCutoff = new Date();
  todayCutoff.setHours(0, 0, 0, 0);
  const weekCutoff = new Date(Date.now() - 7 * 86400000).toISOString();

  const [wsRes, totalRes, errorRes, todayRes, weekRes, usersRes] = await Promise.all([
    service.from('workspaces').select('id, name, status'),
    service.from('analyses').select('id', { count: 'exact', head: true }),
    service.from('analyses').select('id', { count: 'exact', head: true }).eq('status', 'error'),
    service.from('analyses').select('id', { count: 'exact', head: true }).gte('created_at', todayCutoff.toISOString()),
    service.from('analyses').select('workspace_id').gte('created_at', weekCutoff),
    service.auth.admin.listUsers({ perPage: 1 }),
  ]);

  const { data: memberCounts } = await service.from('workspace_members').select('workspace_id');

  const wsNameMap  = new Map((wsRes.data ?? []).map(w => [w.id, w.name]));
  const memCount   = new Map<string, number>();
  (memberCounts ?? []).forEach(m => memCount.set(m.workspace_id, (memCount.get(m.workspace_id) ?? 0) + 1));

  const weekCountMap = new Map<string, number>();
  (weekRes.data ?? []).forEach(a => weekCountMap.set(a.workspace_id, (weekCountMap.get(a.workspace_id) ?? 0) + 1));

  const topWorkspaces = Array.from(weekCountMap.entries())
    .sort((a, b) => b[1] - a[1])
    .slice(0, 5)
    .map(([id, count]) => ({
      id,
      name:          wsNameMap.get(id) ?? id,
      analysisCount: count,
      memberCount:   memCount.get(id) ?? 0,
    }));

  return (
    <OverviewClient
      totalWorkspaces={wsRes.data?.length ?? 0}
      suspendedCount={(wsRes.data ?? []).filter(w => w.status === 'suspended').length}
      totalUsers={(usersRes.data as { total: number }).total ?? 0}
      totalAnalyses={totalRes.count ?? 0}
      todayAnalyses={todayRes.count ?? 0}
      errorCount={errorRes.count ?? 0}
      topWorkspaces={topWorkspaces}
      workspaceNames={Object.fromEntries(wsNameMap)}
    />
  );
}
