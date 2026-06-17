import { redirect } from 'next/navigation';
import { Settings } from 'lucide-react';
import { createServerClient, createServiceClient } from '@/lib/supabase/server';
import { WorkspaceConfigForm } from '@/components/settings/WorkspaceConfigForm';
import { SalesFramework, ICPCriteria } from '@/lib/types';

export default async function SettingsPage() {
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

  const { data: ws } = await service
    .from('workspaces')
    .select('name')
    .eq('id', member.workspace_id)
    .single();

  const { data: cfg } = await service
    .from('workspace_config')
    .select('*')
    .eq('workspace_id', member.workspace_id)
    .maybeSingle();

  function dbToFramework(type: string | null, name: string | null, doc: string | null, custom: unknown): SalesFramework {
    if (type && type !== 'none') {
      return {
        type:          type as 'standard' | 'document',
        frameworkType: (name   ?? undefined) as SalesFramework['frameworkType'],
        document:      doc     ?? undefined,
        customization: (custom ?? undefined) as SalesFramework['customization'],
      };
    }
    return { type: 'none' };
  }

  const sdrFramework    = dbToFramework(cfg?.sdr_framework_type,    cfg?.sdr_framework_name,    cfg?.sdr_framework_document,    cfg?.sdr_framework_custom);
  const closerFramework = dbToFramework(cfg?.closer_framework_type, cfg?.closer_framework_name, cfg?.closer_framework_document, cfg?.closer_framework_custom);
  const icp: ICPCriteria = cfg?.icp ?? {};

  return (
    <div className="min-h-screen bg-background">
      <div className="max-w-2xl mx-auto px-6 py-12">

        {/* Header */}
        <div className="flex items-center gap-3 mb-10">
          <div className="w-8 h-8 rounded-lg bg-muted border border-border grid place-items-center">
            <Settings className="w-4 h-4 text-muted-foreground" />
          </div>
          <div>
            <h1 className="text-lg font-semibold text-foreground">Configurações do workspace</h1>
            <p className="text-xs text-muted-foreground">{ws?.name ?? 'Workspace'}</p>
          </div>
          <a
            href="/"
            className="ml-auto text-xs text-muted-foreground hover:text-foreground transition-colors"
          >
            ← Voltar
          </a>
        </div>

        <WorkspaceConfigForm
          initial={{
            product: cfg?.product ?? '',
            market:  cfg?.market  ?? '',
            sdrFramework,
            closerFramework,
            icp,
          }}
        />

      </div>
    </div>
  );
}
