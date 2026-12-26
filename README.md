# Kisan Mitra

A bilingual agricultural workspace and educational project by Atharva Sharma, B.Tech CSE, SRM University-AP.

## Features

- Responsive dashboard with location, forecast, verified market-record counts and pending tasks.
- Weather from Open-Meteo, with resolved location, daily maxima and an optional 3D simulation. Sample weather is explicitly labeled and never triggers forecast alerts.
- Government mandi snapshots through a server-only data.gov.in proxy; modal/minimum spread is not profit. Search, filter, sort, compare and export visible rows as CSV. Missing crop records are separately labeled demo values. No artificial ticker.
- Crop, soil, schemes and irrigation reference tools. Estimates and symptom information are educational—not a confirmed diagnosis or instructions for chemical application.
- Farm profile and dated notebook with completed/pending filters and CSV export. Profile, selected region, language and tasks are local browser data, not cloud-synced.
- Local reference assistant, optional server-side Gemini chat (short conversation context), browser-dependent speech recognition/read-aloud.
- Opt-in crop-photo review: crop images are resized on-device; submitting sends the JPEG and optional context to the configured AI provider. No photo is saved by Kisan Mitra. AI suggestions are not confirmed diagnoses; provider data handling is subject to the provider's terms.
- Installable PWA shell on HTTPS. After an online load, the app shell and notebook work offline. Live weather/market/AI need the network; bundled charts and fonts are cached after the online load; 3D and speech still depend on browser capabilities.

## Run locally

```bash
npm ci
npm run dev
npm test
npm run build
```

Vite serves the browser app. For serverless routes use Vercel's development environment or deploy a preview. The app intentionally uses labeled demo data and local reference mode if server routes are unavailable.

## Deploy / configure Vercel

The root `api/` folder contains Node serverless endpoints. Set server-only environment variables in the Vercel project settings (never prefix secrets with VITE_ or add them to source):

| Variable | Purpose |
| --- | --- |
| DATA_GOV_IN_API_KEY | Enables government mandi data. Obtain your own key and rotate any formerly exposed key. |
| GEMINI_API_KEY | Provider credential for text and image review. |
| GEMINI_MODEL | Optional configured Gemini model ID, default gemini-2.5-flash. Use an available text/image-capable model. |
| KISAN_AI_ENABLED | Set to 1 only once quota and abuse protection are configured. AI defaults to disabled. |

Redeploy after adding variables. Test `GET /api/assistant` (availability without key disclosure) and `GET /api/mandi?state=Madhya%20Pradesh` (configured government data). Never use the demo numbers for transactions or field decisions.

### Security and operational boundaries

Keys are server-only; the former browser key setting is removed and its legacy localStorage entry cleared. **Rotate/revoke the old mandi key in your provider account**, because removal from the current version does not remove it from Git history. AI is off by default and guarded by validation, request timeouts, same-origin checks and best-effort instance-local request limits. Those are not durable authentication or distributed rate limiting. Before enabling public AI, enforce provider spending limits and a durable Vercel Firewall/rate-limiting policy. Do not send personal information in prompts or photos. No authentication, cross-device syncing or verified agricultural expert diagnosis is implemented.

Market results average the available records (up to 150) for selected crops and region; they do not represent a guaranteed current market or a comprehensive regional average. CSV exports identify source and retrieval time. Weather is a resolved-location forecast, not an on-farm sensor. Always verify decisions using authoritative local advice.

## Tech

HTML/CSS/JavaScript, Vite, Vercel Functions, bundled Chart.js, Three.js, Lucide, local Fontsource fonts and Web Speech API.

## Developer

Atharva Sharma — [GitHub](https://github.com/atharva-029) · [Portfolio](https://atharva-portfolio-chi-eight.vercel.app/)

Educational development project.
