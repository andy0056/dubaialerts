import { clusterArticles, computeOfficialVersion, hasActiveArticles, summarizeSourceCache } from './newsUtils.js';
import {
    DERIVED_SOURCE,
    OFFICIAL_SOURCE,
    SCRAPED_SOURCE,
    STATIC_FIXTURE_SOURCE,
    buildSnapshotMeta,
    buildStaticSnapshot,
    createSectionMeta,
} from './staticData.js';
import { READINESS_MAX_AGE_MS } from './runtimeConfig.js';
import {
    buildOfficialUpdates,
    buildSectionTrust,
    buildSignalInventory,
    computeDataMode,
    hydrateCollectorCache,
    isSectionStale,
    prioritizeNewsClusters,
    summarizeCollectorCache,
} from './signalEngine.js';
import { buildSituationSummary } from './situationEngine.js';
import { buildReadinessGuidance } from './readinessEngine.js';
import { buildTimelineEvents } from './timelineEngine.js';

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

export function buildCollectorSectionMeta({ collectorHealth, signals, generatedAt }) {
    const freshestOfficial = collectorHealth
        .filter((collector) => collector.lastSuccessAt)
        .sort((left, right) => (parseTimestamp(right.lastSuccessAt) ?? 0) - (parseTimestamp(left.lastSuccessAt) ?? 0))[0];

    const hasLiveSignals = signals.some((signal) => signal.sourceKind !== 'news-derived');
    const refreshedAt = hasLiveSignals ? (freshestOfficial?.lastSuccessAt || generatedAt) : null;
    const stale = collectorHealth.length > 0 && collectorHealth.every((collector) => collector.status === 'stale' || collector.status === 'failed');

    return {
        live: hasLiveSignals,
        source: hasLiveSignals ? OFFICIAL_SOURCE : STATIC_FIXTURE_SOURCE,
        refreshedAt,
        stale,
        confidence: hasLiveSignals ? 'high' : 'low',
        fallbackReason: hasLiveSignals ? null : 'No current official or operational signals were parsed successfully.',
    };
}

export function buildConsoleSnapshot({
    sourceCache,
    collectorCache = {},
    generatedAt = new Date().toISOString(),
    previousLastKnownGoodAt = null,
}) {
    const now = parseTimestamp(generatedAt) ?? Date.now();
    const staticSnapshot = buildStaticSnapshot(generatedAt);
    const entries = Object.values(sourceCache || {});
    const collectorEntries = Object.values(collectorCache || {});
    const sourceHealth = entries.map((entry) => summarizeSourceCache(entry, now));
    const collectorHealth = collectorEntries.map((entry) => summarizeCollectorCache(entry, now));
    const activeArticles = entries.flatMap((entry) => (hasActiveArticles(entry, now) ? entry.articles : []));
    const clusters = prioritizeNewsClusters(clusterArticles(activeArticles));
    const signals = buildSignalInventory({ collectorCache, newsClusters: clusters, generatedAt, now });
    const officialResult = buildOfficialUpdates(signals, staticSnapshot.official);
    const situation = buildSituationSummary({
        signals,
        generatedAt,
        fallbackSituation: staticSnapshot.situation,
    });
    const readiness = buildReadinessGuidance({
        signals,
        situation,
        generatedAt,
        fallbackGuidelines: staticSnapshot.readiness,
    });
    const timeline = buildTimelineEvents({
        signals,
        official: officialResult.items,
        newsClusters: clusters,
        generatedAt,
        fallbackEvents: staticSnapshot.timeline,
    });
    const lastKnownGoodAt = clusters.length > 0 ? generatedAt : previousLastKnownGoodAt;
    const officialSectionMeta = buildCollectorSectionMeta({ collectorHealth, signals, generatedAt });
    const derivedRefreshedAt = [
        situation?.lastUpdated,
        officialSectionMeta.refreshedAt,
        signals[0]?.publishedAt,
    ].find(Boolean) || generatedAt;
    const effectiveDerivedRefreshedAt = signals.length > 0 ? derivedRefreshedAt : null;

    const sections = {
        situation: buildSectionTrust({
            live: false,
            source: signals.length > 0 ? DERIVED_SOURCE : STATIC_FIXTURE_SOURCE,
            refreshedAt: effectiveDerivedRefreshedAt,
            stale: isSectionStale(effectiveDerivedRefreshedAt, now),
            confidence: situation?.confidence || 'low',
            fallbackReason: signals.length > 0 ? null : 'Derived situation summary is waiting for fresh signals.',
        }),
        news: createSectionMeta({
            live: true,
            source: SCRAPED_SOURCE,
            refreshedAt: generatedAt,
            stale: sourceHealth.length > 0 && sourceHealth.every((source) => source.status === 'stale' || source.status === 'failed'),
            confidence: clusters.length > 0 ? 'high' : 'low',
            fallbackReason: clusters.length > 0 ? null : 'Live news clustering is waiting for enough usable articles.',
        }),
        official: buildSectionTrust({
            ...officialSectionMeta,
            source: officialResult.live ? OFFICIAL_SOURCE : STATIC_FIXTURE_SOURCE,
            refreshedAt: officialResult.refreshedAt,
            confidence: officialResult.confidence,
            fallbackReason: officialResult.fallbackReason,
        }),
        readiness: buildSectionTrust({
            live: false,
            source: signals.length > 0 ? DERIVED_SOURCE : STATIC_FIXTURE_SOURCE,
            refreshedAt: effectiveDerivedRefreshedAt,
            stale: isSectionStale(effectiveDerivedRefreshedAt, now),
            confidence: readiness.some((item) => item.confidence === 'high') ? 'high' : 'medium',
            fallbackReason: signals.length > 0 ? null : 'Citizen guidance has fallen back to generic preparedness advice.',
        }),
        sentiment: createSectionMeta({ source: STATIC_FIXTURE_SOURCE, confidence: 'low' }),
        globe: createSectionMeta({ source: STATIC_FIXTURE_SOURCE, confidence: 'low' }),
        timeline: buildSectionTrust({
            live: false,
            source: signals.length > 0 || clusters.length > 0 ? DERIVED_SOURCE : STATIC_FIXTURE_SOURCE,
            refreshedAt: signals.length > 0 || clusters.length > 0 ? derivedRefreshedAt : null,
            stale: isSectionStale(signals.length > 0 || clusters.length > 0 ? derivedRefreshedAt : null, now),
            confidence: signals.length > 0 ? 'high' : clusters.length > 0 ? 'medium' : 'low',
            fallbackReason: signals.length > 0 || clusters.length > 0 ? null : 'Timeline generation is waiting for live official or news events.',
        }),
        shelters: createSectionMeta({ source: STATIC_FIXTURE_SOURCE, confidence: 'low' }),
        embassies: createSectionMeta({ source: STATIC_FIXTURE_SOURCE, confidence: 'low' }),
    };
    const officialVersion = computeOfficialVersion(officialResult.items);
    const dataMode = computeDataMode(sections);
    const meta = buildSnapshotMeta({ generatedAt, officialVersion, dataMode, lastKnownGoodAt, sections });

    return {
        generatedAt,
        officialVersion,
        meta,
        situation,
        official: officialResult.items,
        signals,
        news: {
            totalArticles: activeArticles.length,
            totalClusters: clusters.length,
            clusters,
        },
        sourceHealth,
        collectorHealth,
        readiness,
        sentiment: staticSnapshot.sentiment,
        globe: staticSnapshot.globe,
        timeline,
        shelters: staticSnapshot.shelters,
        embassies: staticSnapshot.embassies,
    };
}

export function buildPersistedMeta({ sourceCache, collectorCache, snapshot }) {
    return {
        generatedAt: snapshot.generatedAt,
        officialVersion: snapshot.officialVersion,
        dataMode: snapshot.meta.dataMode,
        lastKnownGoodAt: snapshot.meta.lastKnownGoodAt,
        sourceCache,
        collectorCache,
    };
}

export function buildBootstrapState({
    sourceRegistry = [],
    signalCollectorRegistry = [],
    generatedAt = new Date().toISOString(),
} = {}) {
    const sourceCache = hydrateSourceCache(sourceRegistry, {});
    const collectorCache = hydrateCollectorCache(signalCollectorRegistry, {});
    const snapshot = buildConsoleSnapshot({ sourceCache, collectorCache, generatedAt });
    const meta = buildPersistedMeta({ sourceCache, collectorCache, snapshot });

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
