# AirAware

AirAware is an environmental intelligence companion designed to help families and communities understand urban air pollution and choose practical, lower-emission daily routines.

## Phase 1 Scope

- **Responsive Dashboard Shell:** Desktop sidebar + mobile slide-over navigation drawer across Overview, Air Quality, Insights, Recommendations, Community, and Settings views.
- **Current Air Quality & 6-Tier Scale:** Semicircular AQI indicator, category classification (`Good`, `Satisfactory`, `Moderate`, `Poor`, `Very Poor`, `Severe`), health status summary, and explicit demo-data labelling.
- **Six-Pollutant Breakdown:** Cards for `PM2.5`, `PM10`, `NO₂`, `SO₂`, `CO`, and `O₃` with units, status indicators, and contextual notes.
- **Hourly AQI Trend Chart:** Responsive Recharts area chart with interactive tooltips over illustrative hourly curves.
- **AI Insight Explorer (Demo Mode):** Dedicated example insight banner and slide-over explorer drawer with scenario drivers and prototype Q&A (Gemini API connects in Phase 2).
- **Personalized Recommendations & Checklist:** Filterable recommendations (`Outdoor Activities`, `Indoor Protection`, `Travel`, `Home Environment`) with expandable "Why this helps" cards, plus an interactive daily action checklist with live progress bar and reset control.
- **Community & Environmental Awareness:** Illustrative neighborhood initiatives and educational micro-guides without fabricated community statistics.

## Tech Stack

- Next.js 15 (App Router) & React 19
- TypeScript (strict mode)
- Tailwind CSS v4
- Lucide React, Recharts, Zod
- Vitest & React Testing Library

## Local Setup

No external API keys are required to run Phase 1.

```bash
npm install
npm run dev
```

Open [http://localhost:3000](http://localhost:3000).

Optionally copy `.env.example` to `.env.local` in preparation for Phase 2 integrations:

```bash
cp .env.example .env.local
```

## Verification Scripts

```bash
npm run typecheck   # TypeScript check
npm run lint        # ESLint check
npm test            # Vitest unit & component tests
npm run build       # Production Next.js build
```

## Project Structure

```text
src/
  app/
    layout.tsx
    page.tsx
    globals.css
  components/
    charts/
    dashboard/
    layout/
    recommendations/
    ui/
    __tests__/
  lib/
    aqi-utils.ts
    demo-data.ts
    utils.ts
  types/
    air-quality.ts
```

## Data Integrity Note

Phase 1 uses structured illustrative sample datasets in `src/lib/demo-data.ts`. It does **not** fetch live AQI, weather, or location feeds, and it does **not** invoke Gemini. Phase 2 will introduce provider-independent live AQI adapters, Gemini explanations grounded strictly in fetched readings, and Supabase persistence.
