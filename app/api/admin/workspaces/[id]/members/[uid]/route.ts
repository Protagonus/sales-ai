import { NextRequest, NextResponse } from 'next/server';
import { createServerClient, createServiceClient } from '@/lib/supabase/server';

async function guardAdmin() {
  const supabase = await createServerClient();
  const { data: { user } } = await supabase.auth.getUser();
  if (!user) return { service: null, error: NextResponse.json({ error: 'Não autenticado' }, { status: 401 }) };
  if (user.app_metadata?.is_admin !== true) return { service: null, error: NextResponse.json({ error: 'Sem permissão' }, { status: 403 }) };
  return { service: createServiceClient(), error: null };
}

export async function PATCH(req: NextRequest, { params }: { params: Promise<{ id: string; uid: string }> }) {
  const { service, error } = await guardAdmin();
  if (error) return error;
  const { id: workspaceId, uid: userId } = await params;

  const { role } = await req.json();
  if (!['manager', 'sdr', 'closer'].includes(role))
    return NextResponse.json({ error: 'Role inválido.' }, { status: 400 });

  const { error: upErr } = await service!
    .from('workspace_members')
    .update({ role })
    .eq('workspace_id', workspaceId)
    .eq('user_id', userId);

  if (upErr) return NextResponse.json({ error: upErr.message }, { status: 500 });

  return NextResponse.json({ ok: true });
}
