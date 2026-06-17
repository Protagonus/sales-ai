import { redirect } from 'next/navigation';
import { createServerClient, createServiceClient } from '@/lib/supabase/server';
import { ProfilePage } from '@/components/sdr/ProfilePage';

export default async function ProfileRoute() {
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

  const { data: ws } = await service
    .from('workspaces')
    .select('name')
    .eq('id', member.workspace_id)
    .single();

  const name = user.user_metadata?.name ?? user.user_metadata?.full_name ?? '';

  return (
    <ProfilePage
      user={{ id: user.id, name, email: user.email ?? '' }}
      wsConfig={{ workspaceName: ws?.name ?? 'Workspace' }}
      isManager={member.role === 'manager'}
    />
  );
}
