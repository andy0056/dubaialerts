# Situation Awareness Console

This repo is ready for a frontend deployment on Vercel.

The current architecture is split:

- `src/` is the Vite frontend
- `server/` is an Express API
- `server/ingestor.js` is a separate ingest job
- Redis is the shared backend state store

That means Vercel is a good fit for the frontend only. The API, Redis, and ingestor should stay on your backend infrastructure.

If you want the simplest hosted setup instead of managing a VM yourself, use [render.yaml](/Users/anirudhthakur/dubai alerts and citizen readiness/render.yaml) on Render for the backend pieces and Vercel for the frontend. That path is easier than Oracle, but the cron job is not fully free.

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

## Simpler Backend Option

If Oracle feels too heavy, use Render for:

- the API web service
- the Redis-compatible Key Value instance
- the scheduled ingestor

This repo includes [render.yaml](/Users/anirudhthakur/dubai alerts and citizen readiness/render.yaml) for that setup.

Important:

- Render offers free web services and free Key Value instances, but their free docs say they are not for production use.
- Render cron jobs have a minimum charge of `$1` per month.
- After the backend is live, point Vercel at it with `VITE_API_BASE_URL=https://your-render-api-domain/api`.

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
