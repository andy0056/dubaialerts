import { readFileSync } from 'node:fs';
import { describe, expect, it } from 'vitest';
import { parseAPNews, parseAlJazeera, parseBBC } from '../server/scrapers.js';

function readFixture(name) {
    return readFileSync(new URL(`./fixtures/${name}`, import.meta.url), 'utf8');
}

describe('scraper parsers', () => {
    it('parses BBC fixture content with primary selectors', () => {
        const result = parseBBC(readFixture('bbc.html'));

        expect(result.usedFallback).toBe(false);
        expect(result.articles).toHaveLength(3);
        expect(result.articles[0].source).toBe('BBC News');
    });

    it('parses Al Jazeera fixture content with primary selectors', () => {
        const result = parseAlJazeera(readFixture('aljazeera.html'));

        expect(result.usedFallback).toBe(false);
        expect(result.articles).toHaveLength(3);
        expect(result.articles[0].source).toBe('Al Jazeera');
    });

    it('parses AP fixture content with primary selectors', () => {
        const result = parseAPNews(readFixture('apnews.html'));

        expect(result.usedFallback).toBe(false);
        expect(result.articles).toHaveLength(3);
        expect(result.articles[0].source).toBe('AP News');
    });

    it('falls back to generic BBC selectors when primary markup is missing', () => {
        const fallbackHtml = `
            <main>
                <a href="/news/articles/c1"><h2>Iran missile barrage keeps Gulf states on edge</h2></a>
                <a href="/news/articles/c2"><h2>Dubai airport disruptions continue after drone threats</h2></a>
                <a href="/news/articles/c3"><h2>Tehran oil depot fire intensifies as conflict enters another day</h2></a>
            </main>
        `;

        const result = parseBBC(fallbackHtml);

        expect(result.usedFallback).toBe(true);
        expect(result.articles).toHaveLength(3);
    });
});
