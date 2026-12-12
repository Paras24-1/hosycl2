-- Run this in your Supabase project's SQL Editor:
create table if not exists public.erp_store (
  key text primary key,
  data jsonb not null,
  updated_at timestamptz not null default now()
);

grant usage on schema public to service_role;
grant select, insert, update, delete on table public.erp_store to service_role;
alter table public.erp_store disable row level security;
