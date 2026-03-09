import { fileURLToPath } from 'node:url';
import { logError, logInfo, serializeError } from './logger.js';
import {
    buildConsoleSnapshot,
    buildPersistedMeta,
    hydrateSourceCache,
} from './snapshotBuilder.js';
import { createSnapshotStore } from './snapshotStore.js';
import { SOURCE_REGISTRY } from './sourceRegistry.js';
import { SIGNAL_COLLECTOR_REGISTRY } from './signalCollectorRegistry.js';
import { INGEST_INTERVAL_MS } from './runtimeConfig.js';
import { hydrateCollectorCache } from './signalEngine.js';

export async function refreshSourceEntry(cacheEntry, definition, generatedAt = new Date().toISOString()) {
    cacheEntry.lastAttemptAt = generatedAt;

    try {
        const result = await definition.scrape();

        if (result.usable) {
            cacheEntry.articles = result.articles;
            cacheEntry.articleCount = result.articles.length;
            cacheEntry.lastSuccessAt = generatedAt;
            cacheEntry.usedFallback = result.usedFallback;
            cacheEntry.statusHint = result.usedFallback ? 'degraded' : 'ok';
            cacheEntry.errorMessage = result.usedFallback ? 'Fallback selectors active' : null;
            cacheEntry.successCount += 1;
            return cacheEntry;
        }

        cacheEntry.statusHint = 'degraded';
        cacheEntry.usedFallback = true;
        cacheEntry.errorMessage = `Parser returned ${result.articles.length} usable articles`;
        cacheEntry.failureCount += 1;
    } catch (error) {
        cacheEntry.statusHint = 'degraded';
        cacheEntry.usedFallback = true;
        cacheEntry.errorMessage = error.message;
        cacheEntry.failureCount += 1;
    }

    cacheEntry.articleCount = cacheEntry.articles.length;
    return cacheEntry;
}

export async function refreshCollectorEntry(cacheEntry, definition, generatedAt = new Date().toISOString()) {
    cacheEntry.lastAttemptAt = generatedAt;

    try {
        const result = await definition.collect();

        if (result.usable) {
            cacheEntry.signals = result.signals;
            cacheEntry.signalCount = result.signals.length;
            cacheEntry.lastSuccessAt = generatedAt;
            cacheEntry.usedFallback = result.usedFallback;
            cacheEntry.statusHint = result.usedFallback ? 'degraded' : 'ok';
            cacheEntry.errorMessage = result.usedFallback ? 'Fallback selectors active' : null;
            cacheEntry.successCount += 1;
            return cacheEntry;
        }

        cacheEntry.statusHint = 'degraded';
        cacheEntry.usedFallback = true;
        cacheEntry.errorMessage = `Collector returned ${result.signals.length} usable signals`;
        cacheEntry.failureCount += 1;
    } catch (error) {
        cacheEntry.statusHint = 'degraded';
        cacheEntry.usedFallback = true;
        cacheEntry.errorMessage = error.message;
        cacheEntry.failureCount += 1;
    }

    cacheEntry.signalCount = cacheEntry.signals.length;
    return cacheEntry;
}

export async function runIngestCycle({
    store,
    sourceRegistry = SOURCE_REGISTRY,
    signalCollectorRegistry = [],
    generatedAt = new Date().toISOString(),
} = {}) {
    const previousMeta = await store.loadMeta();
    const sourceCache = hydrateSourceCache(sourceRegistry, previousMeta?.sourceCache);
    const collectorCache = hydrateCollectorCache(signalCollectorRegistry, previousMeta?.collectorCache);

    logInfo('ingestor_run_started', {
        generatedAt,
        sourceCount: sourceRegistry.length,
        collectorCount: signalCollectorRegistry.length,
    });

    await Promise.all(
        sourceRegistry.map(async (definition) => {
            const cacheEntry = sourceCache[definition.key];
            await refreshSourceEntry(cacheEntry, definition, generatedAt);

            logInfo('ingestor_source_processed', {
                source: definition.source,
                statusHint: cacheEntry.statusHint,
                articleCount: cacheEntry.articleCount,
                lastSuccessAt: cacheEntry.lastSuccessAt,
            });
        }),
    );

    await Promise.all(
        signalCollectorRegistry.map(async (definition) => {
            const cacheEntry = collectorCache[definition.key];
            await refreshCollectorEntry(cacheEntry, definition, generatedAt);

            logInfo('ingestor_collector_processed', {
                source: definition.source,
                statusHint: cacheEntry.statusHint,
                signalCount: cacheEntry.signalCount,
                lastSuccessAt: cacheEntry.lastSuccessAt,
            });
        }),
    );

    const snapshot = buildConsoleSnapshot({
        sourceCache,
        collectorCache,
        generatedAt,
        previousLastKnownGoodAt: previousMeta?.lastKnownGoodAt || null,
    });
    const meta = buildPersistedMeta({ sourceCache, collectorCache, snapshot });

    await store.save({ snapshot, meta });

    logInfo('ingestor_run_completed', {
        generatedAt,
        totalArticles: snapshot.news.totalArticles,
        totalClusters: snapshot.news.totalClusters,
        signalCount: snapshot.signals.length,
    });

    return { snapshot, meta };
}

async function main() {
    const watchMode = process.argv.includes('--watch');
    const store = await createSnapshotStore();

    if (!watchMode) {
        try {
            await runIngestCycle({
                store,
                sourceRegistry: SOURCE_REGISTRY,
                signalCollectorRegistry: SIGNAL_COLLECTOR_REGISTRY,
            });
            await store.close();
            process.exit(0);
        } catch (error) {
            logError('ingestor_run_failed', { error: serializeError(error) });
            await store.close();
            process.exit(1);
        }
    }

    let activeRun = null;
    const runOnce = async () => {
        if (activeRun) {
            return activeRun;
        }

        activeRun = runIngestCycle({
            store,
            sourceRegistry: SOURCE_REGISTRY,
            signalCollectorRegistry: SIGNAL_COLLECTOR_REGISTRY,
        })
            .catch((error) => {
                logError('ingestor_watch_failed', { error: serializeError(error) });
            })
            .finally(() => {
                activeRun = null;
            });

        return activeRun;
    };

    await runOnce();
    setInterval(runOnce, INGEST_INTERVAL_MS);
}

const isDirectRun = process.argv[1] && fileURLToPath(import.meta.url) === process.argv[1];

if (isDirectRun) {
    main().catch((error) => {
        logError('ingestor_startup_failed', { error: serializeError(error) });
        process.exit(1);
    });
}
