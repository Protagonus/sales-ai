import { NextRequest, NextResponse } from 'next/server';
import { createServerClient, createServiceClient } from '@/lib/supabase/server';

async function guardAdmin() {
  const supabase = await createServerClient();
  const { data: { user } } = await supabase.auth.getUser();
  if (!user) return { service: null, error: NextResponse.json({ error: 'Não autenticado' }, { status: 401 }) };
  if (user.app_metadata?.is_admin !== true) return { service: null, error: NextResponse.json({ error: 'Sem permissão' }, { status: 403 }) };
  return { service: createServiceClient(), error: null };
}

export async function GET(_: NextRequest, { params }: { params: Promise<{ uid: string }> }) {
  const { service, error } = await guardAdmin();
  if (error) return error;
  const { uid } = await params;

  const { data: { user: target }, error: getErr } = await service!.auth.admin.getUserById(uid);
  if (getErr || !target) return NextResponse.json({ error: 'Usuário não encontrado.' }, { status: 404 });

  return NextResponse.json({
    id:        target.id,
    email:     target.email ?? '',
    name:      target.user_metadata?.name ?? target.user_metadata?.full_name ?? '',
    metadata:  target.user_metadata,
    createdAt: target.created_at,
  });
}

export async function PATCH(req: NextRequest, { params }: { params: Promise<{ uid: string }> }) {
  const { service, error } = await guardAdmin();
  if (error) return error;
  const { uid } = await params;

  const { name, email, workspaceId, role } = await req.json();

  // 1. Fetch current user
  const { data: { user: target }, error: getErr } = await service!.auth.admin.getUserById(uid);
  if (getErr || !target) return NextResponse.json({ error: 'Usuário não encontrado.' }, { status: 404 });

  // 2. Update auth (email and/or name)
  const authUpdate: Record<string, unknown> = {};
  if (email && email !== target.email) authUpdate.email = email.trim().toLowerCase();
  const newName = name?.trim();
  if (newName !== undefined) {
    authUpdate.user_metadata = { ...target.user_metadata, name: newName };
  }
  if (Object.keys(authUpdate).length > 0) {
    const { error: upErr } = await service!.auth.admin.updateUserById(uid, authUpdate as Parameters<typeof service.auth.admin.updateUserById>[1]);
    if (upErr) return NextResponse.json({ error: upErr.message }, { status: 500 });
  }

  // 3. Update workspace membership
  const { data: currentMember } = await service!
    .from('workspace_members').select('workspace_id, role').eq('user_id', uid).maybeSingle();

  const currentWsId = currentMember?.workspace_id ?? null;
  const wsChanged   = currentWsId !== (workspaceId ?? null);

  if (wsChanged) {
    if (currentMember) {
      await service!.from('workspace_members').delete().eq('user_id', uid);
    }
    if (workspaceId) {
      const { error: insErr } = await service!.from('workspace_members')
        .insert({ workspace_id: workspaceId, user_id: uid, role: role ?? 'sdr' });
      if (insErr) return NextResponse.json({ error: insErr.message }, { status: 500 });
    }
  } else if (role && currentMember && role !== currentMember.role) {
    await service!.from('workspace_members').update({ role }).eq('user_id', uid);
  }

  return NextResponse.json({ ok: true });
}

export async function DELETE(_: NextRequest, { params }: { params: Promise<{ uid: string }> }) {
  const { service, error } = await guardAdmin();
  if (error) return error;
  const { uid } = await params;

  const { error: delErr } = await service!.auth.admin.deleteUser(uid);
  if (delErr) return NextResponse.json({ error: delErr.message }, { status: 500 });

  return NextResponse.json({ ok: true });
}
