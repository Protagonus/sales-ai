-- Adiciona playbooks separados por papel (SDR e Closer) na workspace_config
-- Os campos framework_* existentes ficam como fallback global

alter table workspace_config
  add column if not exists sdr_framework_type     text,
  add column if not exists sdr_framework_name     text,
  add column if not exists sdr_framework_document text,
  add column if not exists sdr_framework_custom   jsonb,
  add column if not exists closer_framework_type     text,
  add column if not exists closer_framework_name     text,
  add column if not exists closer_framework_document text,
  add column if not exists closer_framework_custom   jsonb;
