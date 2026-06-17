import { redirect } from 'next/navigation';
import { createServerClient, createServiceClient } from '@/lib/supabase/server';
import { ManagerPageClient } from './ManagerPageClient';

export default async function ManagerPage() {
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

  const { data: wsConfig } = await service
    .from('workspace_config')
    .select('framework_type, icp, product')
    .eq('workspace_id', member.workspace_id)
    .maybeSingle();

  const hasPlaybook =
    !!wsConfig &&
    (!!wsConfig.framework_type && wsConfig.framework_type !== 'none') &&
    !!wsConfig.icp;

  // All workspace members (excluding managers from ranking)
  const { data: members } = await service
    .from('workspace_members')
    .select('user_id, role')
    .eq('workspace_id', member.workspace_id)
    .neq('role', 'manager');

  // All analyses for the workspace (last 30 days covers both 7d and 30d views)
  const cutoff = new Date(Date.now() - 30 * 86400000).toISOString();
  const { data: analyses } = await service
    .from('analyses')
    .select('id, user_id, rep_name, call_type, overall_score, created_at, full_result')
    .eq('workspace_id', member.workspace_id)
    .gte('created_at', cutoff)
    .order('created_at', { ascending: false });

  // Build name map from latest rep_name per user_id in analyses
  const nameMap = new Map<string, string>();
  (analyses ?? []).forEach(a => {
    if (!nameMap.has(a.user_id) && a.rep_name) nameMap.set(a.user_id, a.rep_name);
  });

  const memberList = (members ?? []).map(m => ({
    userId: m.user_id,
    name:   nameMap.get(m.user_id) ?? 'Usuário',
  }));

  const analysisList = (analyses ?? []).map(a => ({
    id:         a.id,
    userId:     a.user_id,
    repName:    a.rep_name,
    callType:   a.call_type,
    score:      Number(a.overall_score),
    createdAt:  a.created_at,
    fullResult: a.full_result as {
      framework_adherence?: { components?: { letter: string; name: string; score: number }[] } | null;
      moments?: { type: string; quote: string }[];
    },
  }));

  return (
    <ManagerPageClient
      currentUser={{ name: user.user_metadata?.full_name ?? user.user_metadata?.name ?? user.email?.split('@')[0] ?? 'Gestor' }}
      workspace={{ name: workspace?.name ?? 'Workspace' }}
      members={memberList}
      analyses={analysisList}
      hasPlaybook={hasPlaybook}
    />
  );
}
