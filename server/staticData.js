import {
    GLOBE_ARCS,
    GLOBE_MARKERS,
    OFFICIAL_UAE_UPDATES,
    READINESS_GUIDELINES,
    SENTIMENT_DATA,
    SITUATION_SUMMARY,
    TIMELINE_EVENTS,
} from '../src/data/liveData.js';
import { EMBASSY_DATA, SHELTER_DATA } from '../src/data/logisticsData.js';
import { computeOfficialVersion } from './newsUtils.js';

export const OFFICIAL_VERSION = computeOfficialVersion(OFFICIAL_UAE_UPDATES);
export const STATIC_FIXTURE_SOURCE = 'static-fixture';
export const SCRAPED_SOURCE = 'scraped';
export const OFFICIAL_SOURCE = 'official';
export const DERIVED_SOURCE = 'derived';
export const MANUAL_SOURCE = 'manual';

export function createSectionMeta({
    live = false,
    source = STATIC_FIXTURE_SOURCE,
    refreshedAt = null,
    stale = false,
    confidence = 'low',
    fallbackReason = null,
} = {}) {
    return {
        live,
        source,
        refreshedAt,
        stale,
        confidence,
        fallbackReason,
    };
}

export function buildDefaultSectionMeta(generatedAt) {
    return {
        situation: createSectionMeta(),
        news: createSectionMeta({ live: true, source: SCRAPED_SOURCE, refreshedAt: generatedAt, confidence: 'high' }),
        official: createSectionMeta(),
        readiness: createSectionMeta(),
        sentiment: createSectionMeta(),
        globe: createSectionMeta(),
        timeline: createSectionMeta(),
        shelters: createSectionMeta(),
        embassies: createSectionMeta(),
    };
}

export function buildSnapshotMeta({ generatedAt, officialVersion, dataMode, lastKnownGoodAt, sections }) {
    return {
        generatedAt,
        officialVersion,
        dataMode,
        lastKnownGoodAt,
        sections: {
            ...buildDefaultSectionMeta(generatedAt),
            ...(sections || {}),
        },
    };
}

export function buildStaticSnapshot(generatedAt) {
    return {
        situation: {
            ...SITUATION_SUMMARY,
            headline: 'Static situation summary',
            summary: 'Scenario data is being shown until enough live signals are available.',
            confidence: 'low',
            derivedFrom: [],
            supportingSignalCount: 0,
            lastUpdated: generatedAt,
        },
        official: OFFICIAL_UAE_UPDATES,
        readiness: READINESS_GUIDELINES,
        sentiment: SENTIMENT_DATA,
        globe: {
            markers: GLOBE_MARKERS,
            arcs: GLOBE_ARCS,
        },
        timeline: TIMELINE_EVENTS,
        shelters: SHELTER_DATA,
        embassies: EMBASSY_DATA,
    };
}
