# Situation Awareness Console

This repo is ready for a frontend deployment on Vercel.

The current architecture is split:

- `src/` is the Vite frontend
- `server/` is an Express API
- `server/ingestor.js` is a separate ingest job
- Redis is the shared backend state store

That means Vercel is a good fit for the frontend only. The API, Redis, and ingestor should stay on your backend infrastructure.

## Vercel Deployment

Deploy this repo to Vercel as a Vite project.

Required environment variables:

- `VITE_API_BASE_URL=https://your-backend-domain.example/api`
- `VITE_ENABLE_LEGACY_API_FALLBACK=false`

Recommended Vercel settings:

- Framework preset: `Vite`
- Build command: `npm run build`
- Output directory: `dist`

`vercel.json` is already included for the build output and static asset cache headers.

The cheapest backend path for this repo is documented in [deploy/oracle/README.md](/Users/anirudhthakur/dubai alerts and citizen readiness/deploy/oracle/README.md).

## Backend Requirement

Your deployed backend must expose:

- `GET /api/console`
- `GET /api/status`

The frontend does not require the legacy `/api/news`, `/api/situation`, or localhost fallback paths in production.

## Local Development

Frontend:

```bash
npm run dev
```

Backend:

```bash
npm run server
```

Optional ingestor loop:

```bash
npm run ingestor:watch
```

For local development, keep `VITE_API_BASE_URL=/api` and allow the legacy fallback only if you are still running the older backend shape.
