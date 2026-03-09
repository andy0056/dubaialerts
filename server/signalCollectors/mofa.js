import {
    buildSignal,
    extractCandidates,
    fetchHtml,
    inferSeverityFromText,
    isRelevantOfficialText,
    loadHtml,
    parsePublishedAt,
} from './shared.js';

const MOFA_URL = 'https://www.mofa.gov.ae/en/mediahub/news';
const MOFA_SOURCE = 'UAE Ministry of Foreign Affairs';

export function parseMofaSignals(html, collectedAt = new Date().toISOString()) {
    const $ = loadHtml(html);
    const primaryCandidates = extractCandidates($, MOFA_URL, [
        'article',
        '.news-item',
        '.card',
        'a[href*="/en/mediahub/news/"]',
    ]);

    const relevantCandidates = primaryCandidates.filter((candidate) =>
        isRelevantOfficialText(`${candidate.title} ${candidate.summary}`),
    );

    const signals = relevantCandidates.slice(0, 4).map((candidate) => buildSignal({
        kind: 'official',
        title: candidate.title,
        summary: candidate.summary || 'Official UAE guidance or consular update.',
        value: 'advisory',
        severity: inferSeverityFromText(`${candidate.title} ${candidate.summary}`, 'medium'),
        source: MOFA_SOURCE,
        sourceUrl: candidate.url,
        publishedAt: parsePublishedAt(candidate.time, collectedAt),
        collectedAt,
        confidence: 'high',
        jurisdiction: 'uae',
        sourceKind: 'official',
    }));

    return {
        usedFallback: primaryCandidates.length !== relevantCandidates.length,
        signals,
        usable: signals.length > 0,
    };
}

export async function collectMofaSignals() {
    const collectedAt = new Date().toISOString();
    const html = await fetchHtml(MOFA_URL);
    return parseMofaSignals(html, collectedAt);
}
