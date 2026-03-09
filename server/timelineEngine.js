function parseTimestamp(value) {
    const parsed = Date.parse(value || '');
    return Number.isNaN(parsed) ? 0 : parsed;
}

function uniqueByKey(items = []) {
    const seen = new Set();

    return items.filter((item) => {
        const key = `${item.kind}:${item.title}:${item.timestamp}`;
        if (seen.has(key)) {
            return false;
        }

        seen.add(key);
        return true;
    });
}

export function buildTimelineEvents({
    signals = [],
    official = [],
    newsClusters = [],
    generatedAt = new Date().toISOString(),
    fallbackEvents = [],
} = {}) {
    const officialEvents = official.slice(0, 5).map((item) => ({
        id: `official-${item.id}`,
        kind: item.category === 'transport' ? 'transport' : 'official',
        title: item.title || item.text,
        time: 'Updated',
        timestamp: item.timestamp || item.publishedAt || generatedAt,
        confidence: item.severity === 'critical' || item.severity === 'high' ? 'high' : 'medium',
        source: item.source,
        sourceUrl: item.url || item.sourceUrl,
    }));

    const transportEvents = signals
        .filter((signal) => signal.kind === 'transport' || signal.kind === 'weather')
        .slice(0, 4)
        .map((signal) => ({
            id: `signal-${signal.id}`,
            kind: signal.kind === 'weather' ? 'weather' : 'transport',
            title: signal.title,
            time: 'Updated',
            timestamp: signal.publishedAt || signal.collectedAt || generatedAt,
            confidence: signal.confidence,
            source: signal.source,
            sourceUrl: signal.sourceUrl,
        }));

    const newsEvents = newsClusters.slice(0, 5).map((cluster) => ({
        id: `news-${cluster.id}`,
        kind: cluster.category === 'travel' ? 'transport' : 'news',
        title: cluster.title,
        time: cluster.time,
        timestamp: cluster.timestamp || generatedAt,
        confidence: cluster.relevanceScore >= 8 ? 'high' : 'medium',
        source: cluster.primarySource,
        sourceUrl: cluster.primaryUrl,
    }));

    const events = uniqueByKey([...officialEvents, ...transportEvents, ...newsEvents])
        .sort((left, right) => parseTimestamp(right.timestamp) - parseTimestamp(left.timestamp))
        .slice(0, 10);

    if (events.length > 0) {
        return events;
    }

    return (fallbackEvents || []).map((event, index) => ({
        id: `fallback-${event.id || index}`,
        kind: 'news',
        title: event.title || event.text || `Event ${index + 1}`,
        time: event.date || 'Earlier',
        timestamp: generatedAt,
        confidence: 'low',
        source: event.source || 'Scenario data',
        sourceUrl: event.url || '#',
    }));
}
