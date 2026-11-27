-- AirAware Phase 3 Schema: Authentication-backed profiles, saved locations, AQI alerts, notifications, and AI conversations.
-- Table names are prefixed with airaware_ to avoid collisions in shared Supabase projects.

-- Controlled read/insert on shared locations so authenticated users can save new locations via RLS
drop policy if exists "locations_select_all" on public.locations;
create policy "locations_select_all"
  on public.locations for select
  to anon, authenticated
  using (true);

drop policy if exists "locations_insert_authenticated" on public.locations;
create policy "locations_insert_authenticated"
  on public.locations for insert
  to authenticated
  with check (true);

drop policy if exists "readings_select_all" on public.air_quality_readings;
create policy "readings_select_all"
  on public.air_quality_readings for select
  to anon, authenticated
  using (true);

-- 1. User Profiles & Preferences
create table if not exists public.airaware_profiles (
  id uuid primary key references auth.users(id) on delete cascade,
  display_name text not null default '',
  email text,
  preferred_location_id uuid references public.locations(id) on delete set null,
  preferred_aqi_standard text not null default 'CPCB NAQI (0–500)',
  notification_preferences jsonb not null default '{"inApp": true, "email": false, "frequency": "6h"}'::jsonb,
  activity_preferences jsonb not null default '{"activities": ["walking", "commute"], "sensitivityLevel": "standard"}'::jsonb,
  created_at timestamptz not null default timezone('utc', now()),
  updated_at timestamptz not null default timezone('utc', now())
);

alter table public.airaware_profiles enable row level security;

drop policy if exists "airaware_profiles_select_own" on public.airaware_profiles;
create policy "airaware_profiles_select_own"
  on public.airaware_profiles for select
  to authenticated
  using (auth.uid() = id);

drop policy if exists "airaware_profiles_insert_own" on public.airaware_profiles;
create policy "airaware_profiles_insert_own"
  on public.airaware_profiles for insert
  to authenticated
  with check (auth.uid() = id);

drop policy if exists "airaware_profiles_update_own" on public.airaware_profiles;
create policy "airaware_profiles_update_own"
  on public.airaware_profiles for update
  to authenticated
  using (auth.uid() = id)
  with check (auth.uid() = id);

-- 2. Saved Locations
create table if not exists public.airaware_saved_locations (
  id uuid primary key default gen_random_uuid(),
  user_id uuid not null references auth.users(id) on delete cascade,
  location_id uuid not null references public.locations(id) on delete cascade,
  label text,
  is_default boolean not null default false,
  created_at timestamptz not null default timezone('utc', now()),
  unique (user_id, location_id)
);

create index if not exists idx_airaware_saved_locations_user
  on public.airaware_saved_locations (user_id, created_at desc);

alter table public.airaware_saved_locations enable row level security;

drop policy if exists "airaware_saved_locations_own" on public.airaware_saved_locations;
create policy "airaware_saved_locations_own"
  on public.airaware_saved_locations for all
  to authenticated
  using (auth.uid() = user_id)
  with check (auth.uid() = user_id);

-- 3. Air Quality Alerts
create table if not exists public.airaware_alerts (
  id uuid primary key default gen_random_uuid(),
  user_id uuid not null references auth.users(id) on delete cascade,
  location_id uuid not null references public.locations(id) on delete cascade,
  aqi_standard text not null default 'CPCB NAQI (0–500)',
  threshold integer not null check (threshold between 50 and 500),
  frequency text not null default '6h' check (frequency in ('1h', '6h', '24h')),
  enabled boolean not null default true,
  notification_channel text not null default 'in_app' check (notification_channel in ('in_app', 'email', 'both')),
  last_triggered_at timestamptz,
  created_at timestamptz not null default timezone('utc', now()),
  updated_at timestamptz not null default timezone('utc', now()),
  unique (user_id, location_id)
);

create index if not exists idx_airaware_alerts_user
  on public.airaware_alerts (user_id, enabled);

alter table public.airaware_alerts enable row level security;

drop policy if exists "airaware_alerts_own" on public.airaware_alerts;
create policy "airaware_alerts_own"
  on public.airaware_alerts for all
  to authenticated
  using (auth.uid() = user_id)
  with check (auth.uid() = user_id);

-- 4. In-App Notifications
create table if not exists public.airaware_notifications (
  id uuid primary key default gen_random_uuid(),
  user_id uuid not null references auth.users(id) on delete cascade,
  type text not null check (type in ('aqi_alert', 'system')),
  title text not null,
  message text not null,
  location_id uuid references public.locations(id) on delete set null,
  related_alert_id uuid references public.airaware_alerts(id) on delete set null,
  read_at timestamptz,
  created_at timestamptz not null default timezone('utc', now())
);

create index if not exists idx_airaware_notifications_user_created
  on public.airaware_notifications (user_id, created_at desc);

alter table public.airaware_notifications enable row level security;

drop policy if exists "airaware_notifications_own" on public.airaware_notifications;
create policy "airaware_notifications_own"
  on public.airaware_notifications for all
  to authenticated
  using (auth.uid() = user_id)
  with check (auth.uid() = user_id);

-- 5. AI Conversations & Messages
create table if not exists public.airaware_conversations (
  id uuid primary key default gen_random_uuid(),
  user_id uuid not null references auth.users(id) on delete cascade,
  title text not null,
  location_name text,
  created_at timestamptz not null default timezone('utc', now()),
  updated_at timestamptz not null default timezone('utc', now())
);

create index if not exists idx_airaware_conversations_user
  on public.airaware_conversations (user_id, updated_at desc);

alter table public.airaware_conversations enable row level security;

drop policy if exists "airaware_conversations_own" on public.airaware_conversations;
create policy "airaware_conversations_own"
  on public.airaware_conversations for all
  to authenticated
  using (auth.uid() = user_id)
  with check (auth.uid() = user_id);

create table if not exists public.airaware_messages (
  id uuid primary key default gen_random_uuid(),
  conversation_id uuid not null references public.airaware_conversations(id) on delete cascade,
  user_id uuid not null references auth.users(id) on delete cascade,
  role text not null check (role in ('user', 'assistant')),
  content text not null,
  metadata jsonb not null default '{}'::jsonb,
  created_at timestamptz not null default timezone('utc', now())
);

create index if not exists idx_airaware_messages_conv
  on public.airaware_messages (conversation_id, created_at asc);

alter table public.airaware_messages enable row level security;

drop policy if exists "airaware_messages_own" on public.airaware_messages;
create policy "airaware_messages_own"
  on public.airaware_messages for all
  to authenticated
  using (auth.uid() = user_id)
  with check (auth.uid() = user_id);
