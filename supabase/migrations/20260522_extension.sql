-- Migration: extensão Chrome e status de análise
-- Rodar no Supabase SQL Editor

-- 1. Status nas análises (default 'done' mantém compatibilidade com registros existentes)
ALTER TABLE analyses
  ADD COLUMN IF NOT EXISTS status TEXT DEFAULT 'done'
    CHECK (status IN ('transcribing', 'analyzing', 'done', 'error'));

-- 2. Tokens de autenticação da extensão
CREATE TABLE IF NOT EXISTS extension_tokens (
  id           UUID PRIMARY KEY DEFAULT gen_random_uuid(),
  user_id      UUID REFERENCES auth.users(id) ON DELETE CASCADE,
  token        TEXT NOT NULL UNIQUE,
  workspace_id UUID REFERENCES workspaces(id) ON DELETE CASCADE,
  created_at   TIMESTAMPTZ DEFAULT NOW(),
  expires_at   TIMESTAMPTZ DEFAULT NOW() + INTERVAL '10 minutes',
  claimed_at   TIMESTAMPTZ
);

CREATE INDEX IF NOT EXISTS extension_tokens_token_idx ON extension_tokens(token);

-- 3. Nome do rep em workspace_members (opcional, usado no onboarding da extensão)
ALTER TABLE workspace_members
  ADD COLUMN IF NOT EXISTS name TEXT;
