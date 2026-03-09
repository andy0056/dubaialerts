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

const DUBAI_AIRPORTS_URL = 'https://www.dubaiairports.ae/';
const DUBAI_AIRPORTS_SOURCE = 'Dubai Airports';

function inferTransportSeverity(text) {
    const value = inferTransportValue(text);
    if (value === 'suspended') {
        return 'critical';
    }

    if (value === 'restricted' || value === 'delayed') {
        return 'high';
    }

    if (value === 'watch') {
        return 'medium';
    }

    return inferSeverityFromText(text, 'medium');
}

export function parseDubaiAirportSignals(html, collectedAt = new Date().toISOString()) {
    const $ = loadHtml(html);
    const primaryCandidates = extractCandidates($, DUBAI_AIRPORTS_URL, [
        '[class*="alert"]',
        '[class*="notice"]',
        '[class*="update"]',
        'article',
        'a[href*="travel"]',
        'a[href*="news"]',
    ]);

    const relevantCandidates = primaryCandidates.filter((candidate) =>
        isRelevantOfficialText(`${candidate.title} ${candidate.summary}`),
    );

    const signals = relevantCandidates.slice(0, 3).map((candidate, index) => {
        const text = `${candidate.title} ${candidate.summary}`;
        const value = inferTransportValue(text);

        return buildSignal({
            id: index === 0 ? 'airport_ops_dxb' : undefined,
            kind: 'transport',
            title: candidate.title,
            summary: candidate.summary || 'DXB operations update from Dubai Airports.',
            value,
            severity: inferTransportSeverity(text),
            source: DUBAI_AIRPORTS_SOURCE,
            sourceUrl: candidate.url,
            publishedAt: parsePublishedAt(candidate.time, collectedAt),
            collectedAt,
            confidence: 'high',
            jurisdiction: 'dubai',
            sourceKind: 'operational',
        });
    });

    return {
        usedFallback: primaryCandidates.length !== relevantCandidates.length,
        signals,
        usable: signals.length > 0,
    };
}

export async function collectDubaiAirportSignals() {
    const collectedAt = new Date().toISOString();
    const html = await fetchHtml(DUBAI_AIRPORTS_URL);
    return parseDubaiAirportSignals(html, collectedAt);
}
