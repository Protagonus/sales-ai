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
  console.log('→ Aplicando migração: workspaces.status...');
  const { error } = await supabase.rpc('exec_sql', {
    sql: `ALTER TABLE workspaces ADD COLUMN IF NOT EXISTS status TEXT NOT NULL DEFAULT 'active' CHECK (status IN ('active', 'suspended')); CREATE INDEX IF NOT EXISTS workspaces_status_idx ON workspaces(status);`
  });

  if (error) {
    // exec_sql pode não existir — tentar via query direta não é possível com JS SDK
    // Instruir o usuário a rodar no SQL Editor
    console.error('   ✗ RPC exec_sql não disponível:', error.message);
    console.log('\n   Execute no Supabase SQL Editor (https://supabase.com/dashboard):');
    console.log(`
   ALTER TABLE workspaces
     ADD COLUMN IF NOT EXISTS status TEXT NOT NULL DEFAULT 'active'
       CHECK (status IN ('active', 'suspended'));
   CREATE INDEX IF NOT EXISTS workspaces_status_idx ON workspaces(status);
    `);
  } else {
    console.log('   ✓ Coluna status adicionada a workspaces.');
  }
}

run().catch(err => { console.error('❌', err.message); process.exit(1); });
