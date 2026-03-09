import path from 'node:path';
import { MAX_CACHE_AGE_MS } from './newsUtils.js';

function parseNumber(value, fallback) {
    const parsed = Number.parseInt(value ?? '', 10);
    return Number.isFinite(parsed) ? parsed : fallback;
}

function parseList(value = '') {
    return value
        .split(',')
        .map((entry) => entry.trim())
        .filter(Boolean);
}

export const PORT = parseNumber(process.env.PORT, 3001);
export const NODE_ENV = process.env.NODE_ENV || 'development';
export const IS_PRODUCTION = NODE_ENV === 'production';
export const REDIS_URL = process.env.REDIS_URL || 'redis://127.0.0.1:6379';
export const SNAPSHOT_KEY = process.env.SNAPSHOT_KEY || 'console:snapshot:v1';
export const META_KEY = process.env.META_KEY || 'console:meta:v1';
export const SNAPSHOT_STORE_MODE = process.env.SNAPSHOT_STORE_MODE || (IS_PRODUCTION ? 'redis' : 'auto');
export const LOCAL_STORE_DIR = process.env.LOCAL_STORE_DIR || path.resolve(process.cwd(), '.local-store');
export const LOCAL_SNAPSHOT_PATH = process.env.LOCAL_SNAPSHOT_PATH || path.join(LOCAL_STORE_DIR, 'snapshot.json');
export const LOCAL_META_PATH = process.env.LOCAL_META_PATH || path.join(LOCAL_STORE_DIR, 'meta.json');
export const DATA_MODE = 'mostly-live-citizen';
export const READINESS_MAX_AGE_MS = MAX_CACHE_AGE_MS;
export const RATE_LIMIT_WINDOW_MS = parseNumber(process.env.RATE_LIMIT_WINDOW_MS, 60 * 1000);
export const RATE_LIMIT_MAX = parseNumber(process.env.RATE_LIMIT_MAX, 180);
export const INGEST_INTERVAL_MS = parseNumber(process.env.INGEST_INTERVAL_MS, 5 * 60 * 1000);
export const DIAGNOSTICS_TOKEN = process.env.DIAGNOSTICS_TOKEN || '';
const DEFAULT_ALLOWED_ORIGINS = IS_PRODUCTION
    ? ''
    : 'http://localhost:5176,http://127.0.0.1:5176';
export const ALLOWED_ORIGINS = parseList(process.env.ALLOWED_ORIGINS ?? DEFAULT_ALLOWED_ORIGINS);
