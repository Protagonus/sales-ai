import { NextRequest } from 'next/server';
import { createServerClient, createServiceClient } from '@/lib/supabase/server';

export async function GET(_req: NextRequest) {
  const supabase = await createServerClient();
  const { data: { user }, error } = await supabase.auth.getUser();

  if (error || !user) {
    return Response.json({ error: 'Unauthorized' }, { status: 401 });
  }

  const service = createServiceClient();

  const { data: member } = await service
    .from('workspace_members')
    .select('workspace_id')
    .eq('user_id', user.id)
    .single();

  if (!member) {
    return Response.json({ error: 'Usuário sem workspace' }, { status: 403 });
  }

  // Token de longa duração para uso como API key da extensão (1 ano)
  const token = crypto.randomUUID().replace(/-/g, '');
  const expiresAt = new Date(Date.now() + 365 * 24 * 60 * 60 * 1000).toISOString();

  await service.from('extension_tokens').insert({
    user_id:      user.id,
    token,
    workspace_id: member.workspace_id,
    expires_at:   expiresAt,
  });

  const repName =
    user.user_metadata?.full_name ??
    user.user_metadata?.name ??
    user.email?.split('@')[0] ??
    'Rep';

  return Response.json({
    token,
    workspaceId: member.workspace_id,
    repName,
    userId: user.id,
  });
}
