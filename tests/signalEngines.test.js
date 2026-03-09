import { describe, expect, it } from 'vitest';
import { buildReadinessGuidance } from '../server/readinessEngine.js';
import { buildSignalInventory, buildOfficialUpdates, prioritizeNewsClusters } from '../server/signalEngine.js';
import { buildSituationSummary } from '../server/situationEngine.js';
import { buildTimelineEvents } from '../server/timelineEngine.js';

function makeCollectorEntry(key, source, signals) {
    return {
        key,
        source,
        signals,
        signalCount: signals.length,
        lastSuccessAt: '2026-03-08T12:00:00Z',
        lastAttemptAt: '2026-03-08T12:00:00Z',
        statusHint: 'ok',
        usedFallback: false,
    };
}

function makeSignal(overrides = {}) {
    return {
        id: overrides.id || 'signal-1',
        kind: overrides.kind || 'official',
        title: overrides.title || 'Official advisory',
        summary: overrides.summary || 'Monitor official updates.',
        value: overrides.value || 'advisory',
        severity: overrides.severity || 'high',
        source: overrides.source || 'NCEMA',
        sourceUrl: overrides.sourceUrl || 'https://example.com/advisory',
        publishedAt: overrides.publishedAt || '2026-03-08T12:00:00Z',
        collectedAt: overrides.collectedAt || '2026-03-08T12:00:00Z',
        confidence: overrides.confidence || 'high',
        jurisdiction: overrides.jurisdiction || 'uae',
        sourceKind: overrides.sourceKind || 'official',
    };
}

function makeCluster(overrides = {}) {
    return {
        id: overrides.id || 'cluster-1',
        title: overrides.title || 'Dubai airport operations restricted after regional alert',
        summary: overrides.summary || 'Passengers should verify flights before travel.',
        category: overrides.category || 'travel',
        primarySource: overrides.primarySource || 'BBC News',
        primaryUrl: overrides.primaryUrl || 'https://example.com/news',
        time: 'Recent',
        timestamp: overrides.timestamp || '2026-03-08T12:00:00Z',
        relatedCount: 1,
        sources: overrides.sources || [],
    };
}

describe('signal engines', () => {
    it('builds a normalized signal inventory with news-derived support', () => {
        const collectorCache = {
            ncema: makeCollectorEntry('ncema', 'NCEMA', [makeSignal({ id: 'ncema-1', kind: 'official' })]),
        };
        const clusters = prioritizeNewsClusters([
            makeCluster(),
            makeCluster({
                id: 'cluster-2',
                title: 'Hormuz shipping disruption raises Gulf supply concerns',
                category: 'economy',
            }),
        ]);

        const signals = buildSignalInventory({
            collectorCache,
            newsClusters: clusters,
            generatedAt: '2026-03-08T12:05:00Z',
            now: Date.parse('2026-03-08T12:05:00Z'),
        });

        expect(signals.some((signal) => signal.sourceKind === 'official')).toBe(true);
        expect(signals.some((signal) => signal.sourceKind === 'news-derived')).toBe(true);
    });

    it('derives situation, readiness, official feed, and timeline from signals', () => {
        const signals = [
            makeSignal({ id: 'airport_ops_dxb', kind: 'transport', source: 'Dubai Airports', value: 'restricted', sourceKind: 'operational' }),
            makeSignal({ id: 'ncema-1', kind: 'official', source: 'NCEMA', title: 'NCEMA urges residents to follow emergency guidance' }),
            makeSignal({ id: 'maritime-1', kind: 'maritime', source: 'Clustered News', sourceKind: 'news-derived', confidence: 'medium' }),
        ];
        const clusters = prioritizeNewsClusters([makeCluster()]);
        const situation = buildSituationSummary({ signals, generatedAt: '2026-03-08T12:05:00Z' });
        const official = buildOfficialUpdates(signals, []);
        const readiness = buildReadinessGuidance({
            signals,
            situation,
            generatedAt: '2026-03-08T12:05:00Z',
        });
        const timeline = buildTimelineEvents({
            signals,
            official: official.items,
            newsClusters: clusters,
            generatedAt: '2026-03-08T12:05:00Z',
        });

        expect(situation.threatLevel).toBe('high');
        expect(situation.keyStats).toHaveLength(4);
        expect(official.items.length).toBeGreaterThan(0);
        expect(readiness.length).toBeGreaterThan(2);
        expect(timeline.length).toBeGreaterThan(0);
    });
});
