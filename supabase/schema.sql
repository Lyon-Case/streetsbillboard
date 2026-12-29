-- ============================================================================
-- Streets Billboard CMS — Supabase schema
-- ----------------------------------------------------------------------------
-- Run this file FIRST in the Supabase SQL editor (Dashboard → SQL Editor),
-- then run supabase/seed.sql to load the current site content.
--
-- After that:
--   1. Dashboard → Authentication → Users → Add user  (streetsbillboardbw@gmail.com
--      + a password, enable "Auto Confirm User" so no confirmation e-mail is required).
--   2. Copy the new user's UUID and run:
--        insert into public.admins (user_id) values ('<user-uuid>')
--        on conflict do nothing;
--   3. Put your Project URL and anon public key in assets/cms-config.js.
-- ============================================================================

create extension if not exists pgcrypto;

-- ----------------------------------------------------------------------------
-- Admin users (linked to Supabase Auth users)
-- ----------------------------------------------------------------------------
create table if not exists public.admins (
  user_id uuid primary key references auth.users (id) on delete cascade,
  created_at timestamptz not null default now()
);

-- Security-definer helper used by every RLS policy. Returns true when the
-- signed-in user's id exists in public.admins.
create or replace function public.is_admin()
returns boolean
language sql
stable
security definer
set search_path = public
as $$
  select exists (select 1 from public.admins a where a.user_id = auth.uid());
$$;

revoke all on function public.is_admin() from public;
grant execute on function public.is_admin() to anon, authenticated;

-- ----------------------------------------------------------------------------
-- updated_at trigger helper
-- ----------------------------------------------------------------------------
create or replace function public.set_updated_at()
returns trigger
language plpgsql
as $$
begin
  new.updated_at = now();
  return new;
end;
$$;

-- ----------------------------------------------------------------------------
-- Business categories (slug is the primary key, also the page slug)
-- ----------------------------------------------------------------------------
create table if not exists public.categories (
  slug text primary key,
  name text not null,
  card_desc text not null default '',
  count_label text not null default '',
  icon_svg text not null default '',
  hero_title text not null default '',
  hero_sub text not null default '',
  hero_image text not null default '',
  sort_order integer not null default 0,
  published boolean not null default true,
  created_at timestamptz not null default now(),
  updated_at timestamptz not null default now()
);

-- ----------------------------------------------------------------------------
-- Business listings
-- ----------------------------------------------------------------------------
create table if not exists public.listings (
  id uuid primary key default gen_random_uuid(),
  slug text not null unique,
  name text not null,
  category_slug text references public.categories (slug) on update cascade on delete set null,
  short_desc text not null default '',
  image_url text not null default '',
  image_alt text not null default '',
  badge text not null default '',
  rating numeric(2, 1) not null default 4.5 check (rating >= 0 and rating <= 5),
  reviews integer not null default 0 check (reviews >= 0),
  tags text[] not null default '{}',
  address text not null default '',
  country text not null default '',
  city text not null default '',
  ward text not null default '',
  phone text not null default '',
  whatsapp text not null default '',
  website text not null default '',
  featured boolean not null default false,
  top_rated boolean not null default false,
  published boolean not null default true,
  sort_order integer not null default 0,
  created_at timestamptz not null default now(),
  updated_at timestamptz not null default now()
);

create index if not exists listings_category_slug_idx on public.listings (category_slug);
create index if not exists listings_published_idx on public.listings (published);

-- ----------------------------------------------------------------------------
-- Marketplace categories
-- ----------------------------------------------------------------------------
create table if not exists public.marketplace_categories (
  name text primary key,
  sort_order integer not null default 0,
  created_at timestamptz not null default now()
);

-- ----------------------------------------------------------------------------
-- Marketplace items
-- ----------------------------------------------------------------------------
create table if not exists public.marketplace_items (
  id text primary key,
  title text not null,
  category text references public.marketplace_categories (name) on update cascade on delete set null,
  price integer not null default 0 check (price >= 0),
  condition text not null default 'Used' check (condition in ('New', 'Used')),
  country text not null default '',
  city text not null default '',
  ward text not null default '',
  seller text not null default '',
  posted_at timestamptz not null default now(),
  badge text not null default '',
  negotiable boolean not null default false,
  image_url text not null default '',
  image_alt text not null default '',
  description text not null default '',
  published boolean not null default true,
  sort_order integer not null default 0,
  created_at timestamptz not null default now(),
  updated_at timestamptz not null default now()
);

create index if not exists marketplace_items_category_idx on public.marketplace_items (category);
create index if not exists marketplace_items_published_idx on public.marketplace_items (published);

-- ----------------------------------------------------------------------------
-- Pricing plans
-- ----------------------------------------------------------------------------
create table if not exists public.pricing_plans (
  id text primary key,
  name text not null,
  description text not null default '',
  monthly_price integer not null default 0 check (monthly_price >= 0),
  annual_price integer not null default 0 check (annual_price >= 0),
  features text[] not null default '{}',
  popular boolean not null default false,
  cta_label text not null default 'Get Started',
  cta_whatsapp_text text not null default '',
  active boolean not null default true,
  sort_order integer not null default 0,
  created_at timestamptz not null default now(),
  updated_at timestamptz not null default now()
);

-- ----------------------------------------------------------------------------
-- Editable page content (hero, section headings, CTA copy, etc.)
-- ----------------------------------------------------------------------------
create table if not exists public.site_settings (
  key text primary key,
  value jsonb not null default '""'::jsonb,
  label text not null default '',
  group_name text not null default 'General',
  field_type text not null default 'text' check (field_type in ('text', 'textarea', 'html', 'url')),
  sort_order integer not null default 0,
  updated_at timestamptz not null default now()
);

-- ----------------------------------------------------------------------------
-- updated_at triggers
-- ----------------------------------------------------------------------------
drop trigger if exists categories_set_updated_at on public.categories;
create trigger categories_set_updated_at before update on public.categories
  for each row execute function public.set_updated_at();

drop trigger if exists listings_set_updated_at on public.listings;
create trigger listings_set_updated_at before update on public.listings
  for each row execute function public.set_updated_at();

drop trigger if exists marketplace_items_set_updated_at on public.marketplace_items;
create trigger marketplace_items_set_updated_at before update on public.marketplace_items
  for each row execute function public.set_updated_at();

drop trigger if exists pricing_plans_set_updated_at on public.pricing_plans;
create trigger pricing_plans_set_updated_at before update on public.pricing_plans
  for each row execute function public.set_updated_at();

drop trigger if exists site_settings_set_updated_at on public.site_settings;
create trigger site_settings_set_updated_at before update on public.site_settings
  for each row execute function public.set_updated_at();

-- ----------------------------------------------------------------------------
-- Row level security
--   * Everyone can read published / active content.
--   * Signed-in admins (rows in public.admins) can read everything and
--     create / update / delete every table.
-- ----------------------------------------------------------------------------
alter table public.admins enable row level security;
alter table public.categories enable row level security;
alter table public.listings enable row level security;
alter table public.marketplace_categories enable row level security;
alter table public.marketplace_items enable row level security;
alter table public.pricing_plans enable row level security;
alter table public.site_settings enable row level security;

-- admins ---------------------------------------------------------------------
drop policy if exists "admins can read own row" on public.admins;
create policy "admins can read own row" on public.admins
  for select to authenticated using (user_id = auth.uid() or public.is_admin());

-- categories -----------------------------------------------------------------
drop policy if exists "categories public read" on public.categories;
create policy "categories public read" on public.categories
  for select using (published or public.is_admin());

drop policy if exists "categories admin write" on public.categories;
create policy "categories admin write" on public.categories
  for all to authenticated using (public.is_admin()) with check (public.is_admin());

-- listings -------------------------------------------------------------------
drop policy if exists "listings public read" on public.listings;
create policy "listings public read" on public.listings
  for select using (published or public.is_admin());

drop policy if exists "listings admin write" on public.listings;
create policy "listings admin write" on public.listings
  for all to authenticated using (public.is_admin()) with check (public.is_admin());

-- marketplace categories -----------------------------------------------------
drop policy if exists "marketplace categories public read" on public.marketplace_categories;
create policy "marketplace categories public read" on public.marketplace_categories
  for select using (true);

drop policy if exists "marketplace categories admin write" on public.marketplace_categories;
create policy "marketplace categories admin write" on public.marketplace_categories
  for all to authenticated using (public.is_admin()) with check (public.is_admin());

-- marketplace items ----------------------------------------------------------
drop policy if exists "marketplace items public read" on public.marketplace_items;
create policy "marketplace items public read" on public.marketplace_items
  for select using (published or public.is_admin());

drop policy if exists "marketplace items admin write" on public.marketplace_items;
create policy "marketplace items admin write" on public.marketplace_items
  for all to authenticated using (public.is_admin()) with check (public.is_admin());

-- pricing plans --------------------------------------------------------------
drop policy if exists "pricing plans public read" on public.pricing_plans;
create policy "pricing plans public read" on public.pricing_plans
  for select using (active or public.is_admin());

drop policy if exists "pricing plans admin write" on public.pricing_plans;
create policy "pricing plans admin write" on public.pricing_plans
  for all to authenticated using (public.is_admin()) with check (public.is_admin());

-- site settings --------------------------------------------------------------
drop policy if exists "site settings public read" on public.site_settings;
create policy "site settings public read" on public.site_settings
  for select using (true);

drop policy if exists "site settings admin write" on public.site_settings;
create policy "site settings admin write" on public.site_settings
  for all to authenticated using (public.is_admin()) with check (public.is_admin());

-- ----------------------------------------------------------------------------
-- Storage bucket for uploaded images (public read, admin-only writes)
-- ----------------------------------------------------------------------------
insert into storage.buckets (id, name, public, file_size_limit, allowed_mime_types)
values (
  'media',
  'media',
  true,
  5242880,
  array['image/jpeg', 'image/png', 'image/webp', 'image/gif', 'image/svg+xml', 'image/avif']
)
on conflict (id) do update
  set public = excluded.public,
      file_size_limit = excluded.file_size_limit,
      allowed_mime_types = excluded.allowed_mime_types;

drop policy if exists "media public read" on storage.objects;
create policy "media public read" on storage.objects
  for select using (bucket_id = 'media');

drop policy if exists "media admin insert" on storage.objects;
create policy "media admin insert" on storage.objects
  for insert to authenticated with check (bucket_id = 'media' and public.is_admin());

drop policy if exists "media admin update" on storage.objects;
create policy "media admin update" on storage.objects
  for update to authenticated using (bucket_id = 'media' and public.is_admin())
  with check (bucket_id = 'media' and public.is_admin());

drop policy if exists "media admin delete" on storage.objects;
create policy "media admin delete" on storage.objects
  for delete to authenticated using (bucket_id = 'media' and public.is_admin());
