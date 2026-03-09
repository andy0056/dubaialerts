import { describe, expect, it } from 'vitest';
import { runIngestCycle } from '../server/ingestor.js';
import { createMemorySnapshotStore } from '../server/snapshotStore.js';

function makeArticle(source, title, timestamp = '2026-03-08T12:00:00Z') {
    return {
        id: `${source}-${title}`,
        source,
        sourceType: 'international',
        text: title,
        summary: null,
        url: `https://example.com/${source}/${encodeURIComponent(title)}`,
        time: 'Recent',
        timestamp,
        category: 'military',
    };
}

describe('ingestor', () => {
    it('writes snapshot and metadata to the configured store', async () => {
        const store = createMemorySnapshotStore();
        const sourceRegistry = [
            {
                key: 'bbc',
                source: 'BBC News',
                scrape: async () => ({
                    usable: true,
                    usedFallback: false,
                    articles: [makeArticle('BBC News', 'Iran strike disrupts Gulf shipping lanes')],
                }),
            },
        ];

        await runIngestCycle({
            store,
            sourceRegistry,
            signalCollectorRegistry: [],
            generatedAt: '2026-03-08T12:05:00Z',
        });

        const snapshot = await store.loadSnapshot();
        const meta = await store.loadMeta();

        expect(snapshot.generatedAt).toBe('2026-03-08T12:05:00Z');
        expect(snapshot.meta.sections.news.live).toBe(true);
        expect(meta.sourceCache.bbc.successCount).toBe(1);
        expect(meta.sourceCache.bbc.failureCount).toBe(0);
    });

    it('reuses the last good source articles when a subsequent scrape fails', async () => {
        const store = createMemorySnapshotStore();
        let failNextRun = false;
        const sourceRegistry = [
            {
                key: 'bbc',
                source: 'BBC News',
                scrape: async () => {
                    if (failNextRun) {
                        throw new Error('upstream unavailable');
                    }

                    return {
                        usable: true,
                        usedFallback: false,
                        articles: [makeArticle('BBC News', 'Iran strike disrupts Gulf shipping lanes')],
                    };
                },
            },
        ];

        await runIngestCycle({
            store,
            sourceRegistry,
            signalCollectorRegistry: [],
            generatedAt: '2026-03-08T12:05:00Z',
        });

        failNextRun = true;

        const { snapshot } = await runIngestCycle({
            store,
            sourceRegistry,
            signalCollectorRegistry: [],
            generatedAt: '2026-03-08T12:10:00Z',
        });

        expect(snapshot.news.totalClusters).toBe(1);
        expect(snapshot.sourceHealth[0].status).toBe('degraded');
        expect(snapshot.sourceHealth[0].errorMessage).toBe('upstream unavailable');
    });
});
