import { redirect } from 'next/navigation';
import { createServerClient, createServiceClient } from '@/lib/supabase/server';
import { NewAnalysisForm } from '@/components/upload/NewAnalysisForm';

export default async function NewAnalysisPage() {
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

  const [{ data: ws }, { data: cfg }] = await Promise.all([
    service.from('workspaces').select('name').eq('id', member.workspace_id).single(),
    service.from('workspace_config').select('product, market, framework_type, icp').eq('workspace_id', member.workspace_id).maybeSingle(),
  ]);

  const accountName = user.user_metadata?.name ?? user.user_metadata?.full_name ?? '';

  return (
    <NewAnalysisForm
      wsConfig={{
        workspaceName: ws?.name ?? 'Workspace',
        hasProduct:    !!cfg?.product,
        hasMarket:     !!cfg?.market,
        hasFramework:  !!cfg?.framework_type && cfg.framework_type !== 'none',
        hasIcp:        !!cfg?.icp && Object.values(cfg.icp as Record<string, string>).some(Boolean),
        isManager:     member.role === 'manager',
        // SDR/Closer: usa nome da conta para pular o step de nome
        repName:       member.role !== 'manager' && accountName ? accountName : undefined,
      }}
    />
  );
}
