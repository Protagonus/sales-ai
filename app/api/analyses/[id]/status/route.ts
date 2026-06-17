import { NextRequest } from 'next/server';
import { createServerClient, createServiceClient } from '@/lib/supabase/server';

type Props = { params: Promise<{ id: string }> };

export async function GET(req: NextRequest, { params }: Props) {
  const { id } = await params;

  const supabase = await createServerClient();
  const { data: { user } } = await supabase.auth.getUser();
  if (!user) return Response.json({ error: 'Unauthorized' }, { status: 401 });

  const service = createServiceClient();

  const { data: row } = await service
    .from('analyses')
    .select('status, workspace_id, full_result')
    .eq('id', id)
    .single();

  if (!row) return Response.json({ error: 'Not found' }, { status: 404 });

  // Confirma que o usuário pertence ao workspace
  const { data: member } = await service
    .from('workspace_members')
    .select('workspace_id')
    .eq('user_id', user.id)
    .eq('workspace_id', row.workspace_id)
    .single();

  if (!member) return Response.json({ error: 'Not found' }, { status: 404 });

  const status = row.status ?? 'done';
  const errorMsg = status === 'error'
    ? (row.full_result as { error?: string } | null)?.error ?? null
    : null;

  return Response.json({ status, errorMsg });
}
