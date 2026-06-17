import { createClient } from '@supabase/supabase-js';
import * as dotenv from 'dotenv';
import * as path from 'path';

dotenv.config({ path: path.resolve(__dirname, '../.env.local') });

const supabase = createClient(
  process.env.NEXT_PUBLIC_SUPABASE_URL!,
  process.env.SUPABASE_SECRET_KEY!,
  { auth: { autoRefreshToken: false, persistSession: false } }
);

async function run() {
  const { data: { users } } = await supabase.auth.admin.listUsers();
  const user = users.find(u => u.email === 'elipe_arice@dkfdigital.com.br');
  if (!user) { console.log('Usuário não encontrado'); process.exit(1); }

  const { error } = await supabase.auth.admin.updateUserById(user.id, {
    user_metadata: { ...user.user_metadata, must_change_password: true },
  });

  if (error) console.error('Erro:', error.message);
  else console.log('✓ Flag must_change_password adicionado ao Felipe Arice.');
}

run().catch(err => { console.error(err.message); process.exit(1); });
