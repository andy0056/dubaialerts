import cors from 'cors';
import express from 'express';
import rateLimit from 'express-rate-limit';
import helmet from 'helmet';
import { fileURLToPath } from 'node:url';
import { logError, logInfo, logWarn, serializeError } from './logger.js';
import { createApiMetrics } from './metrics.js';
import { buildBootstrapState, evaluateSnapshotReadiness } from './snapshotBuilder.js';
import { createSnapshotStore } from './snapshotStore.js';
import {
    ALLOWED_ORIGINS,
    DATA_MODE,
    DIAGNOSTICS_TOKEN,
    IS_PRODUCTION,
    PORT,
    RATE_LIMIT_MAX,
    RATE_LIMIT_WINDOW_MS,
} from './runtimeConfig.js';
import { SOURCE_REGISTRY } from './sourceRegistry.js';
import { SIGNAL_COLLECTOR_REGISTRY } from './signalCollectorRegistry.js';
import { OFFICIAL_VERSION } from './staticData.js';

function buildStatusPayload(snapshot, meta, readiness) {
    const sourceHealth = snapshot?.sourceHealth || [];
    const collectorHealth = snapshot?.collectorHealth || [];
    const sections = snapshot?.meta?.sections || {};
    const sectionFreshness = Object.fromEntries(
        Object.entries(sections).map(([key, value]) => [
            key,
            {
                source: value.source,
                refreshedAt: value.refreshedAt || null,
                stale: Boolean(value.stale),
                confidence: value.confidence || 'low',
            },
        ]),
    );
    const degradedSectionCount = Object.values(sections).filter((section) =>
        section.stale || Boolean(section.fallbackReason),
    ).length;
    const sourceScrapeFailureCount = Object.values(meta?.sourceCache || {}).reduce(
        (total, entry) => total + (entry.failureCount || 0),
        0,
    );
    const collectorFailureCount = Object.values(meta?.collectorCache || {}).reduce(
        (total, entry) => total + (entry.failureCount || 0),
        0,
    );

    return {
        status: 'online',
        generatedAt: snapshot?.generatedAt || null,
        officialVersion: snapshot?.officialVersion || OFFICIAL_VERSION,
        dataMode: snapshot?.meta?.dataMode || DATA_MODE,
        articleCount: snapshot?.news?.totalArticles || 0,
        totalClusters: snapshot?.news?.totalClusters || 0,
        signalCount: snapshot?.signals?.length || 0,
        hasDegradedSources: sourceHealth.some((source) => source.status === 'degraded'),
        hasStaleSources: sourceHealth.some((source) => source.status === 'stale'),
        hasFailedSources: sourceHealth.some((source) => source.status === 'failed'),
        hasDegradedCollectors: collectorHealth.some((collector) => collector.status === 'degraded'),
        hasStaleCollectors: collectorHealth.some((collector) => collector.status === 'stale'),
        hasFailedCollectors: collectorHealth.some((collector) => collector.status === 'failed'),
        degradedSectionCount,
        sectionFreshness,
        sourceScrapeFailureCount,
        collectorFailureCount,
        readinessEngineStatus: snapshot?.readiness?.length > 0 ? 'ok' : 'fallback',
        ready: readiness.ready,
        snapshotAgeSeconds: readiness.snapshotAgeSeconds,
    };
}

async function loadSnapshotState(store) {
    const [snapshot, meta] = await Promise.all([store.loadSnapshot(), store.loadMeta()]);
    return { snapshot, meta };
}

function isLoopbackOrigin(origin) {
    try {
        const { protocol, hostname } = new URL(origin);
        return (
            (protocol === 'http:' || protocol === 'https:') &&
            (hostname === 'localhost' || hostname === '127.0.0.1')
        );
    } catch {
        return false;
    }
}

async function ensureLocalSnapshotSeed(store) {
    if (store.kind === 'redis') {
        return;
    }

    const { snapshot, meta } = await loadSnapshotState(store);
    if (snapshot && meta) {
        return;
    }

    const initialState = buildBootstrapState({
        sourceRegistry: SOURCE_REGISTRY,
        signalCollectorRegistry: SIGNAL_COLLECTOR_REGISTRY,
    });
    await store.save(initialState);
    logInfo('local_snapshot_seeded', {
        storeKind: store.kind,
        generatedAt: initialState.snapshot.generatedAt,
    });
}

function createCorsMiddleware() {
    if (ALLOWED_ORIGINS.length === 0) {
        if (IS_PRODUCTION) {
            return null;
        }
    }

    return cors({
        origin(origin, callback) {
            if (!origin) {
                callback(null, true);
                return;
            }

            if (ALLOWED_ORIGINS.includes(origin)) {
                callback(null, true);
                return;
            }

            if (!IS_PRODUCTION && isLoopbackOrigin(origin)) {
                callback(null, true);
                return;
            }

            callback(new Error('Origin not allowed'));
        },
    });
}

function isDiagnosticsAuthorized(req) {
    if (!IS_PRODUCTION || !DIAGNOSTICS_TOKEN) {
        return true;
    }

    const authHeader = req.get('authorization') || '';
    return authHeader === `Bearer ${DIAGNOSTICS_TOKEN}`;
}

export function createApiApp({ store, metrics = createApiMetrics() }) {
    const app = express();
    const corsMiddleware = createCorsMiddleware();

    app.disable('x-powered-by');
    app.set('trust proxy', 1);
    app.use(helmet());

    if (corsMiddleware) {
        app.use(corsMiddleware);
    }

    app.use('/api', rateLimit({
        windowMs: RATE_LIMIT_WINDOW_MS,
        limit: RATE_LIMIT_MAX,
        standardHeaders: 'draft-7',
        legacyHeaders: false,
    }));

    app.use((req, res, next) => {
        const start = process.hrtime.bigint();

        res.on('finish', () => {
            const durationMs = Number(process.hrtime.bigint() - start) / 1e6;
            metrics.recordRequest(req.method, req.path, res.statusCode, durationMs);
            logInfo('api_request_completed', {
                method: req.method,
                path: req.originalUrl,
                statusCode: res.statusCode,
                durationMs: Number(durationMs.toFixed(2)),
            });
        });

        next();
    });

    app.get('/healthz', (req, res) => {
        res.json({ ok: true });
    });

    app.get('/readyz', async (req, res) => {
        let snapshot = null;
        let storeHealthy = true;

        try {
            await store.ping();
            ({ snapshot } = await loadSnapshotState(store));
        } catch (error) {
            storeHealthy = false;
            logWarn('api_readiness_ping_failed', { error: serializeError(error) });
        }

        const readiness = evaluateSnapshotReadiness({ snapshot, storeHealthy });
        if (!readiness.ready) {
            res.status(503).json(readiness);
            return;
        }

        res.json(readiness);
    });

    app.get('/api/status', async (req, res, next) => {
        try {
            const { snapshot, meta } = await loadSnapshotState(store);
            const readiness = evaluateSnapshotReadiness({ snapshot, storeHealthy: true });
            res.json(buildStatusPayload(snapshot, meta, readiness));
        } catch (error) {
            next(error);
        }
    });

    app.get('/api/console', async (req, res, next) => {
        try {
            const { snapshot } = await loadSnapshotState(store);
            if (!snapshot) {
                res.status(503).json({ error: 'Snapshot unavailable. Run the ingestor first.' });
                return;
            }

            res.json(snapshot);
        } catch (error) {
            next(error);
        }
    });

    app.get('/api/diagnostics', async (req, res, next) => {
        try {
            if (!isDiagnosticsAuthorized(req)) {
                res.status(404).json({ error: 'Not found' });
                return;
            }

            const { snapshot, meta } = await loadSnapshotState(store);
            if (!snapshot) {
                res.status(503).json({ error: 'Snapshot unavailable. Run the ingestor first.' });
                return;
            }

            res.json({
                generatedAt: snapshot.generatedAt,
                officialVersion: snapshot.officialVersion,
                dataMode: snapshot.meta?.dataMode || DATA_MODE,
                sourceHealth: snapshot.sourceHealth || [],
                collectorHealth: snapshot.collectorHealth || [],
                sectionMeta: snapshot.meta?.sections || {},
                counts: {
                    signals: snapshot.signals?.length || 0,
                    official: snapshot.official?.length || 0,
                    readiness: snapshot.readiness?.length || 0,
                    timeline: snapshot.timeline?.length || 0,
                    newsClusters: snapshot.news?.totalClusters || 0,
                },
                lastErrors: {
                    sources: Object.values(meta?.sourceCache || {})
                        .filter((entry) => entry.errorMessage)
                        .map((entry) => ({ source: entry.source, errorMessage: entry.errorMessage })),
                    collectors: Object.values(meta?.collectorCache || {})
                        .filter((entry) => entry.errorMessage)
                        .map((entry) => ({ source: entry.source, errorMessage: entry.errorMessage })),
                },
            });
        } catch (error) {
            next(error);
        }
    });

    app.get('/metrics', async (req, res, next) => {
        try {
            const { snapshot, meta } = await loadSnapshotState(store);
            const readiness = evaluateSnapshotReadiness({ snapshot, storeHealthy: true });
            res.type('text/plain').send(metrics.renderPrometheus({ snapshot, meta, readiness }));
        } catch (error) {
            next(error);
        }
    });

    app.use((error, req, res, next) => {
        const statusCode = error.message === 'Origin not allowed' ? 403 : 500;
        logError('api_request_failed', {
            method: req.method,
            path: req.originalUrl,
            statusCode,
            error: serializeError(error),
        });
        res.status(statusCode).json({
            error: statusCode === 403 ? 'Origin not allowed' : 'Internal server error',
        });
    });

    return app;
}

export async function startApiServer() {
    const store = await createSnapshotStore();
    await ensureLocalSnapshotSeed(store);
    const app = createApiApp({ store });
    const server = app.listen(PORT, () => {
        logInfo('api_server_started', {
            port: PORT,
            allowedOrigins: ALLOWED_ORIGINS,
            storeKind: store.kind,
        });
    });

    const shutdown = async () => {
        logInfo('api_server_stopping', { port: PORT });
        server.close(async () => {
            await store.close();
            process.exit(0);
        });
    };

    process.on('SIGINT', shutdown);
    process.on('SIGTERM', shutdown);

    return { app, server, store };
}

const isDirectRun = process.argv[1] && fileURLToPath(import.meta.url) === process.argv[1];

if (isDirectRun) {
    startApiServer().catch((error) => {
        logError('api_server_start_failed', { error: serializeError(error) });
        process.exit(1);
    });
}
