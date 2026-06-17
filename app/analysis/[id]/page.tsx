import { notFound, redirect } from 'next/navigation';
import { createServerClient, createServiceClient } from '@/lib/supabase/server';
import { CallAnalysis } from '@/lib/types';
import { AnalysisView } from './AnalysisView';
import { AnalysisWaiting } from './AnalysisWaiting';

type Props = { params: Promise<{ id: string }> };

export default async function AnalysisPage({ params }: Props) {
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

  // Garante que o usuário pertence ao workspace da análise
  const { data: member } = await service
    .from('workspace_members')
    .select('workspace_id')
    .eq('user_id', user.id)
    .eq('workspace_id', row.workspace_id)
    .single();

  if (!member) notFound();

  // Análise ainda em processamento (vinda da extensão)
  const status = (row as { status?: string }).status ?? 'done';
  if (status !== 'done') {
    return <AnalysisWaiting id={id} initialStatus={status} />;
  }

  return <AnalysisView analysis={row.full_result as CallAnalysis} />;
}
