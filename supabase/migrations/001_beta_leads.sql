create table if not exists beta_leads (
  id uuid default gen_random_uuid() primary key,
  nome text not null,
  email text not null,
  whatsapp text not null,
  created_at timestamptz default now()
);
