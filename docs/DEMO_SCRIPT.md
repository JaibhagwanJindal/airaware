# AirAware — Demo Video Walkthrough Script (2:30 – 3:00)

**Target Duration:** ~2 minutes 45 seconds  
**Recommended Screen Size:** 1440×900 desktop browser + 390px mobile responsive preview

---

### 0:00 – 0:25 · Problem & Product Introduction
- **Visual:** Open AirAware at `http://localhost:3000` (or deployed Vercel URL) showing the main Overview dashboard for New Delhi / Gurugram.
- **Narration:**
  > "Severe winter smog turns everyday family choices—morning walks, school commutes, and opening windows—into guesswork. AirAware is an environmental intelligence platform that turns verified pollution data into clear, actionable routines without ever fabricating readings."

### 0:25 – 0:55 · Live AQI, Pollutant Breakdown & Location Intelligence
- **Visual:** Point out the CPCB NAQI gauge, `MODELLED ESTIMATE` source badge, UTC timestamps, and 6 pollutant cards (`PM2.5`, `PM10`, `NO₂`, `SO₂`, `CO`, `O₃`). Open the **Location Intelligence** popover, search for `Gurugram`, select it, and scroll down to the interactive **OpenStreetMap** pollution map.
- **Narration:**
  > "All live data comes from Open-Meteo's Copernicus CAMS air-quality API through a provider-independent backend, normalized to the Indian CPCB NAQI 0–500 scale. We clearly label modelled estimates versus station readings, preserve unavailable sensors as 'Not available,' and let users search cities globally or use browser geolocation."

### 0:55 – 1:25 · Historical Analytics & Forecasts
- **Visual:** Toggle between **7D History**, **24H Past**, and **24H Forecast** tabs on the trend chart, highlighting the delta badge against the prior multi-day average.
- **Narration:**
  > "Historical observations and modelled forecasts stay clearly separated so families can compare today's air against the past seven days before planning outdoor time."

### 1:25 – 2:00 · Gemini AI Grounded Assistant & Personalized Recommendations
- **Visual:** Click **Ask Gemini AI** to open the slide-over drawer. Show the structured breakdown (`Key Pollutants`, `Activity Guidance`, `Data Limitations`) and ask: *"Is it safe to go for a morning run today?"* Close or scroll to show the updated **Personalized Recommendations** tabs (`Outdoor Activities`, `Indoor Protection`, `Travel`, `Home Environment`) and toggle items on the **Daily Action Checklist**.
- **Narration:**
  > "Our Gemini 2.5 Flash integration receives only verified pollutants, timestamps, historical deltas, and the user's routine preferences—never inventing numbers. It answers everyday questions in plain language and updates practical indoor, outdoor, travel, and home guidance."

### 2:00 – 2:35 · Authentication, Saved Locations, AQI Alerts & Notifications
- **Visual:** Open **Sign in**, log in with an account, navigate to **Settings**, save a location as default, set an AQI alert rule (e.g., `AQI ≥ 200`), click **Check alerts now**, and open the **Notification Centre** bell icon to show the unread alert badge and mark-as-read action.
- **Narration:**
  > "With Supabase Auth and Row Level Security, users can sign in, save multiple cities, customize activity and sensitivity preferences, configure AQI threshold alerts with cooldown protection, and review notifications in-app."

### 2:35 – 2:50 · Mobile Responsiveness & Closing
- **Visual:** Resize browser to mobile width (~390px), open the mobile navigation drawer, and return to the clean Overview.
- **Narration:**
  > "AirAware works cleanly across desktop and mobile, keeping families informed, safe, and empowered to reduce everyday exposure and emissions. Thank you."
