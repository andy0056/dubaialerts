import {
    buildSignal,
    extractCandidates,
    fetchHtml,
    inferSeverityFromText,
    isRelevantOfficialText,
    loadHtml,
    parsePublishedAt,
} from './shared.js';

const NCEMA_URL = 'https://www.ncema.gov.ae/en';
const NCEMA_SOURCE = 'NCEMA';

function inferNcemaKind(text) {
    const lower = text.toLowerCase();

    if (/\bweather\b|\bflood\b|\brain\b|\bstorm\b/.test(lower)) {
        return 'weather';
    }

    if (/\bcivil defense\b|\bshelter\b|\bemergency\b/.test(lower)) {
        return 'civil-defense';
    }

    return 'official';
}

export function parseNcemaSignals(html, collectedAt = new Date().toISOString()) {
    const $ = loadHtml(html);
    const primaryCandidates = extractCandidates($, NCEMA_URL, [
        '[class*="alert"]',
        '[class*="warning"]',
        '[class*="news"]',
        'article',
        'a[href*="news"]',
    ]);

    const relevantCandidates = primaryCandidates.filter((candidate) =>
        isRelevantOfficialText(`${candidate.title} ${candidate.summary}`),
    );

    const signals = relevantCandidates.slice(0, 4).map((candidate) => {
        const text = `${candidate.title} ${candidate.summary}`;
        const kind = inferNcemaKind(text);

        return buildSignal({
            kind,
            title: candidate.title,
            summary: candidate.summary || 'NCEMA preparedness or safety guidance.',
            value: kind === 'weather' ? 'monitor' : 'guidance',
            severity: inferSeverityFromText(text, kind === 'weather' ? 'medium' : 'high'),
            source: NCEMA_SOURCE,
            sourceUrl: candidate.url,
            publishedAt: parsePublishedAt(candidate.time, collectedAt),
            collectedAt,
            confidence: 'high',
            jurisdiction: 'uae',
            sourceKind: 'official',
        });
    });

    return {
        usedFallback: primaryCandidates.length !== relevantCandidates.length,
        signals,
        usable: signals.length > 0,
    };
}

export async function collectNcemaSignals() {
    const collectedAt = new Date().toISOString();
    const html = await fetchHtml(NCEMA_URL);
    return parseNcemaSignals(html, collectedAt);
}
