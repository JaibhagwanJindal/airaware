# AirAware

AirAware is an AI-powered environmental intelligence platform helping families and communities understand urban air pollution, inspect historical trends, and adopt practical lower-emission daily routines.

## Phase 2 Architecture & Features

- **Provider-Independent AQI Service (`src/services/air-quality/`):**
  - Default live provider: **Open-Meteo Air Quality API** (Copernicus CAMS modelled data, no API key required).
  - Optional station provider: **OpenAQ v3 API** (physical monitoring station discovery when `OPENAQ_API_KEY` is configured).
  - Normalizes `PM2.5`, `PM10`, `NO₂`, `SO₂`, `CO` (converted from `µg/m³` to `mg/m³`), and `O₃` to the **Indian CPCB NAQI (0–500)** standard using official linear breakpoint sub-indices and the 3-pollutant minimum data rule.
  - Missing pollutants are preserved as `null` ("Not available") and never coerced to zero.
- **Location Intelligence & Map (`src/services/locations/`, `src/components/maps/`):**
  - Global city search via Open-Meteo Geocoding (GeoNames attribution).
  - Permission-gated browser geolocation ("Use My Location").
  - Interactive Leaflet + OpenStreetMap map displaying selected location markers and supported monitoring stations (no fabricated heatmaps or fake stations).
- **Gemini AI Grounded Assistant (`src/services/ai/`, `/api/ai/insights`, `/api/ai/ask`):**
  - Server-side `@google/genai` integration (`GEMINI_MODEL`, default `gemini-2.5-flash`) with Zod-validated structured JSON outputs, system-level anti-hallucination grounding, payload size caps, timeouts, and per-client rate limiting.
- **Historical Analytics & Supabase Persistence (`supabase/migrations/001_airaware_phase2.sql`):**
  - 7-day historical archive, 24-hour past trend, and separated 24-hour forecast chart.
  - Optional Supabase PostgreSQL persistence for `locations`, deduplicated `air_quality_readings`, and non-sensitive `ai_insights`.
- **Explicit Demo Mode:**
  - Phase 1 demo mode remains available via an explicit toggle in the top bar and never silently substitutes for failed live requests.

## Tech Stack

- Next.js 15 (App Router) & React 19
- TypeScript (strict mode)
- Tailwind CSS v4, Lucide React, Recharts, TanStack Query
- Leaflet + OpenStreetMap
- `@google/genai`, `@supabase/supabase-js`, Zod
- Vitest & React Testing Library

## Environment Configuration

Copy `.env.example` to `.env.local`:

```bash
cp .env.example .env.local
```

Variables in `.env.example`:

- `AIR_QUALITY_PROVIDER=open-meteo` (works out of the box with no key)
- `OPENAQ_API_KEY=` (optional; enables nearby physical station markers via OpenAQ v3)
- `GEMINI_API_KEY=` (server-side key for `/api/ai/insights` and `/api/ai/ask`)
- `GEMINI_MODEL=gemini-2.5-flash` (configurable Gemini model identifier)
- `NEXT_PUBLIC_SUPABASE_URL=`, `NEXT_PUBLIC_SUPABASE_ANON_KEY=`, `SUPABASE_SERVICE_ROLE_KEY=` (optional; enables Supabase persistence)

## Supabase Database Migration

Apply [001_airaware_phase2.sql](supabase/migrations/001_airaware_phase2.sql) in your Supabase SQL editor or via `supabase db push` to create the `locations`, `air_quality_readings`, and `ai_insights` tables with UTC timestamps and deduplication indexes.

## Local Setup & Verification

```bash
npm install
npm run dev
```

Verification scripts:

```bash
npm run typecheck
npm run lint
npm test
npm run build
```

## Provider Attribution & Data Limitations

- **Air Quality & Forecast:** Modelled hourly and current estimates provided by [Open-Meteo Air Quality API](https://open-meteo.com/en/docs/air-quality-api) (Copernicus Atmosphere Monitoring Service). Modelled grid estimates differ from localized physical ground monitors.
- **Geocoding:** Powered by Open-Meteo Geocoding & GeoNames.
- **Map Tiles:** `© OpenStreetMap contributors`.
- **CPCB NAQI Note:** Real-time hourly values are evaluated against CPCB breakpoints for timely guidance; official CPCB daily bulletins use 24-hour (or 8-hour for CO/O₃) averaging windows.
