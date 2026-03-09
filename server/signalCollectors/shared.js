import * as cheerio from 'cheerio';
import { createStableHash, sanitizeText } from '../newsUtils.js';

const DEFAULT_HEADERS = {
    'User-Agent': 'Mozilla/5.0 (Macintosh; Intel Mac OS X 10_15_7) AppleWebKit/537.36 (KHTML, like Gecko) Chrome/122.0.0.0 Safari/537.36',
    'Accept': 'text/html,application/xhtml+xml,application/xml;q=0.9,*/*;q=0.8',
};

const REQUEST_TIMEOUT_MS = 12_000;

const HIGH_SEVERITY_PATTERNS = [
    /\bclosed\b/i,
    /\bsuspend(?:ed|ing)?\b/i,
    /\bcancel(?:led|ation|ing)?\b/i,
    /\brestrict(?:ed|ion|ing)?\b/i,
    /\bwarning\b/i,
    /\balert\b/i,
    /\bemergency\b/i,
];

const CRITICAL_SEVERITY_PATTERNS = [
    /\bevac(?:uation|uate|uee)?\b/i,
    /\battack\b/i,
    /\bmissile\b/i,
    /\bstrike\b/i,
    /\bshelter\b/i,
    /\bimmediately\b/i,
];

const RELEVANCE_PATTERNS = [
    /\btravel\b/i,
    /\bairport\b/i,
    /\bflight\b/i,
    /\bairspace\b/i,
    /\bairline\b/i,
    /\badvisory\b/i,
    /\bwarning\b/i,
    /\balert\b/i,
    /\bsafety\b/i,
    /\bemergency\b/i,
    /\bcitizens?\b/i,
    /\bconsular\b/i,
    /\bevacu/i,
    /\bweather\b/i,
    /\bstorm\b/i,
    /\bflood\b/i,
    /\bsecurity\b/i,
    /\bregional\b/i,
    /\buae\b/i,
    /\bdubai\b/i,
    /\babu dhabi\b/i,
    /\bzayed\b/i,
    /\bhormuz\b/i,
];

export function absoluteUrl(baseUrl, href = '') {
    if (!href) {
        return '';
    }

    try {
        return new URL(href, baseUrl).toString();
    } catch {
        return '';
    }
}

export async function fetchHtml(url) {
    const controller = new AbortController();
    const timeoutId = setTimeout(() => controller.abort(), REQUEST_TIMEOUT_MS);

    try {
        const response = await fetch(url, {
            headers: DEFAULT_HEADERS,
            signal: controller.signal,
        });

        if (!response.ok) {
            throw new Error(`Request failed with ${response.status}`);
        }

        return await response.text();
    } finally {
        clearTimeout(timeoutId);
    }
}

export function parsePublishedAt(value, fallback = new Date().toISOString()) {
    const cleanValue = sanitizeText(value || '');
    if (!cleanValue) {
        return fallback;
    }

    const parsed = Date.parse(cleanValue);
    return Number.isNaN(parsed) ? fallback : new Date(parsed).toISOString();
}

export function inferSeverityFromText(text = '', fallback = 'medium') {
    const cleanText = sanitizeText(text);

    if (CRITICAL_SEVERITY_PATTERNS.some((pattern) => pattern.test(cleanText))) {
        return 'critical';
    }

    if (HIGH_SEVERITY_PATTERNS.some((pattern) => pattern.test(cleanText))) {
        return 'high';
    }

    return fallback;
}

export function isRelevantOfficialText(text = '') {
    const cleanText = sanitizeText(text);
    return RELEVANCE_PATTERNS.some((pattern) => pattern.test(cleanText));
}

export function inferTransportValue(text = '') {
    const cleanText = sanitizeText(text).toLowerCase();

    if (/\bclosed\b|\bsuspended\b|\bcancel/.test(cleanText)) {
        return 'suspended';
    }

    if (/\brestrict/.test(cleanText)) {
        return 'restricted';
    }

    if (/\bdelay/.test(cleanText)) {
        return 'delayed';
    }

    if (/\bnormal\b|\bresume/.test(cleanText)) {
        return 'normal';
    }

    return 'watch';
}

export function buildSignal({
    id,
    kind,
    title,
    value,
    severity = 'medium',
    source,
    sourceUrl,
    publishedAt,
    collectedAt,
    confidence = 'medium',
    jurisdiction = 'regional',
    summary = null,
    sourceKind = 'official',
    expiresAt,
}) {
    const normalizedTitle = sanitizeText(title);
    const normalizedSummary = sanitizeText(summary || '') || null;
    const effectiveCollectedAt = collectedAt || new Date().toISOString();
    const effectivePublishedAt = publishedAt || effectiveCollectedAt;

    return {
        id: id || createStableHash({ kind, source, sourceUrl, title: normalizedTitle }),
        kind,
        title: normalizedTitle,
        summary: normalizedSummary,
        value,
        severity,
        source,
        sourceUrl,
        publishedAt: effectivePublishedAt,
        collectedAt: effectiveCollectedAt,
        confidence,
        expiresAt: expiresAt || new Date(Date.parse(effectiveCollectedAt) + (6 * 60 * 60 * 1000)).toISOString(),
        jurisdiction,
        sourceKind,
    };
}

export function loadHtml(html) {
    return cheerio.load(html);
}

export function extractCandidates($, baseUrl, selectors = [], limit = 8) {
    const candidates = [];
    const seen = new Set();

    selectors.forEach((selector) => {
        $(selector).each((index, element) => {
            if (candidates.length >= limit) {
                return false;
            }

            const $element = $(element);
            const $anchor = $element.is('a') ? $element : $element.find('a').first();
            const href = absoluteUrl(baseUrl, $anchor.attr('href') || $element.attr('href'));
            const title = sanitizeText(
                $element.find('h1, h2, h3, h4, [class*="title"], [class*="headline"]').first().text() ||
                $anchor.text() ||
                $element.text(),
            );

            if (!title) {
                return;
            }

            const key = `${href}:${title}`;
            if (seen.has(key)) {
                return;
            }

            seen.add(key);
            candidates.push({
                url: href || baseUrl,
                title,
                summary: sanitizeText($element.find('p, [class*="summary"], [class*="excerpt"]').first().text()),
                time: sanitizeText($element.find('time, [datetime], [class*="date"]').first().text()),
            });
        });
    });

    return candidates;
}
