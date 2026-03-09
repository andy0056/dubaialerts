import { clusterArticles, hasActiveArticles, summarizeSourceCache } from './newsUtils.js';
import { buildSnapshotMeta, buildStaticSnapshot, OFFICIAL_VERSION } from './staticData.js';
import { DATA_MODE, READINESS_MAX_AGE_MS } from './runtimeConfig.js';

function parseTimestamp(value) {
    const parsed = Date.parse(value || '');
    return Number.isNaN(parsed) ? null : parsed;
}

export function createSourceCacheEntry({ key, source }) {
    return {
        key,
        source,
        articles: [],
        articleCount: 0,
        errorMessage: 'Initial scrape pending',
        lastAttemptAt: null,
        lastSuccessAt: null,
        statusHint: 'failed',
        usedFallback: false,
        successCount: 0,
        failureCount: 0,
    };
}

export function hydrateSourceCache(sourceRegistry, persistedSourceCache = {}) {
    return Object.fromEntries(
        sourceRegistry.map((definition) => {
            const existing = persistedSourceCache?.[definition.key] || {};

            return [
                definition.key,
                {
                    ...createSourceCacheEntry(definition),
                    ...existing,
                    key: definition.key,
                    source: definition.source,
                    articles: Array.isArray(existing.articles) ? existing.articles : [],
                    articleCount: Number.isFinite(existing.articleCount)
                        ? existing.articleCount
                        : Array.isArray(existing.articles)
                            ? existing.articles.length
                            : 0,
                    successCount: Number.isFinite(existing.successCount) ? existing.successCount : 0,
                    failureCount: Number.isFinite(existing.failureCount) ? existing.failureCount : 0,
                },
            ];
        }),
    );
}

export function buildConsoleSnapshot({
    sourceCache,
    generatedAt = new Date().toISOString(),
    previousLastKnownGoodAt = null,
}) {
    const now = parseTimestamp(generatedAt) ?? Date.now();
    const entries = Object.values(sourceCache || {});
    const sourceHealth = entries.map((entry) => summarizeSourceCache(entry, now));
    const activeArticles = entries.flatMap((entry) => (hasActiveArticles(entry, now) ? entry.articles : []));
    const clusters = clusterArticles(activeArticles);
    const lastKnownGoodAt = clusters.length > 0 ? generatedAt : previousLastKnownGoodAt;
    const meta = buildSnapshotMeta({ generatedAt, lastKnownGoodAt });

    return {
        generatedAt,
        officialVersion: OFFICIAL_VERSION,
        meta,
        ...buildStaticSnapshot(generatedAt),
        news: {
            totalArticles: activeArticles.length,
            totalClusters: clusters.length,
            clusters,
        },
        sourceHealth,
    };
}

export function buildPersistedMeta({ sourceCache, snapshot }) {
    return {
        generatedAt: snapshot.generatedAt,
        officialVersion: snapshot.officialVersion,
        dataMode: DATA_MODE,
        lastKnownGoodAt: snapshot.meta.lastKnownGoodAt,
        sourceCache,
    };
}

export function buildBootstrapState({
    sourceRegistry = [],
    generatedAt = new Date().toISOString(),
} = {}) {
    const sourceCache = hydrateSourceCache(sourceRegistry, {});
    const snapshot = buildConsoleSnapshot({ sourceCache, generatedAt });
    const meta = buildPersistedMeta({ sourceCache, snapshot });

    return { snapshot, meta };
}

export function evaluateSnapshotReadiness({ snapshot, storeHealthy = true, now = Date.now() } = {}) {
    if (!storeHealthy) {
        return {
            ready: false,
            reason: 'redis-unavailable',
            snapshotAgeSeconds: null,
        };
    }

    const generatedAtMs = parseTimestamp(snapshot?.generatedAt);
    if (generatedAtMs === null) {
        return {
            ready: false,
            reason: 'snapshot-missing',
            snapshotAgeSeconds: null,
        };
    }

    const ageMs = Math.max(0, now - generatedAtMs);
    const snapshotAgeSeconds = Math.floor(ageMs / 1000);
    const hasClusters = (snapshot?.news?.totalClusters || 0) > 0;
    const lastKnownGoodMs = parseTimestamp(snapshot?.meta?.lastKnownGoodAt);
    const hasRecentLastKnownGood = lastKnownGoodMs !== null && now - lastKnownGoodMs <= READINESS_MAX_AGE_MS;

    if (ageMs > READINESS_MAX_AGE_MS) {
        return {
            ready: false,
            reason: 'snapshot-stale',
            snapshotAgeSeconds,
        };
    }

    if (!hasClusters && !hasRecentLastKnownGood) {
        return {
            ready: false,
            reason: 'snapshot-empty',
            snapshotAgeSeconds,
        };
    }

    return {
        ready: true,
        reason: 'ready',
        snapshotAgeSeconds,
    };
}
