import { MAX_CACHE_AGE_MS, STALE_AFTER_MS, createStableHash, sanitizeText } from './newsUtils.js';

const SEVERITY_ORDER = {
    low: 0,
    medium: 1,
    high: 2,
    critical: 3,
};

const CONFIDENCE_ORDER = {
    low: 0,
    medium: 1,
    high: 2,
};

function parseTimestamp(value) {
    const parsed = Date.parse(value || '');
    return Number.isNaN(parsed) ? null : parsed;
}

export function createCollectorCacheEntry({ key, source }) {
    return {
        key,
        source,
        signals: [],
        signalCount: 0,
        errorMessage: 'Initial collection pending',
        lastAttemptAt: null,
        lastSuccessAt: null,
        statusHint: 'failed',
        usedFallback: false,
        successCount: 0,
        failureCount: 0,
    };
}

export function hydrateCollectorCache(collectorRegistry, persistedCollectorCache = {}) {
    return Object.fromEntries(
        collectorRegistry.map((definition) => {
            const existing = persistedCollectorCache?.[definition.key] || {};

            return [
                definition.key,
                {
                    ...createCollectorCacheEntry(definition),
                    ...existing,
                    key: definition.key,
                    source: definition.source,
                    signals: Array.isArray(existing.signals) ? existing.signals : [],
                    signalCount: Number.isFinite(existing.signalCount)
                        ? existing.signalCount
                        : Array.isArray(existing.signals)
                            ? existing.signals.length
                            : 0,
                    successCount: Number.isFinite(existing.successCount) ? existing.successCount : 0,
                    failureCount: Number.isFinite(existing.failureCount) ? existing.failureCount : 0,
                },
            ];
        }),
    );
}

export function resolveCollectorStatus(entry, now = Date.now()) {
    if (!entry.lastSuccessAt) {
        return 'failed';
    }

    const ageMs = now - Date.parse(entry.lastSuccessAt);
    if (ageMs > MAX_CACHE_AGE_MS) {
        return 'failed';
    }

    if (ageMs > STALE_AFTER_MS) {
        return 'stale';
    }

    if (entry.statusHint === 'degraded' || entry.usedFallback) {
        return 'degraded';
    }

    return 'ok';
}

export function hasActiveSignals(entry, now = Date.now()) {
    return resolveCollectorStatus(entry, now) !== 'failed'
        && Array.isArray(entry.signals)
        && entry.signals.length > 0;
}

export function summarizeCollectorCache(entry, now = Date.now()) {
    return {
        source: entry.source,
        status: resolveCollectorStatus(entry, now),
        lastSuccessAt: entry.lastSuccessAt,
        lastAttemptAt: entry.lastAttemptAt,
        signalCount: entry.signalCount,
        errorMessage: entry.errorMessage,
    };
}

export function buildSignalInventory({ collectorCache = {}, newsClusters = [], generatedAt, now = Date.now() }) {
    const collectorSignals = Object.values(collectorCache)
        .filter((entry) => hasActiveSignals(entry, now))
        .flatMap((entry) => entry.signals || [])
        .map((signal) => normalizeSignal(signal, generatedAt));
    const newsDerivedSignals = deriveSignalsFromNews(newsClusters, generatedAt);

    return dedupeSignals([...collectorSignals, ...newsDerivedSignals]).sort(compareSignals);
}

export function normalizeSignal(signal, generatedAt = new Date().toISOString()) {
    const collectedAt = signal.collectedAt || generatedAt;
    const publishedAt = signal.publishedAt || collectedAt;
    const severity = signal.severity || 'medium';
    const confidence = signal.confidence || (signal.sourceKind === 'news-derived' ? 'medium' : 'high');

    return {
        ...signal,
        id: signal.id || createStableHash({ title: signal.title, source: signal.source, sourceUrl: signal.sourceUrl }),
        title: sanitizeText(signal.title || 'Untitled signal'),
        summary: sanitizeText(signal.summary || '') || null,
        value: signal.value || 'monitor',
        severity,
        confidence,
        jurisdiction: signal.jurisdiction || 'regional',
        sourceKind: signal.sourceKind || 'official',
        collectedAt,
        publishedAt,
        expiresAt: signal.expiresAt || new Date(Date.parse(collectedAt) + MAX_CACHE_AGE_MS).toISOString(),
    };
}

function compareSignals(left, right) {
    const severityDelta = (SEVERITY_ORDER[right.severity] ?? 0) - (SEVERITY_ORDER[left.severity] ?? 0);
    if (severityDelta !== 0) {
        return severityDelta;
    }

    const confidenceDelta = (CONFIDENCE_ORDER[right.confidence] ?? 0) - (CONFIDENCE_ORDER[left.confidence] ?? 0);
    if (confidenceDelta !== 0) {
        return confidenceDelta;
    }

    return (parseTimestamp(right.publishedAt) ?? 0) - (parseTimestamp(left.publishedAt) ?? 0);
}

function dedupeSignals(signals = []) {
    const seen = new Set();

    return signals.filter((signal) => {
        const key = signal.id || `${signal.kind}:${signal.source}:${signal.title}`;
        if (seen.has(key)) {
            return false;
        }

        seen.add(key);
        return true;
    });
}

function createNewsDerivedSignal({ id, kind, title, summary, value, severity, sourceUrl, publishedAt, jurisdiction }) {
    return normalizeSignal({
        id,
        kind,
        title,
        summary,
        value,
        severity,
        source: 'Clustered News',
        sourceUrl,
        publishedAt,
        collectedAt: publishedAt,
        confidence: 'medium',
        jurisdiction,
        sourceKind: 'news-derived',
    }, publishedAt);
}

export function deriveSignalsFromNews(newsClusters = [], generatedAt = new Date().toISOString()) {
    const signals = [];

    newsClusters.slice(0, 8).forEach((cluster) => {
        const title = `${cluster.title} ${cluster.summary || ''}`.toLowerCase();
        const timestamp = cluster.timestamp || generatedAt;

        if (/\bhormuz\b|\bshipping\b|\bmaritime\b|\boil depot\b|\bstrait\b/.test(title)) {
            signals.push(createNewsDerivedSignal({
                id: `maritime-${cluster.id}`,
                kind: 'maritime',
                title: cluster.title,
                summary: 'Regional shipping or energy infrastructure risk may affect fuel, delivery times, and maritime movement.',
                value: 'elevated-risk',
                severity: /closed|halt|strike|attack/.test(title) ? 'high' : 'medium',
                sourceUrl: cluster.primaryUrl,
                publishedAt: timestamp,
                jurisdiction: 'regional',
            }));
        }

        if (/\bairport\b|\bflight\b|\bairline\b|\bairspace\b|\btravel\b/.test(title) || cluster.category === 'travel') {
            signals.push(createNewsDerivedSignal({
                id: `travel-${cluster.id}`,
                kind: 'transport',
                title: cluster.title,
                summary: 'Travel conditions may be changing. Confirm schedules directly with airlines and airports before departure.',
                value: 'watch',
                severity: /cancel|suspend|restricted/.test(title) ? 'high' : 'medium',
                sourceUrl: cluster.primaryUrl,
                publishedAt: timestamp,
                jurisdiction: /\buae\b|\bdubai\b|\babu dhabi\b/.test(title) ? 'uae' : 'regional',
            }));
        }

        if (/\buae\b|\bdubai\b|\babu dhabi\b|\bgulf\b/.test(title) || cluster.category === 'gulf-impact') {
            signals.push(createNewsDerivedSignal({
                id: `regional-${cluster.id}`,
                kind: 'official',
                title: cluster.title,
                summary: 'This development has direct or indirect regional relevance for citizens in the UAE.',
                value: 'monitor',
                severity: /attack|strike|warning|threat/.test(title) ? 'high' : 'medium',
                sourceUrl: cluster.primaryUrl,
                publishedAt: timestamp,
                jurisdiction: 'uae',
            }));
        }
    });

    return dedupeSignals(signals);
}

function inferClusterWhyItMatters(cluster) {
    const haystack = `${cluster.title} ${cluster.summary || ''}`.toLowerCase();

    if (/\bairport\b|\bflight\b|\bairline\b|\bairspace\b|\btravel\b/.test(haystack) || cluster.category === 'travel') {
        return 'This may change flight schedules, airport access, or airline guidance for UAE travellers.';
    }

    if (/\bhormuz\b|\bshipping\b|\bmaritime\b|\boil\b/.test(haystack) || cluster.category === 'economy') {
        return 'This may affect shipping lanes, fuel prices, or supply chains in the Gulf.';
    }

    if (/\buae\b|\bdubai\b|\babu dhabi\b|\bgulf\b/.test(haystack) || cluster.category === 'gulf-impact') {
        return 'This has direct regional relevance and could affect safety guidance or operational conditions in the UAE.';
    }

    if (cluster.category === 'diplomacy') {
        return 'This could shape the next round of official guidance, airline policy, or regional de-escalation efforts.';
    }

    return 'This helps explain the broader regional risk picture that official guidance may respond to next.';
}

function calculateClusterRelevance(cluster) {
    const haystack = `${cluster.title} ${cluster.summary || ''}`.toLowerCase();
    let score = 0;

    if (cluster.category === 'gulf-impact') score += 5;
    if (cluster.category === 'travel') score += 5;
    if (cluster.category === 'economy') score += 3;
    if (cluster.category === 'diplomacy') score += 2;
    if (/\buae\b|\bdubai\b|\babu dhabi\b/.test(haystack)) score += 5;
    if (/\bairport\b|\bflight\b|\bairline\b/.test(haystack)) score += 5;
    if (/\bhormuz\b|\bshipping\b|\bmaritime\b/.test(haystack)) score += 4;
    if (/\bwarning\b|\balert\b|\bclosed\b|\brestricted\b/.test(haystack)) score += 2;

    return score;
}

export function prioritizeNewsClusters(newsClusters = []) {
    return [...newsClusters]
        .map((cluster) => ({
            ...cluster,
            relevanceScore: calculateClusterRelevance(cluster),
            whyThisMatters: inferClusterWhyItMatters(cluster),
        }))
        .sort((left, right) => {
            const scoreDelta = right.relevanceScore - left.relevanceScore;
            if (scoreDelta !== 0) {
                return scoreDelta;
            }

            return (parseTimestamp(right.timestamp) ?? 0) - (parseTimestamp(left.timestamp) ?? 0);
        });
}

export function buildOfficialUpdates(signals = [], fallbackItems = []) {
    const officialSignals = signals.filter((signal) => signal.sourceKind !== 'news-derived');

    if (officialSignals.length === 0) {
        return {
            items: fallbackItems,
            live: false,
            refreshedAt: null,
            confidence: 'low',
            fallbackReason: 'No current official or operational signals were parsed successfully.',
        };
    }

    const items = officialSignals.slice(0, 8).map((signal) => ({
        id: signal.id,
        issuer: signal.source,
        source: signal.source,
        sourceType: signal.sourceKind,
        time: 'Updated',
        timestamp: signal.publishedAt,
        text: signal.summary || signal.title,
        summary: signal.summary,
        title: signal.title,
        urgent: signal.severity === 'high' || signal.severity === 'critical',
        url: signal.sourceUrl,
        verified: true,
        severity: signal.severity,
        jurisdiction: signal.jurisdiction,
        category: signal.kind,
        publishedAt: signal.publishedAt,
        sourceUrl: signal.sourceUrl,
    }));

    return {
        items,
        live: true,
        refreshedAt: items[0]?.timestamp || null,
        confidence: items.some((item) => item.severity === 'critical' || item.severity === 'high') ? 'high' : 'medium',
        fallbackReason: null,
    };
}

export function buildSectionTrust({
    live = false,
    source,
    refreshedAt = null,
    stale = false,
    confidence = 'medium',
    fallbackReason = null,
}) {
    return {
        live,
        source,
        refreshedAt,
        stale,
        confidence,
        fallbackReason,
    };
}

export function isSectionStale(refreshedAt, now = Date.now()) {
    const timestamp = parseTimestamp(refreshedAt);
    if (timestamp === null) {
        return false;
    }

    return now - timestamp > STALE_AFTER_MS;
}

export function computeDataMode(sectionMeta = {}) {
    const liveDerivedSections = ['official', 'situation', 'readiness', 'timeline'].some((key) => {
        const section = sectionMeta[key];
        return section && section.source !== 'static-fixture';
    });

    return liveDerivedSections ? 'mostly-live-citizen' : 'demo-labeled';
}
