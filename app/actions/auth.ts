'use server';

import { redirect } from 'next/navigation';
import { createServerClient, createServiceClient } from '@/lib/supabase/server';

export async function login(formData: FormData) {
  const email = formData.get('email') as string;
  const password = formData.get('password') as string;
  const rawNext = (formData.get('next') as string) || '/';
  // Previne open redirect: aceita apenas caminhos internos
  const next = rawNext.startsWith('/') && !rawNext.startsWith('//') ? rawNext : '/';

  const supabase = await createServerClient();
  const { error } = await supabase.auth.signInWithPassword({ email, password });

  if (error) {
    redirect(`/login?error=${encodeURIComponent(error.message)}&next=${encodeURIComponent(next)}`);
  }

  const { data: { user } } = await supabase.auth.getUser();

  if (user?.app_metadata?.must_change_password) {
    redirect('/auth/reset-password?welcome=1');
  }

  // Bloqueia acesso se o workspace ainda não foi aprovado
  const workspaceId = user?.app_metadata?.workspace_id;
  if (workspaceId) {
    const service = createServiceClient();
    const { data: ws } = await service
      .from('workspaces')
      .select('status')
      .eq('id', workspaceId)
      .single();

    if (ws?.status === 'pending') {
      await supabase.auth.signOut();
      redirect('/auth/pending');
    }
  }

  redirect(next);
}

export async function logout() {
  const supabase = await createServerClient();
  await supabase.auth.signOut();
  redirect('/login');
}
