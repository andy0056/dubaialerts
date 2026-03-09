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
import { DATA_MODE } from './runtimeConfig.js';

export const OFFICIAL_VERSION = computeOfficialVersion(OFFICIAL_UAE_UPDATES);
export const STATIC_FIXTURE_SOURCE = 'static-fixture';
export const SCRAPED_SOURCE = 'scraped';

export function buildSectionMeta(generatedAt) {
    return {
        situation: { live: false, source: STATIC_FIXTURE_SOURCE },
        news: { live: true, source: SCRAPED_SOURCE, refreshedAt: generatedAt },
        official: { live: false, source: STATIC_FIXTURE_SOURCE },
        readiness: { live: false, source: STATIC_FIXTURE_SOURCE },
        sentiment: { live: false, source: STATIC_FIXTURE_SOURCE },
        globe: { live: false, source: STATIC_FIXTURE_SOURCE },
        timeline: { live: false, source: STATIC_FIXTURE_SOURCE },
        shelters: { live: false, source: STATIC_FIXTURE_SOURCE },
        embassies: { live: false, source: STATIC_FIXTURE_SOURCE },
    };
}

export function buildSnapshotMeta({ generatedAt, lastKnownGoodAt }) {
    return {
        generatedAt,
        officialVersion: OFFICIAL_VERSION,
        dataMode: DATA_MODE,
        lastKnownGoodAt,
        sections: buildSectionMeta(generatedAt),
    };
}

export function buildStaticSnapshot(generatedAt) {
    return {
        situation: {
            ...SITUATION_SUMMARY,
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
