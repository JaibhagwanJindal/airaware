# AirAware

**AirAware** is an AI-powered environmental intelligence platform that helps families and communities understand urban air pollution, interpret real readings, track historical trends, configure pollution threshold alerts, and adopt lower-emission daily routines.

---

## Key Features

- **Live Air Quality & CPCB NAQI Engine (`src/services/air-quality/`):**
  - Provider-independent adapter architecture defaulting to **Open-Meteo Air Quality API** (Copernicus CAMS modelled data, zero API key required) plus optional **OpenAQ v3** physical monitoring station discovery.
  - Normalizes `PM2.5`, `PM10`, `NO₂`, `SO₂`, `CO` (`µg/m³` → `mg/m³`), and `O₃` to the **Indian CPCB NAQI (0–500)** scale using official piecewise linear breakpoints and the 3-pollutant minimum data rule.
  - Missing pollutant readings are preserved as `null` (`Not available`) and never coerced to zero.
- **Location Intelligence & Interactive Map (`src/services/locations/`, `src/components/maps/`):**
  - Global city search powered by Open-Meteo Geocoding & GeoNames.
  - Permission-gated browser geolocation (**Use My Location**).
  - Lazy-loaded Leaflet + OpenStreetMap map showing selected locations and supported monitoring stations (no fabricated heatmaps or fake stations).
- **Historical Analytics & Forecasts (`src/components/charts/HistoricalTrendPanel.tsx`):**
  - Clear separation between 7-day historical daily averages, 24-hour historical trends, and 24-hour modelled forecasts, with delta comparisons.
- **Grounded Gemini AI Assistant (`src/services/ai/`, `/api/ai/insights`, `/api/ai/ask`):**
  - Server-side `@google/genai` integration (`GEMINI_MODEL`, default `gemini-2.5-flash`) with Zod-validated structured JSON outputs, anti-hallucination system instructions, multi-turn conversation context, rate limiting, and payload caps.
- **Authentication, Personalization & Saved Locations (Supabase Auth + RLS):**
  - Email/password registration, login, password reset, and logout via `@supabase/ssr`.
  - User-owned preferences (display name, activity interests, non-medical sensitivity preference), up to 10 saved locations with default city selection, and persisted AI conversations.
- **AQI Threshold Alerts & Notification Centre (`src/services/alerts/`, `/api/cron/evaluate-alerts`):**
  - Configurable AQI thresholds (50–500) with cooldown windows (`1h`, `6h`, `24h`), freshness checks (never triggers on stale/missing data), in-app notification centre, manual "Check alerts now" trigger, scheduled Vercel Cron route (`vercel.json`), and optional Resend email alerts.
- **Explicit Demo Mode:**
  - Phase 1 illustrative demo mode remains accessible via an explicit top-bar toggle and never silently substitutes for failed live requests.

---

## Technology Stack

- **Framework:** Next.js 15 (App Router), React 19, TypeScript (strict mode)
- **Styling & UI:** Tailwind CSS v4, Lucide React, Recharts, TanStack Query
- **Maps:** Leaflet + OpenStreetMap
- **AI & Validation:** `@google/genai`, Zod
- **Database & Auth:** Supabase PostgreSQL, Supabase Auth (`@supabase/ssr`), Row Level Security
- **Testing:** Vitest, React Testing Library

---

## Architecture Overview

```text
Browser (Next.js App Router + TanStack Query + Leaflet)
  ├── /api/air-quality/*    ──► Provider Adapter (Open-Meteo CAMS) + TTL Cache + CPCB Normalizer
  ├── /api/locations/*      ──► Open-Meteo Geocoding + OpenAQ v3 Stations
  ├── /api/ai/*             ──► Rate Limiter + Zod Validator + Gemini Service (Grounded Context)
  ├── /api/user/*           ──► Supabase Auth (Cookie Session) + RLS User Tables
  └── /api/cron/*           ──► CRON_SECRET Auth + Alert Evaluator + In-App / Resend Notifications
```

---

## Local Development Setup

### 1. Install Dependencies

```bash
npm install
```

### 2. Configure Environment Variables

Copy `.env.example` to `.env.local`:

```bash
cp .env.example .env.local
```

| Variable | Required? | Purpose |
| :--- | :--- | :--- |
| `AIR_QUALITY_PROVIDER` | Default `open-meteo` | Active AQI provider adapter (`open-meteo` needs no key) |
| `OPENAQ_API_KEY` | Optional | Enables nearby physical monitoring station markers via OpenAQ v3 |
| `GEMINI_API_KEY` | For AI insights/Q&A | Server-side Google Gemini API key |
| `GEMINI_MODEL` | Default `gemini-2.5-flash` | Configurable Gemini model ID |
| `NEXT_PUBLIC_SUPABASE_URL` | For Auth/DB | Supabase project URL |
| `NEXT_PUBLIC_SUPABASE_ANON_KEY` | For Auth/DB | Supabase public/publishable anon key |
| `SUPABASE_SERVICE_ROLE_KEY` | For server persistence & cron | Server-only Supabase service role key (never expose to client) |
| `CRON_SECRET` | For scheduled alerts | Bearer secret protecting `/api/cron/evaluate-alerts` |
| `RESEND_API_KEY` | Optional | Resend API key for email threshold alerts |
| `RESEND_FROM_EMAIL` | Optional | Verified sender email address in Resend |

### 3. Apply Supabase Database Migrations

Run the SQL files in `supabase/migrations/` in order via the Supabase SQL Editor (or `supabase db push`):

1. [001_airaware_phase2.sql](supabase/migrations/001_airaware_phase2.sql) — `locations`, `air_quality_readings`, `ai_insights`
2. [002_enable_rls.sql](supabase/migrations/002_enable_rls.sql) — Enables Row Level Security on shared tables
3. [003_airaware_phase3.sql](supabase/migrations/003_airaware_phase3.sql) — `airaware_profiles`, `airaware_saved_locations`, `airaware_alerts`, `airaware_notifications`, `airaware_conversations`, `airaware_messages` + per-user RLS policies (`auth.uid()`)

If email confirmation is enabled in Supabase Auth, configure your Site URL and Redirect URLs under **Authentication → URL Configuration** in the Supabase Dashboard.

### 4. Run Locally

```bash
npm run dev
```

Open [http://localhost:3000](http://localhost:3000).

---

## Verification & Quality Checks

```bash
npm run typecheck   # Strict TypeScript validation
npm run lint        # ESLint checks
npm test            # Vitest unit & integration suites
npm run build       # Production Next.js build
```

---

## Vercel Deployment Instructions

1. Import the public GitHub repository `JaibhagwanJindal/airaware` into Vercel.
2. Add the environment variables from `.env.example` in **Vercel Project Settings → Environment Variables**.
3. Ensure `vercel.json` is present (`0 */6 * * *` schedule on `/api/cron/evaluate-alerts`, compatible with Vercel Hobby/Pro plans; Hobby allows daily crons—adjust schedule to `0 6 * * *` if deploying on Vercel Hobby).
4. Add your deployed Vercel URL (`https://<your-app>.vercel.app`) to Supabase **Authentication → URL Configuration → Redirect URLs**.
5. Trigger deployment and verify `/api/status` reports active integrations.

---

## Scheduled Alert Execution Note

- [vercel.json](vercel.json) configures `/api/cron/evaluate-alerts` protected by `Authorization: Bearer <CRON_SECRET>`.
- Note: Vercel Hobby plans limit cron frequency to once per day; adjust the cron expression if needed for Hobby tier, or use the in-app **"Check alerts now"** button (`POST /api/user/alerts/evaluate`) for immediate on-demand evaluation.

---

## Provider Attribution & Known Limitations

- **Air Quality & Forecast:** Modelled estimates via [Open-Meteo Air Quality API](https://open-meteo.com/en/docs/air-quality-api) (Copernicus CAMS). Modelled grid estimates differ from localized roadside physical sensors.
- **Geocoding:** Powered by Open-Meteo Geocoding & GeoNames.
- **Maps:** `© OpenStreetMap contributors`.
- **CPCB NAQI Note:** Real-time hourly values are evaluated against CPCB breakpoints for timely guidance; official CPCB daily bulletins use 24-hour (or 8-hour for CO/O₃) averaging windows.
- **Demo Video Script:** See [docs/DEMO_SCRIPT.md](docs/DEMO_SCRIPT.md).
