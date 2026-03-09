import { describe, expect, it } from 'vitest';
import {
    buildConsoleSnapshot,
    createSourceCacheEntry,
    evaluateSnapshotReadiness,
} from '../server/snapshotBuilder.js';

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

describe('snapshotBuilder', () => {
    it('adds provenance metadata for live and static sections', () => {
        const sourceCache = {
            bbc: {
                ...createSourceCacheEntry({ key: 'bbc', source: 'BBC News' }),
                articles: [makeArticle('BBC News', 'Iran strike disrupts Gulf shipping lanes')],
                articleCount: 1,
                lastSuccessAt: '2026-03-08T12:00:00Z',
                lastAttemptAt: '2026-03-08T12:00:00Z',
                statusHint: 'ok',
            },
        };

        const snapshot = buildConsoleSnapshot({
            sourceCache,
            generatedAt: '2026-03-08T12:05:00Z',
        });

        expect(snapshot.meta.dataMode).toBe('mostly-live-citizen');
        expect(snapshot.meta.sections.news.live).toBe(true);
        expect(snapshot.meta.sections.news.refreshedAt).toBe('2026-03-08T12:05:00Z');
        expect(snapshot.meta.sections.official.live).toBe(false);
        expect(snapshot.meta.sections.readiness.source).toBe('derived');
        expect(snapshot.meta.sections.timeline.source).toBe('derived');
        expect(snapshot.meta.sections.situation.source).toBe('derived');
        expect(snapshot.signals.length).toBeGreaterThan(0);
    });

    it('marks readiness as healthy when a fresh snapshot has clustered news', () => {
        const sourceCache = {
            aljazeera: {
                ...createSourceCacheEntry({ key: 'aljazeera', source: 'Al Jazeera' }),
                articles: [makeArticle('Al Jazeera', 'Tehran oil depot fire intensifies')],
                articleCount: 1,
                lastSuccessAt: '2026-03-08T12:00:00Z',
                lastAttemptAt: '2026-03-08T12:00:00Z',
                statusHint: 'ok',
            },
        };

        const snapshot = buildConsoleSnapshot({
            sourceCache,
            generatedAt: '2026-03-08T12:05:00Z',
        });
        const readiness = evaluateSnapshotReadiness({
            snapshot,
            now: Date.parse('2026-03-08T12:06:00Z'),
        });

        expect(snapshot.news.totalClusters).toBe(1);
        expect(readiness.ready).toBe(true);
        expect(readiness.reason).toBe('ready');
    });

    it('fails readiness when the snapshot age exceeds the maximum window', () => {
        const snapshot = buildConsoleSnapshot({
            sourceCache: {},
            generatedAt: '2026-03-08T00:00:00Z',
            previousLastKnownGoodAt: '2026-03-08T00:00:00Z',
        });

        const readiness = evaluateSnapshotReadiness({
            snapshot,
            now: Date.parse('2026-03-08T07:00:01Z'),
        });

        expect(readiness.ready).toBe(false);
        expect(readiness.reason).toBe('snapshot-stale');
    });
});
