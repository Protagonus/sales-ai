import { NextRequest, NextResponse } from 'next/server';
import { createServiceClient } from '@/lib/supabase/server';

function slugify(name: string) {
  return name
    .toLowerCase()
    .normalize('NFD')
    .replace(/[̀-ͯ]/g, '')
    .replace(/[^a-z0-9]+/g, '-')
    .replace(/(^-|-$)/g, '');
}

export async function POST(req: NextRequest) {
  const { company_name, name, email, cpf, password } = await req.json();

  if (!company_name || !name || !email || !cpf || !password) {
    return NextResponse.json({ error: 'Todos os campos são obrigatórios.' }, { status: 400 });
  }

  if (password.length < 8) {
    return NextResponse.json({ error: 'A senha deve ter ao menos 8 caracteres.' }, { status: 400 });
  }

  const service = createServiceClient();

  // Gera slug único
  const baseSlug = slugify(company_name);
  let slug = baseSlug;
  let attempt = 0;
  while (true) {
    const { data: existing } = await service.from('workspaces').select('id').eq('slug', slug).maybeSingle();
    if (!existing) break;
    attempt++;
    slug = `${baseSlug}-${attempt}`;
  }

  // Cria workspace pendente
  const { data: workspace, error: wsErr } = await service
    .from('workspaces')
    .insert({ name: company_name, slug, status: 'pending', manager_name: name, manager_email: email, cpf })
    .select('id')
    .single();

  if (wsErr) {
    return NextResponse.json({ error: 'Erro ao criar workspace.' }, { status: 500 });
  }

  await service.from('workspace_config').insert({ workspace_id: workspace.id });

  // Cria usuário via admin API (não faz login automático)
  const { data: authData, error: authErr } = await service.auth.admin.createUser({
    email,
    password,
    email_confirm: true,
    user_metadata: { name, full_name: name, cpf },
    app_metadata: { workspace_id: workspace.id },
  });

  if (authErr) {
    // Rollback: remove workspace criado
    await service.from('workspaces').delete().eq('id', workspace.id);
    if (authErr.message.includes('already registered')) {
      return NextResponse.json({ error: 'Este e-mail já está cadastrado.' }, { status: 409 });
    }
    return NextResponse.json({ error: 'Erro ao criar conta.' }, { status: 500 });
  }

  // Vincula usuário ao workspace como manager
  const { error: memberErr } = await service.from('workspace_members').insert({
    workspace_id: workspace.id,
    user_id: authData.user.id,
    role: 'manager',
  });

  if (memberErr) {
    await service.auth.admin.deleteUser(authData.user.id);
    await service.from('workspaces').delete().eq('id', workspace.id);
    return NextResponse.json({ error: 'Erro ao configurar conta.' }, { status: 500 });
  }

  return NextResponse.json({ ok: true });
}
