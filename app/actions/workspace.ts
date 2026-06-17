'use server';

import { redirect } from 'next/navigation';
import { revalidatePath } from 'next/cache';
import { createServerClient, createServiceClient } from '@/lib/supabase/server';
import { SalesFramework, ICPCriteria } from '@/lib/types';

function frameworkToColumns(fw: SalesFramework, prefix: string) {
  return {
    [`${prefix}_framework_type`]:     fw.type,
    [`${prefix}_framework_name`]:     fw.frameworkType  ?? null,
    [`${prefix}_framework_document`]: fw.document       ?? null,
    [`${prefix}_framework_custom`]:   fw.customization  ?? null,
  };
}

export async function saveWorkspaceConfig(formData: FormData) {
  const supabase = await createServerClient();
  const { data: { user } } = await supabase.auth.getUser();
  if (!user) redirect('/login');

  const service = createServiceClient();

  const { data: member } = await service
    .from('workspace_members')
    .select('workspace_id, role')
    .eq('user_id', user.id)
    .single();

  if (!member || member.role !== 'manager') {
    throw new Error('Apenas gestores podem alterar a configuração do workspace.');
  }

  const sdrFramework    = JSON.parse(formData.get('sdr_framework')    as string) as SalesFramework;
  const closerFramework = JSON.parse(formData.get('closer_framework') as string) as SalesFramework;
  const icp             = JSON.parse(formData.get('icp')              as string) as ICPCriteria;

  const payload = {
    workspace_id: member.workspace_id,
    product:      (formData.get('product') as string) || null,
    market:       (formData.get('market')  as string) || null,
    ...frameworkToColumns(sdrFramework,    'sdr'),
    ...frameworkToColumns(closerFramework, 'closer'),
    icp:          Object.values(icp).some(Boolean) ? icp : null,
    updated_at:   new Date().toISOString(),
  };

  const { error } = await service
    .from('workspace_config')
    .upsert(payload, { onConflict: 'workspace_id' });

  if (error) throw new Error(error.message);

  revalidatePath('/settings');
}
