import { notFound, redirect } from 'next/navigation';
import { createServerClient, createServiceClient } from '@/lib/supabase/server';
import { CallAnalysis } from '@/lib/types';
import { CloserBriefingView } from './CloserBriefingView';

type Props = { params: Promise<{ id: string }> };

export default async function CloserBriefingPage({ params }: Props) {
  const { id } = await params;

  const supabase = await createServerClient();
  const { data: { user } } = await supabase.auth.getUser();
  if (!user) redirect('/login');

  const service = createServiceClient();

  const { data: row } = await service
    .from('analyses')
    .select('full_result, workspace_id, status')
    .eq('id', id)
    .single();

  if (!row) notFound();

  const { data: member } = await service
    .from('workspace_members')
    .select('workspace_id')
    .eq('user_id', user.id)
    .eq('workspace_id', row.workspace_id)
    .single();

  if (!member) notFound();

  const status = (row as { status?: string }).status ?? 'done';
  if (status !== 'done') redirect(`/analysis/${id}`);

  return <CloserBriefingView analysis={row.full_result as CallAnalysis} analysisId={id} />;
}
