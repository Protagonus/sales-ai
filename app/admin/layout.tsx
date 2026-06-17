import { redirect } from 'next/navigation';
import { createServerClient } from '@/lib/supabase/server';
import { AdminLayout } from '@/components/admin/AdminLayout';

export const metadata = { title: 'Admin — Sales AI' };

export default async function AdminRootLayout({ children }: { children: React.ReactNode }) {
  const supabase = await createServerClient();
  const { data: { user } } = await supabase.auth.getUser();

  if (!user) redirect('/login');
  if (user.app_metadata?.is_admin !== true) redirect('/');

  const name = user.user_metadata?.name ?? user.user_metadata?.full_name ?? user.email ?? 'Admin';

  return <AdminLayout userName={name}>{children}</AdminLayout>;
}
