/**
 * update-demo-names.ts
 * Atualiza os nomes dos usuários demo no Supabase.
 *
 * Uso:
 *   npx tsx scripts/update-demo-names.ts
 */

import { createClient } from '@supabase/supabase-js';
import * as dotenv from 'dotenv';
import * as path from 'path';

dotenv.config({ path: path.resolve(__dirname, '../.env.local') });

const supabase = createClient(
  process.env.NEXT_PUBLIC_SUPABASE_URL!,
  process.env.SUPABASE_SECRET_KEY!,
  { auth: { autoRefreshToken: false, persistSession: false } }
);

const UPDATES = [
  { email: 'gabriel.oliveira@v4company.com', name: 'Gabriel Oliveira' },
  { email: 'rodrigo.bidin@v4company.com',    name: 'Rodrigo Bidin'    },
];

async function run() {
  console.log('Atualizando nomes dos usuários demo...\n');

  const { data: { users } } = await supabase.auth.admin.listUsers({ perPage: 1000 });

  for (const update of UPDATES) {
    const user = users.find(u => u.email === update.email);
    if (!user) {
      console.log(`✗ Usuário não encontrado: ${update.email}`);
      continue;
    }

    const { error } = await supabase.auth.admin.updateUserById(user.id, {
      user_metadata: { ...user.user_metadata, name: update.name },
    });

    if (error) {
      console.log(`✗ Erro ao atualizar ${update.email}: ${error.message}`);
    } else {
      console.log(`✓ ${update.email} → "${update.name}"`);
    }
  }

  console.log('\nConcluído!');
}

run().catch(err => {
  console.error('ERRO:', err.message);
  process.exit(1);
});
