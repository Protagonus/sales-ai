import { NextRequest, NextResponse } from 'next/server';
import { createServerClient, createServiceClient } from '@/lib/supabase/server';

async function guardAdmin() {
  const supabase = await createServerClient();
  const { data: { user } } = await supabase.auth.getUser();
  if (!user) return { user: null, service: null, error: NextResponse.json({ error: 'Não autenticado' }, { status: 401 }) };
  if (user.app_metadata?.is_admin !== true) return { user: null, service: null, error: NextResponse.json({ error: 'Sem permissão' }, { status: 403 }) };
  return { user, service: createServiceClient(), error: null };
}

export async function GET() {
  const { service, error } = await guardAdmin();
  if (error) return error;

  const { data: workspaces, error: wErr } = await service!
    .from('workspaces')
    .select('id, name, slug, status, created_at')
    .order('created_at', { ascending: false });

  if (wErr) return NextResponse.json({ error: wErr.message }, { status: 500 });

  const { data: members } = await service!.from('workspace_members').select('workspace_id');
  const { data: analyses } = await service!.from('analyses').select('workspace_id, created_at').order('created_at', { ascending: false });

  const memberCount = new Map<string, number>();
  (members ?? []).forEach(m => memberCount.set(m.workspace_id, (memberCount.get(m.workspace_id) ?? 0) + 1));

  const analysisCount = new Map<string, number>();
  const lastActivity  = new Map<string, string>();
  (analyses ?? []).forEach(a => {
    analysisCount.set(a.workspace_id, (analysisCount.get(a.workspace_id) ?? 0) + 1);
    if (!lastActivity.has(a.workspace_id)) lastActivity.set(a.workspace_id, a.created_at);
  });

  const result = (workspaces ?? []).map(w => ({
    ...w,
    memberCount:    memberCount.get(w.id) ?? 0,
    analysisCount:  analysisCount.get(w.id) ?? 0,
    lastActivityAt: lastActivity.get(w.id) ?? null,
  }));

  return NextResponse.json({ workspaces: result });
}

export async function POST(req: NextRequest) {
  const { service, error } = await guardAdmin();
  if (error) return error;

  const { name, slug } = await req.json();
  if (!name || !slug) return NextResponse.json({ error: 'name e slug são obrigatórios.' }, { status: 400 });

  const { data: existing } = await service!.from('workspaces').select('id').eq('slug', slug).single();
  if (existing) return NextResponse.json({ error: `Slug "${slug}" já está em uso.` }, { status: 409 });

  const { data: workspace, error: wsErr } = await service!
    .from('workspaces').insert({ name, slug }).select('id, name, slug, status, created_at').single();
  if (wsErr) return NextResponse.json({ error: wsErr.message }, { status: 500 });

  await service!.from('workspace_config').insert({ workspace_id: workspace!.id });

  return NextResponse.json({ workspace });
}
