import * as cheerio from 'cheerio';
import {
    MIN_USABLE_ARTICLES,
    categorizeArticle,
    createStableHash,
    dedupeArticles,
    isMiddleEastRelated,
    sanitizeText,
} from './newsUtils.js';

const DEFAULT_HEADERS = {
    'User-Agent': 'Mozilla/5.0 (Macintosh; Intel Mac OS X 10_15_7) AppleWebKit/537.36 (KHTML, like Gecko) Chrome/122.0.0.0 Safari/537.36',
    'Accept': 'text/html,application/xhtml+xml,application/xml;q=0.9,*/*;q=0.8',
};

const REQUEST_TIMEOUT_MS = 12_000;

function absoluteUrl(baseUrl, href = '') {
    if (!href) {
        return '';
    }

    try {
        return new URL(href, baseUrl).toString();
    } catch {
        return '';
    }
}

function normalizeArticle({ source, href, summary, text, time, timestamp = new Date().toISOString() }) {
    const cleanTitle = sanitizeText(text);
    if (!cleanTitle || cleanTitle.length < 12) {
        return null;
    }

    return {
        id: createStableHash({ source, href, text: cleanTitle }),
        source,
        sourceType: 'international',
        text: cleanTitle,
        summary: sanitizeText(summary || '') || null,
        url: href,
        time: sanitizeText(time || '') || 'Recent',
        timestamp,
        category: categorizeArticle(cleanTitle),
    };
}

function finalizeArticles(source, articles) {
    return dedupeArticles(
        articles
            .map((article) => normalizeArticle({ ...article, source }))
            .filter(Boolean),
    );
}

function parseBBCPrimary($) {
    const articles = [];

    $('[data-testid="anchor-inner-wrapper"]').each((index, element) => {
        if (articles.length >= 20) {
            return false;
        }

        const $element = $(element);
        const href = absoluteUrl('https://www.bbc.com', $element.attr('href'));

        articles.push({
            href,
            summary: $element.find('p').first().text(),
            text: $element.find('h2, h3').first().text(),
            time: $element.find('time').first().text(),
        });
    });

    return articles;
}

function parseBBCFallback($) {
    const articles = [];

    $('a[href*="/news/"]').each((index, element) => {
        if (articles.length >= 20) {
            return false;
        }

        const $element = $(element);
        const text = $element.find('h2, h3').first().text() || $element.text();
        if (!isMiddleEastRelated(text)) {
            return;
        }

        articles.push({
            href: absoluteUrl('https://www.bbc.com', $element.attr('href')),
            summary: $element.find('p').first().text(),
            text,
            time: $element.find('time').first().text(),
        });
    });

    return articles;
}

export function parseBBC(html) {
    const $ = cheerio.load(html);
    const primaryArticles = finalizeArticles('BBC News', parseBBCPrimary($));

    if (primaryArticles.length >= MIN_USABLE_ARTICLES) {
        return {
            articles: primaryArticles,
            usedFallback: false,
        };
    }

    const fallbackArticles = finalizeArticles('BBC News', [
        ...primaryArticles,
        ...parseBBCFallback($),
    ]);

    return {
        articles: fallbackArticles,
        usedFallback: true,
    };
}

function parseAlJazeeraPrimary($) {
    const articles = [];

    $('article, .gc__content, .u-clickable-card__link').each((index, element) => {
        if (articles.length >= 20) {
            return false;
        }

        const $element = $(element);
        const $anchor = $element.is('a') ? $element : $element.find('a').first();
        const text = $element.find('h1, h2, h3, .gc__title').first().text();

        if (!isMiddleEastRelated(text)) {
            return;
        }

        articles.push({
            href: absoluteUrl('https://www.aljazeera.com', $anchor.attr('href')),
            summary: $element.find('.gc__excerpt, p').first().text(),
            text,
            time: $element.find('time').first().text(),
        });
    });

    return articles;
}

function parseAlJazeeraFallback($) {
    const articles = [];

    $('a[href*="/news/"], a[href*="/liveblog/"]').each((index, element) => {
        if (articles.length >= 20) {
            return false;
        }

        const $element = $(element);
        const text = $element.find('h1, h2, h3, span').first().text() || $element.text();
        if (!isMiddleEastRelated(text)) {
            return;
        }

        articles.push({
            href: absoluteUrl('https://www.aljazeera.com', $element.attr('href')),
            summary: $element.find('p').first().text(),
            text,
            time: $element.find('time').first().text(),
        });
    });

    return articles;
}

export function parseAlJazeera(html) {
    const $ = cheerio.load(html);
    const primaryArticles = finalizeArticles('Al Jazeera', parseAlJazeeraPrimary($));

    if (primaryArticles.length >= MIN_USABLE_ARTICLES) {
        return {
            articles: primaryArticles,
            usedFallback: false,
        };
    }

    const fallbackArticles = finalizeArticles('Al Jazeera', [
        ...primaryArticles,
        ...parseAlJazeeraFallback($),
    ]);

    return {
        articles: fallbackArticles,
        usedFallback: true,
    };
}

function parseAPPrimary($) {
    const articles = [];

    $('a.Link, a[data-key="card-headline"], .PagePromo a').each((index, element) => {
        if (articles.length >= 20) {
            return false;
        }

        const $element = $(element);
        const text = $element.find('h1, h2, h3, .PagePromo-title, .CardHeadline').text() || $element.text();
        if (!isMiddleEastRelated(text)) {
            return;
        }

        articles.push({
            href: absoluteUrl('https://apnews.com', $element.attr('href')),
            summary: $element.closest('article').find('p').first().text(),
            text,
            time: $element.closest('article').find('time').first().text(),
        });
    });

    return articles;
}

function parseAPFallback($) {
    const articles = [];

    $('a[href*="/article/"], a[href*="/live/"]').each((index, element) => {
        if (articles.length >= 20) {
            return false;
        }

        const $element = $(element);
        const text = $element.find('h1, h2, h3, span').first().text() || $element.text();
        if (!isMiddleEastRelated(text)) {
            return;
        }

        articles.push({
            href: absoluteUrl('https://apnews.com', $element.attr('href')),
            summary: $element.closest('article').find('p').first().text(),
            text,
            time: $element.closest('article').find('time').first().text(),
        });
    });

    return articles;
}

export function parseAPNews(html) {
    const $ = cheerio.load(html);
    const primaryArticles = finalizeArticles('AP News', parseAPPrimary($));

    if (primaryArticles.length >= MIN_USABLE_ARTICLES) {
        return {
            articles: primaryArticles,
            usedFallback: false,
        };
    }

    const fallbackArticles = finalizeArticles('AP News', [
        ...primaryArticles,
        ...parseAPFallback($),
    ]);

    return {
        articles: fallbackArticles,
        usedFallback: true,
    };
}

async function fetchHtml(url) {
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

async function scrapeSource(url, parser) {
    const html = await fetchHtml(url);
    const parsed = parser(html);

    return {
        ...parsed,
        usable: parsed.articles.length >= MIN_USABLE_ARTICLES,
    };
}

export async function scrapeBBC() {
    return scrapeSource('https://www.bbc.com/news/world/middle_east', parseBBC);
}

export async function scrapeAlJazeera() {
    return scrapeSource('https://www.aljazeera.com/news', parseAlJazeera);
}

export async function scrapeAPNews() {
    return scrapeSource('https://apnews.com/hub/middle-east', parseAPNews);
}
