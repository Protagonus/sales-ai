/**
 * create-workspaces.ts
 *
 * Cria os workspaces de clientes com workspace_config vazio.
 *
 * Uso:
 *   npx tsx scripts/create-workspaces.ts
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

const WORKSPACES = [
  { name: 'DKF',            slug: 'dkf'            },
  { name: 'Next Marketing', slug: 'next-marketing'  },
];

async function createWorkspace(name: string, slug: string) {
  const { data: existing } = await supabase
    .from('workspaces')
    .select('id, name')
    .eq('slug', slug)
    .single();

  if (existing) {
    console.log(`   ⚠ Já existe: "${existing.name}" (id: ${existing.id})`);
    return existing.id;
  }

  const { data, error } = await supabase
    .from('workspaces')
    .insert({ name, slug })
    .select('id')
    .single();

  if (error) throw new Error(`Erro ao criar "${name}": ${error.message}`);

  const id = data!.id;
  console.log(`   ✓ Criado: "${name}" (id: ${id})`);

  const { error: cfgErr } = await supabase
    .from('workspace_config')
    .insert({ workspace_id: id });

  if (cfgErr) console.warn(`   ⚠ workspace_config não criado: ${cfgErr.message}`);
  else console.log(`   ✓ workspace_config inicializado.`);

  return id;
}

async function run() {
  console.log('═══════════════════════════════════════════');
  console.log('  RevAI — Criação de Workspaces de Clientes');
  console.log('═══════════════════════════════════════════\n');

  for (const ws of WORKSPACES) {
    console.log(`\n→ Processando "${ws.name}"...`);
    await createWorkspace(ws.name, ws.slug);
  }

  console.log('\n═══════════════════════════════════════════');
  console.log('  ✅ Workspaces prontos!');
  console.log('═══════════════════════════════════════════\n');
  console.log('  Próximo passo: crie um manager para cada workspace via:');
  console.log('  npx tsx scripts/create-manager.ts\n');
}

run().catch(err => {
  console.error('\n❌ ERRO:', err.message);
  process.exit(1);
});
