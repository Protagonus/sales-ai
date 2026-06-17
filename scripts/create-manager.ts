/**
 * create-manager.ts
 *
 * Cria uma conta de manager e vincula a um workspace existente.
 *
 * Uso:
 *   npx tsx scripts/create-manager.ts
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

// ── Configuração ──────────────────────────────────────────────────────────────
const WORKSPACE_SLUG = 'dkf';
const MANAGER_NAME   = 'Felipe Arice';
const MANAGER_EMAIL  = 'elipe_arice@dkfdigital.com.br';
const MANAGER_PASS   = 'Revai@2026';
// ─────────────────────────────────────────────────────────────────────────────

async function run() {
  console.log('═══════════════════════════════════════════');
  console.log('  RevAI — Criação de Manager');
  console.log('═══════════════════════════════════════════');

  // ── 1. Buscar workspace ──────────────────────────────────────────────────────
  console.log(`\n→ Buscando workspace "${WORKSPACE_SLUG}"...`);
  const { data: workspace, error: wsErr } = await supabase
    .from('workspaces')
    .select('id, name')
    .eq('slug', WORKSPACE_SLUG)
    .single();

  if (wsErr || !workspace) throw new Error(`Workspace "${WORKSPACE_SLUG}" não encontrado.`);
  console.log(`   ✓ Encontrado: "${workspace.name}" (id: ${workspace.id})`);

  // ── 2. Criar usuário ─────────────────────────────────────────────────────────
  console.log(`\n→ Criando conta manager (${MANAGER_EMAIL})...`);
  const { data: userData, error: userErr } = await supabase.auth.admin.createUser({
    email:         MANAGER_EMAIL,
    password:      MANAGER_PASS,
    email_confirm: true,
    user_metadata: { name: MANAGER_NAME, role: 'manager', must_change_password: true },
  });

  let userId: string;

  if (userErr) {
    if (userErr.message.includes('already been registered') || userErr.message.includes('already exists')) {
      console.log('   ⚠ Usuário já existe, buscando id...');
      const { data: { users } } = await supabase.auth.admin.listUsers();
      const found = users.find(u => u.email === MANAGER_EMAIL);
      if (!found) throw new Error('Usuário existe mas não foi encontrado na listagem.');
      userId = found.id;
    } else {
      throw new Error(`Erro ao criar usuário: ${userErr.message}`);
    }
  } else {
    userId = userData.user!.id;
    console.log(`   ✓ Usuário criado (id: ${userId})`);
  }

  // ── 3. Vincular ao workspace ─────────────────────────────────────────────────
  console.log(`\n→ Adicionando como manager do workspace "${workspace.name}"...`);
  const { error: memberErr } = await supabase
    .from('workspace_members')
    .upsert(
      { workspace_id: workspace.id, user_id: userId, role: 'manager' },
      { onConflict: 'workspace_id,user_id' }
    );

  if (memberErr) throw new Error(`Erro ao vincular ao workspace: ${memberErr.message}`);
  console.log('   ✓ Vinculado com role "manager".');

  // ── Resumo ────────────────────────────────────────────────────────────────────
  console.log('\n═══════════════════════════════════════════');
  console.log('  ✅ Manager criado com sucesso!');
  console.log('═══════════════════════════════════════════');
  console.log(`\n  Workspace : ${workspace.name}`);
  console.log(`  Nome      : ${MANAGER_NAME}`);
  console.log(`  Email     : ${MANAGER_EMAIL}`);
  console.log(`  Senha     : ${MANAGER_PASS}`);
  console.log('\n  ⚠  Oriente o usuário a trocar a senha no primeiro acesso.\n');
}

run().catch(err => {
  console.error('\n❌ ERRO:', err.message);
  process.exit(1);
});
