import { NextRequest, NextResponse } from 'next/server';
import { createServerClient, createServiceClient } from '@/lib/supabase/server';

async function guardAdmin() {
  const supabase = await createServerClient();
  const { data: { user } } = await supabase.auth.getUser();
  if (!user) return { service: null, error: NextResponse.json({ error: 'Não autenticado' }, { status: 401 }) };
  if (user.app_metadata?.is_admin !== true) return { service: null, error: NextResponse.json({ error: 'Sem permissão' }, { status: 403 }) };
  return { service: createServiceClient(), error: null };
}

export async function POST(_: NextRequest, { params }: { params: Promise<{ uid: string }> }) {
  const { service, error } = await guardAdmin();
  if (error) return error;
  const { uid } = await params;

  const { data: { user: target } } = await service!.auth.admin.getUserById(uid);
  if (!target) return NextResponse.json({ error: 'Usuário não encontrado.' }, { status: 404 });

  const { error: upErr } = await service!.auth.admin.updateUserById(uid, {
    app_metadata: { ...target.app_metadata, must_change_password: true },
  });
  if (upErr) return NextResponse.json({ error: upErr.message }, { status: 500 });

  return NextResponse.json({ ok: true });
}
