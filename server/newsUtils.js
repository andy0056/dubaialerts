import { createHash } from 'node:crypto';

export const MIN_USABLE_ARTICLES = 3;
export const STALE_AFTER_MS = 30 * 60 * 1000;
export const MAX_CACHE_AGE_MS = 6 * 60 * 60 * 1000;

const STOP_WORDS = new Set([
    'a',
    'an',
    'and',
    'are',
    'as',
    'at',
    'for',
    'from',
    'in',
    'into',
    'is',
    'it',
    'of',
    'on',
    'or',
    'that',
    'the',
    'their',
    'this',
    'to',
    'up',
    'with',
]);

const BOILERPLATE_PATTERNS = [
    /\bbreaking\b/g,
    /\blive updates?\b/g,
    /\blive blog\b/g,
    /\bwatch\b/g,
    /\bvideo\b/g,
    /\banalysis\b/g,
    /\bphotos?\b/g,
];

const SYNONYM_PATTERNS = [
    [/\bu\.?s\.?\b/g, 'us'],
    [/\bu\.?a\.?e\.?\b/g, 'uae'],
    [/\bemirates\b/g, 'uae'],
    [/\bgulf states?\b/g, 'gulf'],
    [/\bmiddle east\b/g, 'middleeast'],
    [/\biranian\b/g, 'iran'],
    [/\bisraeli\b/g, 'israel'],
];

export const SOURCE_PRIORITY = {
    'Al Jazeera': 0,
    'AP News': 1,
    'BBC News': 2,
};

export function sanitizeText(value = '') {
    return value.replace(/\s+/g, ' ').trim();
}

export function createStableHash(value) {
    return createHash('sha1').update(JSON.stringify(value)).digest('hex').slice(0, 12);
}

export function normalizeTitle(title = '') {
    let normalized = sanitizeText(title).toLowerCase();

    BOILERPLATE_PATTERNS.forEach((pattern) => {
        normalized = normalized.replace(pattern, ' ');
    });

    SYNONYM_PATTERNS.forEach(([pattern, replacement]) => {
        normalized = normalized.replace(pattern, replacement);
    });

    normalized = normalized
        .replace(/['’"]/g, '')
        .replace(/[^a-z0-9\s-]/g, ' ')
        .replace(/-/g, ' ')
        .replace(/\s+/g, ' ')
        .trim();

    return normalized
        .split(' ')
        .filter(Boolean)
        .filter((token) => !STOP_WORDS.has(token))
        .join(' ');
}

export function tokenizeTitle(title = '') {
    const normalized = normalizeTitle(title);
    return normalized ? normalized.split(' ') : [];
}

export function calculateTitleSimilarity(leftTitle = '', rightTitle = '') {
    const leftTokens = new Set(tokenizeTitle(leftTitle));
    const rightTokens = new Set(tokenizeTitle(rightTitle));
    const sharedTokens = [...leftTokens].filter((token) => rightTokens.has(token));
    const unionSize = new Set([...leftTokens, ...rightTokens]).size;
    const score = unionSize === 0 ? 0 : sharedTokens.length / unionSize;

    return {
        score,
        sharedTokens,
    };
}

export function getSourcePriority(source = '') {
    return SOURCE_PRIORITY[source] ?? Number.MAX_SAFE_INTEGER;
}

export function dedupeArticles(articles = []) {
    const seen = new Set();

    return articles.filter((article) => {
        const titleKey = normalizeTitle(article.text);
        const key = `${article.source}:${article.url || titleKey}:${titleKey}`;

        if (!titleKey || seen.has(key)) {
            return false;
        }

        seen.add(key);
        return true;
    });
}

export function categorizeArticle(title) {
    const lower = title.toLowerCase();
    if (lower.includes('strike') || lower.includes('bomb') || lower.includes('missile') || lower.includes('attack') || lower.includes('military')) return 'military';
    if (lower.includes('diplomacy') || lower.includes('summit') || lower.includes('negotiate') || lower.includes('talks')) return 'diplomacy';
    if (lower.includes('gulf') || lower.includes('uae') || lower.includes('bahrain') || lower.includes('kuwait') || lower.includes('qatar') || lower.includes('dubai')) return 'gulf-impact';
    if (lower.includes('oil') || lower.includes('gas') || lower.includes('price') || lower.includes('market') || lower.includes('supply chain') || lower.includes('economy')) return 'economy';
    if (lower.includes('trump') || lower.includes('leader') || lower.includes('election') || lower.includes('government') || lower.includes('surrender')) return 'politics';
    if (lower.includes('intelligence') || lower.includes('russia') || lower.includes('spy')) return 'intelligence';
    if (lower.includes('misinformation') || lower.includes('fake') || lower.includes('verify')) return 'misinformation';
    if (lower.includes('flight') || lower.includes('travel') || lower.includes('stranded') || lower.includes('evacuat')) return 'travel';
    if (lower.includes('analysis') || lower.includes('opinion') || lower.includes('heading')) return 'analysis';
    return 'general';
}

export function isMiddleEastRelated(text = '') {
    const keywords = [
        'iran',
        'israel',
        'uae',
        'emirates',
        'dubai',
        'abu dhabi',
        'tehran',
        'beirut',
        'lebanon',
        'hezbollah',
        'hamas',
        'gaza',
        'middle east',
        'gulf',
        'bahrain',
        'kuwait',
        'qatar',
        'saudi',
        'strait of hormuz',
        'hormuz',
        'drone',
        'missile',
        'strike',
        'war',
        'conflict',
        'attack',
        'military',
        'irgc',
        'oil',
        'netanyahu',
        'khamenei',
    ];
    const lower = text.toLowerCase();

    return keywords.some((keyword) => lower.includes(keyword));
}

function comparePrimaryCandidate(left, right) {
    const sourcePriorityDelta = getSourcePriority(left.source) - getSourcePriority(right.source);
    if (sourcePriorityDelta !== 0) {
        return sourcePriorityDelta;
    }

    const summaryDelta = Number(Boolean(right.summary)) - Number(Boolean(left.summary));
    if (summaryDelta !== 0) {
        return summaryDelta;
    }

    return right.text.length - left.text.length;
}

export function pickPrimaryArticle(articles = []) {
    return [...articles].sort(comparePrimaryCandidate)[0] ?? null;
}

function inferClusterCategory(articles) {
    const counts = new Map();

    articles.forEach((article) => {
        const category = article.category || 'general';
        counts.set(category, (counts.get(category) || 0) + 1);
    });

    return [...counts.entries()].sort((left, right) => right[1] - left[1])[0]?.[0] || 'general';
}

function getLatestTimestamp(articles) {
    return articles.reduce((latest, article) => {
        const current = Date.parse(article.timestamp || '');
        if (!Number.isNaN(current) && current > latest) {
            return current;
        }
        return latest;
    }, 0);
}

function shouldClusterArticle(article, clusterArticles) {
    const fingerprint = normalizeTitle(article.text);

    return clusterArticles.some((existingArticle) => {
        const existingFingerprint = normalizeTitle(existingArticle.text);

        if (fingerprint && fingerprint === existingFingerprint) {
            return true;
        }

        const { score, sharedTokens } = calculateTitleSimilarity(article.text, existingArticle.text);
        return sharedTokens.length >= 3 && score >= 0.7;
    });
}

export function clusterArticles(articles = []) {
    const sortedArticles = dedupeArticles(articles).sort((left, right) => {
        const timeDelta = Date.parse(right.timestamp || '') - Date.parse(left.timestamp || '');
        if (!Number.isNaN(timeDelta) && timeDelta !== 0) {
            return timeDelta;
        }

        return getSourcePriority(left.source) - getSourcePriority(right.source);
    });

    const rawClusters = [];

    sortedArticles.forEach((article) => {
        const existingCluster = rawClusters.find((cluster) => shouldClusterArticle(article, cluster.articles));
        if (existingCluster) {
            existingCluster.articles.push(article);
            return;
        }

        rawClusters.push({ articles: [article] });
    });

    return rawClusters
        .map((cluster) => {
            const primary = pickPrimaryArticle(cluster.articles);
            const orderedSources = [...cluster.articles].sort(comparePrimaryCandidate);
            const latestTimestamp = getLatestTimestamp(cluster.articles);
            const category = primary?.category || inferClusterCategory(cluster.articles);

            return {
                id: createStableHash({
                    sources: orderedSources.map((article) => article.source),
                    title: normalizeTitle(primary?.text || orderedSources[0]?.text || ''),
                }),
                title: primary?.text || orderedSources[0]?.text || 'Untitled story',
                category,
                primarySource: primary?.source || orderedSources[0]?.source || 'Unknown',
                primaryUrl: primary?.url || orderedSources[0]?.url || '#',
                time: primary?.time || orderedSources[0]?.time || 'Recent',
                timestamp: latestTimestamp ? new Date(latestTimestamp).toISOString() : primary?.timestamp || null,
                summary: primary?.summary || null,
                relatedCount: orderedSources.length,
                sources: orderedSources.map((article) => ({
                    source: article.source,
                    url: article.url,
                    time: article.time,
                    timestamp: article.timestamp,
                    summary: article.summary,
                    title: article.text,
                })),
            };
        })
        .sort((left, right) => Date.parse(right.timestamp || '') - Date.parse(left.timestamp || ''));
}

export function computeOfficialVersion(officialUpdates = []) {
    return createStableHash(
        officialUpdates.map(({ id, timestamp, text, urgent }) => ({
            id,
            timestamp,
            text,
            urgent,
        })),
    );
}

export function resolveSourceStatus(entry, now = Date.now()) {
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

export function hasActiveArticles(entry, now = Date.now()) {
    return resolveSourceStatus(entry, now) !== 'failed' && Array.isArray(entry.articles) && entry.articles.length > 0;
}

export function summarizeSourceCache(entry, now = Date.now()) {
    return {
        source: entry.source,
        status: resolveSourceStatus(entry, now),
        lastSuccessAt: entry.lastSuccessAt,
        lastAttemptAt: entry.lastAttemptAt,
        articleCount: entry.articleCount,
        errorMessage: entry.errorMessage,
    };
}
