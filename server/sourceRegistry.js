import { scrapeBBC, scrapeAlJazeera, scrapeAPNews } from './scrapers.js';

export const SOURCE_REGISTRY = [
    { key: 'bbc', source: 'BBC News', scrape: scrapeBBC },
    { key: 'aljazeera', source: 'Al Jazeera', scrape: scrapeAlJazeera },
    { key: 'apnews', source: 'AP News', scrape: scrapeAPNews },
];
