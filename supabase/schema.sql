-- =====================================================================
-- DMC-Portfolio — Supabase Postgres Schema & Storage Setup
-- Run this once in your Supabase SQL Editor (https://supabase.com/dashboard)
-- =====================================================================

-- 1. Portfolio State (single-row JSONB store for profile, projects, archive, credentials)
create table if not exists public.portfolio_state (
  id integer primary key default 1 check (id = 1),
  data jsonb not null default '{}'::jsonb,
  updated_at timestamptz not null default now()
);

alter table public.portfolio_state enable row level security;

drop policy if exists "Public can read portfolio state" on public.portfolio_state;
create policy "Public can read portfolio state"
  on public.portfolio_state for select
  using (true);

drop policy if exists "Authenticated admin can write portfolio state" on public.portfolio_state;
create policy "Authenticated admin can write portfolio state"
  on public.portfolio_state for all
  to authenticated
  using (true)
  with check (true);

-- 2. Dedicated Photography Table
create table if not exists public.photography (
  id uuid primary key default gen_random_uuid(),
  title text not null default '',
  caption text not null default '',
  category text not null default 'Street',
  camera_meta text not null default '',
  image_url text not null,
  storage_path text not null default '',
  sort_order integer not null default 0,
  created_at timestamptz not null default now()
);

alter table public.photography enable row level security;

drop policy if exists "Public can read photography" on public.photography;
create policy "Public can read photography"
  on public.photography for select
  using (true);

drop policy if exists "Authenticated admin can manage photography" on public.photography;
create policy "Authenticated admin can manage photography"
  on public.photography for all
  to authenticated
  using (true)
  with check (true);

-- 3. Public Storage Bucket for Portfolio & Photography Assets
insert into storage.buckets (id, name, public)
values ('portfolio-assets', 'portfolio-assets', true)
on conflict (id) do nothing;

drop policy if exists "Public read portfolio-assets" on storage.objects;
create policy "Public read portfolio-assets"
  on storage.objects for select
  using (bucket_id = 'portfolio-assets');

drop policy if exists "Authenticated upload portfolio-assets" on storage.objects;
create policy "Authenticated upload portfolio-assets"
  on storage.objects for insert
  to authenticated
  with check (bucket_id = 'portfolio-assets');

drop policy if exists "Authenticated delete portfolio-assets" on storage.objects;
create policy "Authenticated delete portfolio-assets"
  on storage.objects for delete
  to authenticated
  using (bucket_id = 'portfolio-assets');
