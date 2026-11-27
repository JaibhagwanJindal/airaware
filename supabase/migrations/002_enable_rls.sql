-- Enable Row Level Security on AirAware tables so all writes and privileged reads stay server-side via service_role.
alter table public.locations enable row level security;
alter table public.air_quality_readings enable row level security;
alter table public.ai_insights enable row level security;
