import { redirect } from 'next/navigation';
import { createServerClient, createServiceClient } from '@/lib/supabase/server';
import { TeamPageClient } from '@/components/manager/TeamPageClient';

export default async function TeamPage() {
  const supabase = await createServerClient();
  const { data: { user } } = await supabase.auth.getUser();
  if (!user) redirect('/login');

  const service = createServiceClient();

  const { data: member } = await service
    .from('workspace_members')
    .select('workspace_id, role')
    .eq('user_id', user.id)
    .single();

  if (!member || member.role !== 'manager') redirect('/');

  const { data: workspace } = await service
    .from('workspaces')
    .select('name')
    .eq('id', member.workspace_id)
    .single();

  // Todos os membros do workspace
  const { data: members } = await service
    .from('workspace_members')
    .select('user_id, role, created_at')
    .eq('workspace_id', member.workspace_id);

  // Emails via admin API
  const { data: { users: authUsers } } = await service.auth.admin.listUsers({ perPage: 1000 });
  const authMap = new Map(authUsers.map(u => [u.id, { email: u.email ?? '', name: u.user_metadata?.name ?? u.user_metadata?.full_name ?? '' }]));

  // Todas as análises do workspace (sem filtro de período)
  const { data: analyses } = await service
    .from('analyses')
    .select('user_id, rep_name, overall_score, created_at')
    .eq('workspace_id', member.workspace_id)
    .order('created_at', { ascending: false });

  // Agrega stats por membro
  const statsMap = new Map<string, { repName: string; scores: number[]; lastAt: string }>();
  (analyses ?? []).forEach(a => {
    const entry = statsMap.get(a.user_id) ?? { repName: '', scores: [], lastAt: '' };
    if (!entry.repName && a.rep_name) entry.repName = a.rep_name;
    entry.scores.push(Number(a.overall_score));
    if (!entry.lastAt || a.created_at > entry.lastAt) entry.lastAt = a.created_at;
    statsMap.set(a.user_id, entry);
  });

  const memberList = (members ?? []).map(m => {
    const auth  = authMap.get(m.user_id);
    const stats = statsMap.get(m.user_id);
    const avg   = stats && stats.scores.length > 0
      ? Math.round((stats.scores.reduce((s, v) => s + v, 0) / stats.scores.length) * 10) / 10
      : null;

    return {
      userId:    m.user_id,
      role:      m.role as 'manager' | 'sdr' | 'closer',
      email:     auth?.email ?? '',
      name:      auth?.name || auth?.email?.split('@')[0] || stats?.repName || 'Usuário',
      callCount: stats?.scores.length ?? 0,
      avgScore:  avg,
      lastCallAt: stats?.lastAt ?? null,
      joinedAt:  m.created_at,
    };
  });

  return (
    <TeamPageClient
      workspace={{ name: workspace?.name ?? 'Workspace' }}
      currentUser={{ name: user.user_metadata?.full_name ?? user.user_metadata?.name ?? user.email?.split('@')[0] ?? 'Gestor' }}
      members={memberList}
    />
  );
}
