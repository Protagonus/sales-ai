/**
 * setup-demo-workspace.ts
 *
 * O que faz:
 *  1. Renomeia o workspace existente para "Workspace Teste"
 *  2. Cria o workspace "V4 Workspace"
 *  3. Cria conta de Manager  → manager@revai.com.br  / Senha: RevAI@2025
 *  4. Cria conta de SDR      → sdr@revai.com.br      / Senha: RevAI@2025
 *  5. Adiciona ambos ao "V4 Workspace" com os roles corretos
 *
 * Uso:
 *   npx tsx scripts/setup-demo-workspace.ts
 */

import { createClient } from '@supabase/supabase-js';
import * as dotenv from 'dotenv';
import * as path from 'path';

dotenv.config({ path: path.resolve(__dirname, '../.env.local') });

// ── Credenciais da demo ───────────────────────────────────────────────────────
const DEMO_MANAGER_EMAIL    = 'gabriel.oliveira@v4company.com';
const DEMO_SDR_EMAIL        = 'rodrigo.bidin@v4company.com';
const DEMO_PASSWORD         = 'revai@2026';
const V4_WORKSPACE_NAME     = 'V4 Workspace';
const V4_WORKSPACE_SLUG     = 'v4-workspace';
const TESTE_WORKSPACE_NAME  = 'Workspace Teste';
// ─────────────────────────────────────────────────────────────────────────────

const supabase = createClient(
  process.env.NEXT_PUBLIC_SUPABASE_URL!,
  process.env.SUPABASE_SECRET_KEY!,
  { auth: { autoRefreshToken: false, persistSession: false } }
);

async function log(msg: string) {
  console.log(`\n→ ${msg}`);
}

async function run() {
  console.log('═══════════════════════════════════════════');
  console.log('  RevAI — Setup Demo Workspace (V4)');
  console.log('═══════════════════════════════════════════');

  // ── 1. Renomear workspace existente ─────────────────────────────────────────
  log('Buscando workspaces existentes...');
  const { data: workspaces, error: wErr } = await supabase
    .from('workspaces')
    .select('id, name, slug')
    .order('created_at', { ascending: true });

  if (wErr) throw new Error(`Erro ao buscar workspaces: ${wErr.message}`);
  console.log(`   Encontrados: ${workspaces?.length ?? 0}`);
  workspaces?.forEach(w => console.log(`   • [${w.id}] ${w.name} (${w.slug})`));

  if (workspaces && workspaces.length > 0) {
    const first = workspaces[0];
    if (first.name !== TESTE_WORKSPACE_NAME) {
      log(`Renomeando "${first.name}" → "${TESTE_WORKSPACE_NAME}"...`);
      const { error: renErr } = await supabase
        .from('workspaces')
        .update({ name: TESTE_WORKSPACE_NAME, slug: 'workspace-teste' })
        .eq('id', first.id);
      if (renErr) throw new Error(`Erro ao renomear: ${renErr.message}`);
      console.log('   ✓ Renomeado com sucesso.');
    } else {
      console.log('   ✓ Já está com o nome correto, pulando.');
    }
  } else {
    console.log('   ℹ Nenhum workspace existente para renomear.');
  }

  // ── 2. Criar V4 Workspace (se não existir) ───────────────────────────────────
  log(`Verificando se "${V4_WORKSPACE_NAME}" já existe...`);
  const { data: existing } = await supabase
    .from('workspaces')
    .select('id')
    .eq('slug', V4_WORKSPACE_SLUG)
    .single();

  let v4WorkspaceId: string;

  if (existing) {
    v4WorkspaceId = existing.id;
    console.log(`   ✓ Já existe (id: ${v4WorkspaceId}), pulando criação.`);
  } else {
    log(`Criando workspace "${V4_WORKSPACE_NAME}"...`);
    const { data: newWs, error: wsErr } = await supabase
      .from('workspaces')
      .insert({ name: V4_WORKSPACE_NAME, slug: V4_WORKSPACE_SLUG })
      .select('id')
      .single();
    if (wsErr) throw new Error(`Erro ao criar workspace: ${wsErr.message}`);
    v4WorkspaceId = newWs!.id;
    console.log(`   ✓ Criado com id: ${v4WorkspaceId}`);
  }

  // ── 3. Criar usuário Manager ─────────────────────────────────────────────────
  log(`Criando conta Manager (${DEMO_MANAGER_EMAIL})...`);
  const { data: managerData, error: manErr } = await supabase.auth.admin.createUser({
    email:             DEMO_MANAGER_EMAIL,
    password:          DEMO_PASSWORD,
    email_confirm:     true,
    user_metadata:     { name: 'Gabriel Oliveira', role: 'manager' },
  });

  let managerId: string;
  if (manErr) {
    if (manErr.message.includes('already been registered') || manErr.message.includes('already exists')) {
      console.log('   ⚠ Usuário já existe, buscando id...');
      const { data: { users } } = await supabase.auth.admin.listUsers();
      const found = users.find(u => u.email === DEMO_MANAGER_EMAIL);
      if (!found) throw new Error('Usuário manager existe mas não foi encontrado na listagem.');
      managerId = found.id;
    } else {
      throw new Error(`Erro ao criar manager: ${manErr.message}`);
    }
  } else {
    managerId = managerData.user!.id;
    console.log(`   ✓ Criado com id: ${managerId}`);
  }

  // ── 4. Criar usuário SDR ─────────────────────────────────────────────────────
  log(`Criando conta SDR (${DEMO_SDR_EMAIL})...`);
  const { data: sdrData, error: sdrErr } = await supabase.auth.admin.createUser({
    email:             DEMO_SDR_EMAIL,
    password:          DEMO_PASSWORD,
    email_confirm:     true,
    user_metadata:     { name: 'Rodrigo Bidin', role: 'sdr' },
  });

  let sdrId: string;
  if (sdrErr) {
    if (sdrErr.message.includes('already been registered') || sdrErr.message.includes('already exists')) {
      console.log('   ⚠ Usuário já existe, buscando id...');
      const { data: { users } } = await supabase.auth.admin.listUsers();
      const found = users.find(u => u.email === DEMO_SDR_EMAIL);
      if (!found) throw new Error('Usuário SDR existe mas não foi encontrado na listagem.');
      sdrId = found.id;
    } else {
      throw new Error(`Erro ao criar SDR: ${sdrErr.message}`);
    }
  } else {
    sdrId = sdrData.user!.id;
    console.log(`   ✓ Criado com id: ${sdrId}`);
  }

  // ── 5. Adicionar ao V4 Workspace ─────────────────────────────────────────────
  log('Adicionando usuários ao V4 Workspace...');

  const members = [
    { workspace_id: v4WorkspaceId, user_id: managerId, role: 'manager' },
    { workspace_id: v4WorkspaceId, user_id: sdrId,     role: 'sdr'     },
  ];

  for (const member of members) {
    const { error: mErr } = await supabase
      .from('workspace_members')
      .upsert(member, { onConflict: 'workspace_id,user_id' });

    if (mErr) {
      console.error(`   ✗ Erro ao adicionar ${member.role}: ${mErr.message}`);
    } else {
      console.log(`   ✓ ${member.role} adicionado ao workspace.`);
    }
  }

  // ── Resumo ────────────────────────────────────────────────────────────────────
  console.log('\n═══════════════════════════════════════════');
  console.log('  ✅ Setup concluído!');
  console.log('═══════════════════════════════════════════');
  console.log(`\n  Workspace antigo → "Workspace Teste"`);
  console.log(`  Novo workspace   → "V4 Workspace" (${v4WorkspaceId})`);
  console.log(`\n  Contas criadas:`);
  console.log(`  • Manager  ${DEMO_MANAGER_EMAIL}`);
  console.log(`  • SDR      ${DEMO_SDR_EMAIL}`);
  console.log(`  • Senha    ${DEMO_PASSWORD}`);
  console.log('\n═══════════════════════════════════════════\n');
}

run().catch(err => {
  console.error('\n❌ ERRO:', err.message);
  process.exit(1);
});
