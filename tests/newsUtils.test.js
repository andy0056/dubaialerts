import { describe, expect, it } from 'vitest';
import {
    MAX_CACHE_AGE_MS,
    STALE_AFTER_MS,
    calculateTitleSimilarity,
    clusterArticles,
    hasActiveArticles,
    normalizeTitle,
    resolveSourceStatus,
} from '../server/newsUtils.js';

describe('newsUtils', () => {
    it('normalizes titles with synonym mapping and boilerplate removal', () => {
        expect(normalizeTitle('Breaking: U.S. and Emirates launch live updates')).toBe('us uae launch');
    });

    it('scores similar titles with high overlap', () => {
        const similarity = calculateTitleSimilarity(
            'Iran missile barrage keeps Gulf states on edge',
            'Iran missile barrage keeps gulf on edge',
        );

        expect(similarity.score).toBeGreaterThanOrEqual(0.7);
        expect(similarity.sharedTokens).toContain('iran');
        expect(similarity.sharedTokens).toContain('missile');
    });

    it('clusters related stories and prefers Al Jazeera as the primary source', () => {
        const clusters = clusterArticles([
            {
                source: 'BBC News',
                text: 'Iran missile barrage keeps Gulf states on edge',
                url: 'https://bbc.example/story',
                time: 'Recent',
                timestamp: '2026-03-08T10:00:00.000Z',
                category: 'military',
            },
            {
                source: 'AP News',
                text: 'Iran missile barrage keeps Gulf on edge',
                url: 'https://ap.example/story',
                time: 'Recent',
                timestamp: '2026-03-08T10:01:00.000Z',
                category: 'military',
            },
            {
                source: 'Al Jazeera',
                text: 'Iran missile barrage keeps Gulf states on edge',
                url: 'https://aljazeera.example/story',
                time: 'Recent',
                timestamp: '2026-03-08T10:02:00.000Z',
                category: 'military',
                summary: 'Detailed field report',
            },
        ]);

        expect(clusters).toHaveLength(1);
        expect(clusters[0].relatedCount).toBe(3);
        expect(clusters[0].primarySource).toBe('Al Jazeera');
    });

    it('transitions cache status from ok to degraded to stale to failed based on age and fallback flags', () => {
        const now = Date.parse('2026-03-08T12:00:00.000Z');
        const freshEntry = {
            articles: [{ text: 'story' }],
            lastSuccessAt: '2026-03-08T11:50:00.000Z',
            statusHint: 'ok',
            usedFallback: false,
        };

        expect(resolveSourceStatus(freshEntry, now)).toBe('ok');
        expect(resolveSourceStatus({ ...freshEntry, usedFallback: true, statusHint: 'degraded' }, now)).toBe('degraded');
        expect(resolveSourceStatus({ ...freshEntry, lastSuccessAt: new Date(now - STALE_AFTER_MS - 1000).toISOString() }, now)).toBe('stale');
        expect(resolveSourceStatus({ ...freshEntry, lastSuccessAt: new Date(now - MAX_CACHE_AGE_MS - 1000).toISOString() }, now)).toBe('failed');
    });

    it('expires cached articles after the maximum fallback window', () => {
        const now = Date.parse('2026-03-08T12:00:00.000Z');
        const activeEntry = {
            articles: [{ text: 'story' }],
            lastSuccessAt: '2026-03-08T11:31:00.000Z',
            statusHint: 'degraded',
            usedFallback: true,
        };

        expect(hasActiveArticles(activeEntry, now)).toBe(true);
        expect(hasActiveArticles({
            ...activeEntry,
            lastSuccessAt: new Date(now - MAX_CACHE_AGE_MS - 1).toISOString(),
        }, now)).toBe(false);
    });
});
