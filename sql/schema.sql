-- PRODBYRES — Supabase schema (+ storage)
-- Выполни в SQL Editor: https://supabase.com/dashboard → SQL
-- ЗАМЕНИ YOUR_EMAIL@example.com на свой логин Auth (4 политики таблиц + 4 для storage)

-- Настройки сайта (герой + одна услуга/цена)
create table if not exists public.site_settings (
  id smallint primary key default 1 check (id = 1),
  hero_title text default 'PRODBYRES',
  hero_subtitle text default 'Дизайн и монтаж',
  hero_description text default '',
  hero_media_url text default '',
  hero_media_type text default 'image' check (hero_media_type in ('image', 'video')),
  contact_email text default '',
  service_title text default 'Превью и монтаж видео',
  service_price_label text default 'Договорная',
  service_description text default 'Длинный формат: превью + монтаж. Детали и сроки — после материалов.',
  service_features jsonb default '[]'::jsonb,
  updated_at timestamptz default now()
);

insert into public.site_settings (id) values (1)
on conflict (id) do nothing;

-- Проекты
create table if not exists public.projects (
  id uuid primary key default gen_random_uuid(),
  title text not null,
  subtitle text default '',
  image_url text default '',
  video_url text default '',
  category text default 'Все',
  client_name text default '',
  grid_span text default '1x1' check (grid_span in ('1x1', '2x1', '1x2', '2x2')),
  is_featured boolean default false,
  tag_label text default '',
  sort_order int default 0,
  created_at timestamptz default now()
);

-- Клиенты
create table if not exists public.clients (
  id uuid primary key default gen_random_uuid(),
  name text not null,
  logo_url text default '',
  subtitle text default '',
  sort_order int default 0,
  created_at timestamptz default now()
);

-- (Опционально, больше не используется на сайте — можно не создавать)
create table if not exists public.pricing_plans (
  id uuid primary key default gen_random_uuid(),
  name text not null,
  price_label text not null,
  description text default '',
  features jsonb default '[]'::jsonb,
  is_popular boolean default false,
  sort_order int default 0,
  created_at timestamptz default now()
);

-- Добавить колонки, если таблица уже была без них
alter table public.site_settings
  add column if not exists service_title text default 'Превью и монтаж видео',
  add column if not exists service_price_label text default 'Договорная',
  add column if not exists service_description text default '',
  add column if not exists service_features jsonb default '[]'::jsonb;

alter table public.projects alter column image_url drop not null;
alter table public.projects alter column image_url set default '';

-- RLS таблиц
alter table public.site_settings enable row level security;
alter table public.projects enable row level security;
alter table public.clients enable row level security;
alter table public.pricing_plans enable row level security;

drop policy if exists "site_settings_select_public" on public.site_settings;
drop policy if exists "projects_select_public" on public.projects;
drop policy if exists "clients_select_public" on public.clients;
drop policy if exists "pricing_select_public" on public.pricing_plans;
drop policy if exists "site_settings_admin_all" on public.site_settings;
drop policy if exists "projects_admin_all" on public.projects;
drop policy if exists "clients_admin_all" on public.clients;
drop policy if exists "pricing_admin_all" on public.pricing_plans;

create policy "site_settings_select_public" on public.site_settings for select using (true);
create policy "projects_select_public" on public.projects for select using (true);
create policy "clients_select_public" on public.clients for select using (true);
create policy "pricing_select_public" on public.pricing_plans for select using (true);

create policy "site_settings_admin_all" on public.site_settings
  for all to authenticated
  using ((auth.jwt()->>'email') = 'YOUR_EMAIL@example.com')
  with check ((auth.jwt()->>'email') = 'YOUR_EMAIL@example.com');

create policy "projects_admin_all" on public.projects
  for all to authenticated
  using ((auth.jwt()->>'email') = 'YOUR_EMAIL@example.com')
  with check ((auth.jwt()->>'email') = 'YOUR_EMAIL@example.com');

create policy "clients_admin_all" on public.clients
  for all to authenticated
  using ((auth.jwt()->>'email') = 'YOUR_EMAIL@example.com')
  with check ((auth.jwt()->>'email') = 'YOUR_EMAIL@example.com');

create policy "pricing_admin_all" on public.pricing_plans
  for all to authenticated
  using ((auth.jwt()->>'email') = 'YOUR_EMAIL@example.com')
  with check ((auth.jwt()->>'email') = 'YOUR_EMAIL@example.com');

-- Storage: публичный bucket media
insert into storage.buckets (id, name, public)
values ('media', 'media', true)
on conflict (id) do update set public = true;

drop policy if exists "media_public_read" on storage.objects;
drop policy if exists "media_auth_insert" on storage.objects;
drop policy if exists "media_auth_update" on storage.objects;
drop policy if exists "media_auth_delete" on storage.objects;

create policy "media_public_read"
  on storage.objects	for select
  using (bucket_id = 'media');

create policy "media_auth_insert"
  on storage.objects for insert to authenticated
  with check (
    bucket_id = 'media'
    and (auth.jwt()->>'email') = 'YOUR_EMAIL@example.com'
  );

create policy "media_auth_update"
  on storage.objects for update to authenticated
  using (
    bucket_id = 'media'
    and (auth.jwt()->>'email') = 'YOUR_EMAIL@example.com'
  );

create policy "media_auth_delete"
  on storage.objects for delete to authenticated
  using (
    bucket_id = 'media'
    and (auth.jwt()->>'email') = 'YOUR_EMAIL@example.com'
  );
