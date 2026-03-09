import { describe, expect, it } from 'vitest';
import { buildBootstrapState, evaluateSnapshotReadiness } from '../server/snapshotBuilder.js';
import { createMemorySnapshotStore } from '../server/snapshotStore.js';

describe('bootstrap snapshot state', () => {
    it('creates a demo-labeled snapshot with static sections and no clustered news', async () => {
        const { snapshot, meta } = buildBootstrapState({
            sourceRegistry: [{ key: 'bbc', source: 'BBC News' }],
            generatedAt: '2026-03-08T12:05:00Z',
        });

        expect(snapshot.meta.dataMode).toBe('demo-labeled');
        expect(snapshot.news.totalClusters).toBe(0);
        expect(snapshot.meta.sections.official.live).toBe(false);
        expect(meta.sourceCache.bbc.statusHint).toBe('failed');
    });

    it('remains unready until live news has been ingested', async () => {
        const store = createMemorySnapshotStore();
        const initialState = buildBootstrapState({
            sourceRegistry: [{ key: 'bbc', source: 'BBC News' }],
            generatedAt: '2026-03-08T12:05:00Z',
        });

        await store.save(initialState);
        const snapshot = await store.loadSnapshot();
        const readiness = evaluateSnapshotReadiness({
            snapshot,
            now: Date.parse('2026-03-08T12:06:00Z'),
        });

        expect(readiness.ready).toBe(false);
        expect(readiness.reason).toBe('snapshot-empty');
    });
});
