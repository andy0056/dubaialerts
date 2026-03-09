import {
    buildSignal,
    extractCandidates,
    fetchHtml,
    inferSeverityFromText,
    inferTransportValue,
    isRelevantOfficialText,
    loadHtml,
    parsePublishedAt,
} from './shared.js';

const ZAYED_AIRPORT_URL = 'https://www.zayedinternationalairport.ae/en/travel-alerts';
const ZAYED_AIRPORT_SOURCE = 'Zayed International Airport';

function inferTransportSeverity(text) {
    const value = inferTransportValue(text);
    if (value === 'suspended') {
        return 'critical';
    }

    if (value === 'restricted' || value === 'delayed') {
        return 'high';
    }

    return inferSeverityFromText(text, 'medium');
}

export function parseZayedAirportSignals(html, collectedAt = new Date().toISOString()) {
    const $ = loadHtml(html);
    const primaryCandidates = extractCandidates($, ZAYED_AIRPORT_URL, [
        '[class*="travel"]',
        '[class*="alert"]',
        '[class*="notice"]',
        'article',
        'a[href*="travel-alerts"]',
        'a[href*="news"]',
    ]);

    const relevantCandidates = primaryCandidates.filter((candidate) =>
        isRelevantOfficialText(`${candidate.title} ${candidate.summary}`),
    );

    const signals = relevantCandidates.slice(0, 3).map((candidate, index) => {
        const text = `${candidate.title} ${candidate.summary}`;
        const value = inferTransportValue(text);

        return buildSignal({
            id: index === 0 ? 'airport_ops_auh' : undefined,
            kind: 'transport',
            title: candidate.title,
            summary: candidate.summary || 'AUH operations update from Zayed International Airport.',
            value,
            severity: inferTransportSeverity(text),
            source: ZAYED_AIRPORT_SOURCE,
            sourceUrl: candidate.url,
            publishedAt: parsePublishedAt(candidate.time, collectedAt),
            collectedAt,
            confidence: 'high',
            jurisdiction: 'abu-dhabi',
            sourceKind: 'operational',
        });
    });

    return {
        usedFallback: primaryCandidates.length !== relevantCandidates.length,
        signals,
        usable: signals.length > 0,
    };
}

export async function collectZayedAirportSignals() {
    const collectedAt = new Date().toISOString();
    const html = await fetchHtml(ZAYED_AIRPORT_URL);
    return parseZayedAirportSignals(html, collectedAt);
}
