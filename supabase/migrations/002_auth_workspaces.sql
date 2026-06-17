-- ─────────────────────────────────────────────────────────────────────────────
-- 002_auth_workspaces.sql
-- Idempotente: faz cleanup antes de recriar tudo
-- ─────────────────────────────────────────────────────────────────────────────

-- ── Cleanup (seguro rodar múltiplas vezes) ────────────────────────────────────

drop table if exists analyses          cascade;
drop table if exists workspace_config  cascade;
drop table if exists workspace_members cascade;
drop table if exists workspaces        cascade;
drop type  if exists member_role;

-- ── Tipos ────────────────────────────────────────────────────────────────────

create type member_role as enum ('manager', 'sdr', 'closer');

-- ── Tabelas ───────────────────────────────────────────────────────────────────

create table workspaces (
  id         uuid primary key default gen_random_uuid(),
  name       text not null,
  slug       text not null unique,
  created_at timestamptz not null default now()
);

create table workspace_members (
  id           uuid primary key default gen_random_uuid(),
  workspace_id uuid not null references workspaces(id) on delete cascade,
  user_id      uuid not null references auth.users(id) on delete cascade,
  role         member_role not null default 'sdr',
  created_at   timestamptz not null default now(),
  unique (workspace_id, user_id)
);

create table workspace_config (
  id                 uuid primary key default gen_random_uuid(),
  workspace_id       uuid not null unique references workspaces(id) on delete cascade,
  product            text,
  market             text,
  framework_type     text,
  framework_name     text,
  framework_document text,
  framework_custom   jsonb,
  icp                jsonb,
  updated_at         timestamptz not null default now()
);

create table analyses (
  id            uuid primary key default gen_random_uuid(),
  workspace_id  uuid not null references workspaces(id) on delete cascade,
  user_id       uuid not null references auth.users(id) on delete cascade,
  call_type     text not null,
  rep_name      text not null,
  overall_score numeric(4,2) not null,
  badge         text not null,
  full_result   jsonb not null,
  created_at    timestamptz not null default now()
);

-- ── Índices ───────────────────────────────────────────────────────────────────

create index analyses_workspace_id_idx     on analyses(workspace_id);
create index analyses_user_id_idx          on analyses(user_id);
create index analyses_created_at_idx       on analyses(created_at desc);
create index workspace_members_user_id_idx on workspace_members(user_id);

-- ── RLS ───────────────────────────────────────────────────────────────────────

alter table workspaces        enable row level security;
alter table workspace_members enable row level security;
alter table workspace_config  enable row level security;
alter table analyses          enable row level security;

-- workspaces
create policy "members can read own workspace"
  on workspaces for select
  using (
    id in (
      select workspace_id from workspace_members
      where user_id = auth.uid()
    )
  );

-- workspace_members
create policy "members can read workspace members"
  on workspace_members for select
  using (
    workspace_id in (
      select workspace_id from workspace_members
      where user_id = auth.uid()
    )
  );

create policy "manager can manage members"
  on workspace_members for all
  using (
    workspace_id in (
      select workspace_id from workspace_members
      where user_id = auth.uid() and role = 'manager'
    )
  );

-- workspace_config
create policy "members can read workspace config"
  on workspace_config for select
  using (
    workspace_id in (
      select workspace_id from workspace_members
      where user_id = auth.uid()
    )
  );

create policy "manager can update workspace config"
  on workspace_config for all
  using (
    workspace_id in (
      select workspace_id from workspace_members
      where user_id = auth.uid() and role = 'manager'
    )
  );

-- analyses
create policy "sdr can read own analyses"
  on analyses for select
  using (user_id = auth.uid());

create policy "manager can read all workspace analyses"
  on analyses for select
  using (
    workspace_id in (
      select workspace_id from workspace_members
      where user_id = auth.uid() and role = 'manager'
    )
  );

create policy "members can insert analyses"
  on analyses for insert
  with check (
    workspace_id in (
      select workspace_id from workspace_members
      where user_id = auth.uid()
    )
    and user_id = auth.uid()
  );
