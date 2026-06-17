/**
 * create-admin.ts
 *
 * Concede flag de super admin a um usuário existente (ou cria um novo).
 * O admin pode acessar /admin para gerenciar workspaces, usuários e métricas.
 *
 * Uso:
 *   npx tsx scripts/create-admin.ts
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

// ── Config ────────────────────────────────────────────────────────────────────
const ADMIN_EMAIL = 'arthur.paesi@gmail.com';
const ADMIN_NAME  = 'Arthur Paesi';
// ─────────────────────────────────────────────────────────────────────────────

async function run() {
  console.log('═══════════════════════════════════════════');
  console.log('  RevAI — Configuração de Super Admin');
  console.log('═══════════════════════════════════════════');

  console.log(`\n→ Buscando usuário ${ADMIN_EMAIL}...`);
  const { data: { users } } = await supabase.auth.admin.listUsers({ perPage: 1000 });
  const existing = users.find(u => u.email === ADMIN_EMAIL);

  if (existing) {
    const { error } = await supabase.auth.admin.updateUserById(existing.id, {
      user_metadata: { ...existing.user_metadata, name: ADMIN_NAME },
      app_metadata:  { ...existing.app_metadata,  is_admin: true },
    });
    if (error) throw new Error(error.message);
    console.log(`   ✓ Flag is_admin=true aplicado ao usuário existente.`);
    console.log(`   • ID: ${existing.id}`);
    console.log(`   • Email: ${ADMIN_EMAIL}`);
  } else {
    throw new Error(`Usuário ${ADMIN_EMAIL} não encontrado. Crie a conta primeiro.`);
  }

  console.log('\n═══════════════════════════════════════════');
  console.log('  ✅ Admin configurado!');
  console.log('═══════════════════════════════════════════');
  console.log('\n  Acesse /admin após fazer login.\n');
}

run().catch(err => { console.error('\n❌ ERRO:', err.message); process.exit(1); });
