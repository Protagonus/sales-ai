import { NextRequest, NextResponse } from 'next/server';
import { createServerClient, createServiceClient } from '@/lib/supabase/server';

export async function POST(req: NextRequest) {
  const body = await req.json() as { name?: string; role?: string };
  const { name, role } = body;

  if (!role || !['sdr', 'closer'].includes(role)) {
    return NextResponse.json({ error: 'Papel inválido.' }, { status: 400 });
  }

  // Sessão já estabelecida pelo verifyOtp client-side no onboarding
  const supabase = await createServerClient();
  const { data: { user } } = await supabase.auth.getUser();

  if (!user) {
    return NextResponse.json({ error: 'Sessão não encontrada. Recarregue a página.' }, { status: 401 });
  }

  // app_metadata is server-only (service role required to write) — safe to trust
  const workspaceId = (user.app_metadata?.workspace_id ?? user.user_metadata?.workspace_id) as string | undefined;
  if (!workspaceId) {
    return NextResponse.json({ error: 'Workspace não encontrado no convite.' }, { status: 400 });
  }

  const service = createServiceClient();

  if (name?.trim()) {
    await service.auth.admin.updateUserById(user.id, {
      user_metadata: { ...user.user_metadata, name: name.trim(), full_name: name.trim() },
    });
  }

  const { data: existing } = await service
    .from('workspace_members')
    .select('id')
    .eq('user_id', user.id)
    .eq('workspace_id', workspaceId)
    .maybeSingle();

  if (existing) {
    await service.from('workspace_members').update({ role })
      .eq('user_id', user.id).eq('workspace_id', workspaceId);
  } else {
    const { error } = await service.from('workspace_members')
      .insert({ workspace_id: workspaceId, user_id: user.id, role });
    if (error) return NextResponse.json({ error: error.message }, { status: 500 });
  }

  return NextResponse.json({ ok: true });
}
