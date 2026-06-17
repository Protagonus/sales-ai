-- Adiciona status 'pending' para workspaces aguardando aprovação
-- e colunas de registro para exibição no painel admin

ALTER TABLE workspaces
  DROP CONSTRAINT IF EXISTS workspaces_status_check;

ALTER TABLE workspaces
  ADD CONSTRAINT workspaces_status_check
    CHECK (status IN ('active', 'suspended', 'pending'));

-- Dados do responsável preenchidos no cadastro (visíveis no admin antes da aprovação)
ALTER TABLE workspaces
  ADD COLUMN IF NOT EXISTS manager_name  TEXT,
  ADD COLUMN IF NOT EXISTS manager_email TEXT,
  ADD COLUMN IF NOT EXISTS cpf           TEXT;
