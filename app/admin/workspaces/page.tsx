import { createServiceClient } from '@/lib/supabase/server';
import { WorkspaceListClient } from '@/components/admin/WorkspaceListClient';

export default async function AdminWorkspacesPage() {
  const service = createServiceClient();

  const [wsRes, membersRes, analysesRes] = await Promise.all([
    service.from('workspaces').select('id, name, slug, status, created_at, manager_name, manager_email, cpf').order('created_at', { ascending: false }),
    service.from('workspace_members').select('workspace_id'),
    service.from('analyses').select('workspace_id, created_at').order('created_at', { ascending: false }),
  ]);

  const memberCount   = new Map<string, number>();
  const analysisCount = new Map<string, number>();
  const lastActivity  = new Map<string, string>();

  (membersRes.data ?? []).forEach(m =>
    memberCount.set(m.workspace_id, (memberCount.get(m.workspace_id) ?? 0) + 1)
  );
  (analysesRes.data ?? []).forEach(a => {
    analysisCount.set(a.workspace_id, (analysisCount.get(a.workspace_id) ?? 0) + 1);
    if (!lastActivity.has(a.workspace_id)) lastActivity.set(a.workspace_id, a.created_at);
  });

  const workspaces = (wsRes.data ?? []).map(w => ({
    ...w,
    memberCount:    memberCount.get(w.id) ?? 0,
    analysisCount:  analysisCount.get(w.id) ?? 0,
    lastActivityAt: lastActivity.get(w.id) ?? null,
  }));

  return <WorkspaceListClient workspaces={workspaces} />;
}
