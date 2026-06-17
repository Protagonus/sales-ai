import { NextResponse } from 'next/server';
import { createServerClient, createServiceClient } from '@/lib/supabase/server';

async function guardAdmin() {
  const supabase = await createServerClient();
  const { data: { user } } = await supabase.auth.getUser();
  if (!user) return { service: null, error: NextResponse.json({ error: 'Não autenticado' }, { status: 401 }) };
  if (user.app_metadata?.is_admin !== true) return { service: null, error: NextResponse.json({ error: 'Sem permissão' }, { status: 403 }) };
  return { service: createServiceClient(), error: null };
}

export async function GET() {
  const { service, error } = await guardAdmin();
  if (error) return error;

  const [authRes, membersRes, wsRes, analysesRes] = await Promise.all([
    service!.auth.admin.listUsers({ perPage: 1000 }),
    service!.from('workspace_members').select('user_id, workspace_id, role, created_at'),
    service!.from('workspaces').select('id, name'),
    service!.from('analyses').select('user_id, created_at').order('created_at', { ascending: false }),
  ]);

  const wsMap  = new Map((wsRes.data ?? []).map(w => [w.id, w.name]));
  const memMap = new Map((membersRes.data ?? []).map(m => [m.user_id, m]));

  const lastAnalysisMap = new Map<string, string>();
  (analysesRes.data ?? []).forEach(a => {
    if (!lastAnalysisMap.has(a.user_id)) lastAnalysisMap.set(a.user_id, a.created_at);
  });

  const users = (authRes.data?.users ?? [])
    .filter(u => !u.app_metadata?.is_admin)
    .map(u => {
      const mem = memMap.get(u.id);
      return {
        id:             u.id,
        email:          u.email ?? '',
        name:           u.user_metadata?.name ?? u.user_metadata?.full_name ?? '',
        workspaceId:    mem?.workspace_id ?? null,
        workspaceName:  mem ? (wsMap.get(mem.workspace_id) ?? null) : null,
        role:           mem?.role ?? null,
        joinedAt:       mem?.created_at ?? u.created_at,
        lastAnalysisAt: lastAnalysisMap.get(u.id) ?? null,
        createdAt:      u.created_at,
      };
    });

  return NextResponse.json({ users });
}
