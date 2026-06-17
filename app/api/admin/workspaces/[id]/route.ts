import { NextRequest, NextResponse } from 'next/server';
import { createServerClient, createServiceClient } from '@/lib/supabase/server';

async function guardAdmin() {
  const supabase = await createServerClient();
  const { data: { user } } = await supabase.auth.getUser();
  if (!user) return { user: null, service: null, error: NextResponse.json({ error: 'Não autenticado' }, { status: 401 }) };
  if (user.app_metadata?.is_admin !== true) return { user: null, service: null, error: NextResponse.json({ error: 'Sem permissão' }, { status: 403 }) };
  return { user, service: createServiceClient(), error: null };
}

export async function GET(_: NextRequest, { params }: { params: Promise<{ id: string }> }) {
  const { service, error } = await guardAdmin();
  if (error) return error;
  const { id } = await params;

  const [wsRes, cfgRes] = await Promise.all([
    service!.from('workspaces').select('id, name, slug, status, created_at').eq('id', id).single(),
    service!.from('workspace_config').select('*').eq('workspace_id', id).maybeSingle(),
  ]);

  if (wsRes.error || !wsRes.data) return NextResponse.json({ error: 'Workspace não encontrado.' }, { status: 404 });

  return NextResponse.json({ workspace: wsRes.data, config: cfgRes.data });
}

export async function PATCH(req: NextRequest, { params }: { params: Promise<{ id: string }> }) {
  const { service, error } = await guardAdmin();
  if (error) return error;
  const { id } = await params;

  const { status } = await req.json();
  if (!['active', 'suspended', 'pending'].includes(status))
    return NextResponse.json({ error: 'Status inválido.' }, { status: 400 });

  const { error: upErr } = await service!.from('workspaces').update({ status }).eq('id', id);
  if (upErr) return NextResponse.json({ error: upErr.message }, { status: 500 });

  return NextResponse.json({ ok: true });
}

export async function DELETE(_: NextRequest, { params }: { params: Promise<{ id: string }> }) {
  const { service, error } = await guardAdmin();
  if (error) return error;
  const { id } = await params;

  // Busca membros para deletar as contas Supabase antes de remover o workspace
  const { data: members } = await service!
    .from('workspace_members')
    .select('user_id')
    .eq('workspace_id', id);

  // Deleta workspace (cascade remove members e config)
  const { error: delErr } = await service!.from('workspaces').delete().eq('id', id);
  if (delErr) return NextResponse.json({ error: delErr.message }, { status: 500 });

  // Remove as contas Supabase Auth (best-effort)
  if (members) {
    await Promise.all(members.map(m => service!.auth.admin.deleteUser(m.user_id)));
  }

  return NextResponse.json({ ok: true });
}
