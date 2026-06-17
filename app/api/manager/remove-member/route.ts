import { NextRequest, NextResponse } from 'next/server';
import { createServerClient, createServiceClient } from '@/lib/supabase/server';

export async function DELETE(req: NextRequest) {
  const supabase = await createServerClient();
  const { data: { user } } = await supabase.auth.getUser();
  if (!user) return NextResponse.json({ error: 'Não autenticado' }, { status: 401 });

  const service = createServiceClient();

  const { data: managerMember } = await service
    .from('workspace_members')
    .select('workspace_id, role')
    .eq('user_id', user.id)
    .single();

  if (!managerMember || managerMember.role !== 'manager') {
    return NextResponse.json({ error: 'Sem permissão' }, { status: 403 });
  }

  const { userId } = await req.json() as { userId?: string };
  if (!userId) return NextResponse.json({ error: 'userId obrigatório' }, { status: 400 });

  // Não pode remover a si mesmo
  if (userId === user.id) {
    return NextResponse.json({ error: 'Você não pode se remover do workspace.' }, { status: 400 });
  }

  // Verifica que o membro pertence ao mesmo workspace e não é outro manager
  const { data: target } = await service
    .from('workspace_members')
    .select('role')
    .eq('user_id', userId)
    .eq('workspace_id', managerMember.workspace_id)
    .single();

  if (!target) {
    return NextResponse.json({ error: 'Membro não encontrado.' }, { status: 404 });
  }

  if (target.role === 'manager') {
    return NextResponse.json({ error: 'Não é possível remover outro gestor.' }, { status: 400 });
  }

  const { error } = await service
    .from('workspace_members')
    .delete()
    .eq('user_id', userId)
    .eq('workspace_id', managerMember.workspace_id);

  if (error) return NextResponse.json({ error: error.message }, { status: 500 });

  return NextResponse.json({ ok: true });
}
