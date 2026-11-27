-- AirAware Phase 2 Schema
-- Stores resolved locations, normalized air quality readings, and grounded AI insights.

create extension if not exists pgcrypto;

create table if not exists public.locations (
  id uuid primary key default gen_random_uuid(),
  name text not null,
  latitude double precision not null check (latitude between -90 and 90),
  longitude double precision not null check (longitude between -180 and 180),
  country text,
  region text,
  created_at timestamptz not null default timezone('utc', now())
);

create unique index if not exists idx_locations_coords_unique
  on public.locations ((round(latitude::numeric, 3)), (round(longitude::numeric, 3)));

create table if not exists public.air_quality_readings (
  id uuid primary key default gen_random_uuid(),
  location_id uuid not null references public.locations(id) on delete cascade,
  provider text not null,
  source_type text not null check (source_type in ('station', 'modelled', 'forecast', 'historical')),
  aqi_value integer check (aqi_value is null or (aqi_value between 0 and 500)),
  aqi_standard text not null,
  aqi_category text,
  pm25 double precision check (pm25 is null or pm25 >= 0),
  pm10 double precision check (pm10 is null or pm10 >= 0),
  no2 double precision check (no2 is null or no2 >= 0),
  so2 double precision check (so2 is null or so2 >= 0),
  co double precision check (co is null or co >= 0),
  o3 double precision check (o3 is null or o3 >= 0),
  unit_metadata jsonb not null default '{}'::jsonb,
  measured_at timestamptz not null,
  fetched_at timestamptz not null default timezone('utc', now()),
  created_at timestamptz not null default timezone('utc', now())
);

create unique index if not exists idx_readings_dedup
  on public.air_quality_readings (location_id, provider, measured_at);

create index if not exists idx_readings_location_measured
  on public.air_quality_readings (location_id, measured_at desc);

create table if not exists public.ai_insights (
  id uuid primary key default gen_random_uuid(),
  location_id uuid references public.locations(id) on delete set null,
  reading_reference text not null,
  insight_type text not null check (insight_type in ('overview', 'qa')),
  response_data jsonb not null,
  model text not null,
  created_at timestamptz not null default timezone('utc', now())
);

create index if not exists idx_ai_insights_location_created
  on public.ai_insights (location_id, created_at desc);
