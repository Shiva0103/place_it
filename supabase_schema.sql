-- ========================================================
-- PICKIT HYPERLOCAL PLATFORM: POSTGRESQL / SUPABASE SCHEMA
-- Run this in your Supabase SQL Editor (Idempotent / Safe to Re-Run)
-- ========================================================

-- 1. Enable UUID Extension
create extension if not exists "uuid-ossp";

-- 2. SHOPS TABLE
create table if not exists public.shops (
  id text primary key,
  name text not null,
  category text not null,
  category_label text,
  rating numeric default 5.0,
  review_count integer default 0,
  address text not null,
  area text,
  city text default 'Bengaluru',
  pincode text,
  landmark text,
  lat double precision not null,
  lng double precision not null,
  phone text not null,
  whatsapp_number text not null,
  is_verified boolean default true,
  is_active boolean default true,
  banner_image text,
  open_time text default '08:00',
  close_time text default '22:00',
  is_open boolean default true,
  description text,
  specialities jsonb default '[]'::jsonb,
  sample_catalog jsonb default '[]'::jsonb,
  min_delivery_time_mins integer default 30,
  owner_id text,
  owner_name text,
  owner_email text,
  owner_phone text,
  created_at timestamp with time zone default timezone('utc'::text, now()) not null
);

alter table public.shops add column if not exists pincode text;
alter table public.shops add column if not exists landmark text;
alter table public.shops add column if not exists min_delivery_time_mins integer default 30;

-- 3. ORDERS TABLE
create table if not exists public.orders (
  id text primary key,
  order_number text not null,
  customer_id text,
  customer_name text not null,
  customer_phone text not null,
  customer_email text,
  customer_address text not null,
  customer_area text default 'Indiranagar',
  customer_lat double precision not null,
  customer_lng double precision not null,
  shop_id text references public.shops(id) on delete set null,
  shop_name text not null,
  shop_phone text not null,
  shop_whatsapp text not null,
  shop_address text not null,
  shop_lat double precision not null,
  shop_lng double precision not null,
  items_text text not null,
  items_list jsonb default '[]'::jsonb,
  parcel_type text default 'small_packet',
  parcel_weight_kg numeric default 1.0,
  estimated_delivery_fee numeric default 50.0,
  delivery_notes text,
  delivery_partner_id text,
  delivery_partner_name text,
  delivery_partner_phone text,
  status text not null default 'pending_vendor_accept',
  timeline jsonb default '[]'::jsonb,
  created_at timestamp with time zone default timezone('utc'::text, now()) not null,
  updated_at timestamp with time zone default timezone('utc'::text, now()) not null
);

alter table public.orders add column if not exists customer_area text default 'Indiranagar';

-- 4. NON-CONFIDENTIAL USERS PROFILES TABLE (No passwords or super_admin secrets)
create table if not exists public.profiles (
  id text primary key,
  name text not null,
  email text unique not null,
  phone text not null,
  role text not null check (role in ('customer', 'store_owner', 'delivery_agent')),
  assigned_shop_id text,
  vehicle_type text,
  vehicle_number text,
  address text,
  area text,
  city text,
  pincode text,
  lat double precision,
  lng double precision,
  is_verified boolean default true,
  is_active boolean default true,
  created_at timestamp with time zone default timezone('utc'::text, now()) not null
);

alter table public.profiles add column if not exists address text;
alter table public.profiles add column if not exists area text;
alter table public.profiles add column if not exists city text;
alter table public.profiles add column if not exists pincode text;
alter table public.profiles add column if not exists lat double precision;
alter table public.profiles add column if not exists lng double precision;
alter table public.profiles add column if not exists is_verified boolean default true;
alter table public.profiles add column if not exists is_active boolean default true;

-- Drop old strict foreign key on assigned_shop_id if present from earlier schema
do $$
declare
  fk_name text;
begin
  select tc.constraint_name into fk_name
  from information_schema.table_constraints tc
  join information_schema.key_column_usage kcu
    on tc.constraint_name = kcu.constraint_name
   and tc.table_schema = kcu.table_schema
  where tc.constraint_type = 'FOREIGN KEY'
    and tc.table_schema = 'public'
    and tc.table_name = 'profiles'
    and kcu.column_name = 'assigned_shop_id'
  limit 1;
  if fk_name is not null then
    execute 'alter table public.profiles drop constraint ' || quote_ident(fk_name);
  end if;
end $$;

-- 5. ADMIN-MANAGED SERVICE AREAS & PLATFORM SETTINGS
create table if not exists public.service_areas (
  id text primary key,
  name text not null,
  address text not null,
  area text not null,
  city text default 'Bengaluru',
  pincode text,
  lat double precision not null,
  lng double precision not null,
  created_at timestamp with time zone default timezone('utc'::text, now()) not null
);

create table if not exists public.platform_settings (
  id text primary key default 'default',
  app_name text default 'PickIt',
  tagline text,
  support_phone text,
  support_whatsapp text,
  support_email text,
  default_city text default 'Bengaluru',
  banner_notice text,
  updated_at timestamp with time zone default timezone('utc'::text, now()) not null
);

-- 6. ENABLE REALTIME SYNC (Idempotent)
do $$
begin
  if exists (select 1 from pg_publication where pubname = 'supabase_realtime') then
    begin
      alter publication supabase_realtime add table public.shops;
    exception when duplicate_object then null;
    end;
    begin
      alter publication supabase_realtime add table public.orders;
    exception when duplicate_object then null;
    end;
    begin
      alter publication supabase_realtime add table public.profiles;
    exception when duplicate_object then null;
    end;
    begin
      alter publication supabase_realtime add table public.service_areas;
    exception when duplicate_object then null;
    end;
    begin
      alter publication supabase_realtime add table public.platform_settings;
    exception when duplicate_object then null;
    end;
  end if;
end $$;

-- 7. ROW LEVEL SECURITY (RLS) POLICIES (Idempotent)
alter table public.shops enable row level security;
alter table public.orders enable row level security;
alter table public.profiles enable row level security;
alter table public.service_areas enable row level security;
alter table public.platform_settings enable row level security;

drop policy if exists "Public shops are viewable by everyone" on public.shops;
drop policy if exists "Enable all access for shops" on public.shops;
create policy "Enable all access for shops" on public.shops for all using (true) with check (true);

drop policy if exists "Enable all access for orders" on public.orders;
create policy "Enable all access for orders" on public.orders for all using (true) with check (true);

drop policy if exists "Enable all access for profiles" on public.profiles;
create policy "Enable all access for profiles" on public.profiles for all using (true) with check (true);

drop policy if exists "Enable all access for service_areas" on public.service_areas;
create policy "Enable all access for service_areas" on public.service_areas for all using (true) with check (true);

drop policy if exists "Enable all access for platform_settings" on public.platform_settings;
create policy "Enable all access for platform_settings" on public.platform_settings for all using (true) with check (true);
