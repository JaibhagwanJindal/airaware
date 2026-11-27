# AirAware

**AirAware** is a focused, single-screen AI environmental assistant that helps families and communities understand local urban air quality, interpret real pollution readings, and take practical, lower-emission daily actions in seconds.

**Live Production App:** [https://airaware-jaibhagwan.vercel.app/](https://airaware-jaibhagwan.vercel.app/)

---

## Key Features

- **Single-Screen Environmental Intelligence (`src/components/dashboard/AirAwareDashboard.tsx`):**
  - Answers three core questions without multi-page navigation bloat: *What is the air quality around me?*, *What does this mean for me?*, and *What should I do right now?*
  - Persists selected city and daily checklist progress locally in browser `localStorage` with zero account friction.
- **Live Air Quality & Indicative CPCB NAQI Engine (`src/services/air-quality/`):**
  - Powered by **Open-Meteo Air Quality API** (Copernicus CAMS modelled data, zero API key required) with optional **OpenAQ v3** physical monitoring station discovery.
  - Normalizes `PM2.5`, `PM10`, `NO₂`, `SO₂`, `CO` (`µg/m³` → `mg/m³`), and `O₃` to **Indicative CPCB NAQI (0–500)** using official piecewise linear breakpoints and the 3-pollutant minimum data rule.
  - Preserves missing pollutant values as `null` (`Not available`) and never fabricates live readings.
- **Location Intelligence & Collapsible Station Map (`src/services/locations/`, `src/components/maps/`):**
  - Submit-based global city search powered by Open-Meteo Geocoding & GeoNames.
  - Permission-gated browser geolocation (**Use GPS**).
  - Lazy-loaded Leaflet + OpenStreetMap view showing the selected location and verified OpenAQ monitoring stations (or an honest empty state when unavailable).
- **Grounded Gemini AI Assistant (`src/services/ai/`, `/api/ai/insights`, `/api/ai/ask`):**
  - Server-side `@google/genai` integration (`GEMINI_MODEL`, default `gemini-3-flash-preview`) with Zod-validated structured JSON outputs, anti-hallucination system instructions, inline Q&A (**Ask AirAware**), and on-demand AI explanations (**AI Refresh**).
- **Explicit Demo Mode:**
  - Illustrative sample dataset accessible via an explicit **Live / Demo** header toggle; never silently substitutes for failed live requests.
- **Security & Accessibility:**
  - Server-side API keys only, strict Zod coordinate/payload validation, per-IP sliding-window rate limiting (`src/lib/rate-limit.ts`), CSP/HSTS security headers (`next.config.ts`), single `<h1>` heading hierarchy, keyboard `Escape` focus return, and `aria-live` announcements.

---

## Technology Stack

- **Framework:** Next.js 15 (App Router), React 19, TypeScript (strict mode)
- **Styling & UI:** Tailwind CSS v4, Lucide React, Recharts, TanStack Query
- **Maps:** Leaflet + OpenStreetMap
- **AI & Validation:** `@google/genai`, Zod
- **Testing:** Vitest, React Testing Library, V8 Coverage

---

## Architecture Overview

```text
Browser (Next.js App Router + TanStack Query + Leaflet + localStorage)
  ├── /api/air-quality/*    ──► Rate Limiter + Zod Validator + Open-Meteo CAMS + TTL Cache
  ├── /api/locations/*      ──► Rate Limiter + Open-Meteo Geocoding + OpenAQ v3 Stations
  ├── /api/ai/*             ──► Rate Limiter + Zod Validator + Gemini Service (Grounded Context)
  └── /api/status           ──► Runtime Integration Readiness Flags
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
| `GEMINI_API_KEY` | For AI insights & Q&A | Server-side Google Gemini API key |
| `GEMINI_MODEL` | Default `gemini-3-flash-preview` | Configurable Gemini model ID |
| `OPENAQ_API_KEY` | Optional | Enables nearby physical monitoring station markers via OpenAQ v3 |

### 3. Run Locally

```bash
npm run dev
```

Open [http://localhost:3000](http://localhost:3000).

---

## Verification & Quality Checks

```bash
npm run typecheck          # Strict TypeScript validation
npm run lint               # ESLint checks
npm test                   # Vitest unit & integration suites (52 tests across 11 files)
npx vitest run --coverage  # V8 code coverage report
npm run build              # Production Next.js build
```

---

## Provider Attribution & Known Limitations

- **Air Quality & Forecast:** Modelled estimates via [Open-Meteo Air Quality API](https://open-meteo.com/en/docs/air-quality-api) (Copernicus CAMS). Modelled grid estimates differ from localized roadside physical sensors.
- **Geocoding:** Powered by Open-Meteo Geocoding & GeoNames.
- **Maps:** `© OpenStreetMap contributors`.
- **CPCB NAQI Note:** Real-time hourly values are evaluated against CPCB breakpoints as an **Indicative CPCB NAQI (0–500)** estimate for timely guidance; official CPCB daily bulletins use 24-hour (or 8-hour for CO/O₃) averaging windows.
