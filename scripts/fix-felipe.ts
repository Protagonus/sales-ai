/**
 * fix-felipe.ts
 *
 * 1. Apaga a conta fora do workspace (se existir)
 * 2. Corrige o e-mail da conta DKF: elipe_arice → felipe_arice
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

const EMAIL_ERRADO  = 'elipe_arice@dkfdigital.com.br';
const EMAIL_CORRETO = 'felipe_arice@dkfdigital.com.br';

async function run() {
  console.log('═══════════════════════════════════════════');
  console.log('  Fix — Felipe Arice');
  console.log('═══════════════════════════════════════════\n');

  const { data: { users } } = await supabase.auth.admin.listUsers({ perPage: 1000 });

  const contaDKF   = users.find(u => u.email === EMAIL_ERRADO);
  const contaExtra = users.find(u => u.email === EMAIL_CORRETO);

  console.log(`→ Conta DKF (${EMAIL_ERRADO}):  ${contaDKF ? contaDKF.id : 'não encontrada'}`);
  console.log(`→ Conta extra (${EMAIL_CORRETO}): ${contaExtra ? contaExtra.id : 'não encontrada'}\n`);

  // 1. Apagar conta extra (se existir)
  if (contaExtra) {
    const { data: membership } = await supabase
      .from('workspace_members')
      .select('workspace_id')
      .eq('user_id', contaExtra.id)
      .maybeSingle();

    if (membership) {
      console.log(`   ⚠ Conta extra está em workspace ${membership.workspace_id} — será removida junto com a conta.`);
    }

    const { error } = await supabase.auth.admin.deleteUser(contaExtra.id);
    if (error) throw new Error(`Erro ao apagar conta extra: ${error.message}`);
    console.log(`   ✓ Conta extra (${EMAIL_CORRETO}) apagada.`);
  } else {
    console.log(`   ℹ Nenhuma conta extra encontrada para ${EMAIL_CORRETO}.`);
  }

  // 2. Corrigir e-mail da conta DKF
  if (!contaDKF) {
    console.log(`\n   ✗ Conta DKF não encontrada. Nada a corrigir.`);
    return;
  }

  const { error } = await supabase.auth.admin.updateUserById(contaDKF.id, {
    email: EMAIL_CORRETO,
  });
  if (error) throw new Error(`Erro ao corrigir e-mail: ${error.message}`);
  console.log(`   ✓ E-mail corrigido: ${EMAIL_ERRADO} → ${EMAIL_CORRETO}`);

  console.log('\n═══════════════════════════════════════════');
  console.log('  ✅ Concluído!');
  console.log('═══════════════════════════════════════════\n');
}

run().catch(err => { console.error('\n❌ ERRO:', err.message); process.exit(1); });
