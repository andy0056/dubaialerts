function hasSignal(signals = [], predicate) {
    return signals.some(predicate);
}

function uniqueById(items = []) {
    const seen = new Set();

    return items.filter((item) => {
        if (seen.has(item.id)) {
            return false;
        }

        seen.add(item.id);
        return true;
    });
}

function fallbackGuidance(generatedAt) {
    return [
        {
            id: 'fallback-follow-official',
            icon: 'ShieldCheck',
            title: 'Follow official UAE guidance first',
            text: 'Use NCEMA, MoFA, airport operators, and local authorities as your primary source for safety and travel decisions.',
            priority: 'high',
            source: 'Fallback guidance',
            derivedFrom: [],
            generatedAt,
            confidence: 'low',
        },
        {
            id: 'fallback-confirm-travel',
            icon: 'Plane',
            title: 'Confirm travel directly before you leave',
            text: 'Do not rely on screenshots or social posts. Recheck your airline and airport immediately before departure.',
            priority: 'medium',
            source: 'Fallback guidance',
            derivedFrom: [],
            generatedAt,
            confidence: 'low',
        },
        {
            id: 'fallback-contacts',
            icon: 'Phone',
            title: 'Keep phones charged and emergency contacts ready',
            text: 'Save local emergency numbers, embassy contacts, and household check-in contacts in case conditions change quickly.',
            priority: 'medium',
            source: 'Fallback guidance',
            derivedFrom: [],
            generatedAt,
            confidence: 'low',
        },
    ];
}

export function buildReadinessGuidance({
    signals = [],
    situation = null,
    generatedAt = new Date().toISOString(),
    fallbackGuidelines = [],
} = {}) {
    const items = [];
    const threatLevel = situation?.threatLevel || 'medium';
    const topSignalIds = situation?.derivedFrom || [];

    items.push({
        id: 'readiness-official-first',
        icon: 'ShieldCheck',
        title: 'Use official UAE channels as your decision source',
        text: 'Prioritise NCEMA, MoFA, airport operators, and civil defense guidance before resharing or acting on fast-moving reports.',
        priority: threatLevel === 'critical' ? 'critical' : 'high',
        source: 'Derived from official and operational signals',
        derivedFrom: topSignalIds,
        generatedAt,
        confidence: signals.some((signal) => signal.sourceKind === 'official') ? 'high' : 'medium',
    });

    if (hasSignal(signals, (signal) => signal.kind === 'transport' && signal.value !== 'normal')) {
        items.push({
            id: 'readiness-travel-verify',
            icon: 'Plane',
            title: 'Verify flights before leaving for the airport',
            text: 'Expect schedule changes, terminal shifts, or late operating decisions. Confirm directly with both the airline and airport before departure.',
            priority: 'high',
            source: 'Derived from airport and transport signals',
            derivedFrom: signals.filter((signal) => signal.kind === 'transport').map((signal) => signal.id),
            generatedAt,
            confidence: 'high',
        });
    }

    if (threatLevel === 'high' || threatLevel === 'critical') {
        items.push({
            id: 'readiness-comms-kit',
            icon: 'Phone',
            title: 'Keep devices charged and contacts ready',
            text: 'Prepare a short contact list, battery packs, medicines, and essential documents so your household can respond quickly if guidance changes.',
            priority: threatLevel === 'critical' ? 'critical' : 'high',
            source: 'Derived from current threat level',
            derivedFrom: topSignalIds,
            generatedAt,
            confidence: situation?.confidence || 'medium',
        });
    }

    if (hasSignal(signals, (signal) => signal.kind === 'maritime' || /\bfuel\b|\bshipping\b/i.test(signal.title || ''))) {
        items.push({
            id: 'readiness-supply-buffer',
            icon: 'Fuel',
            title: 'Expect fuel or delivery delays',
            text: 'Regional shipping disruption can flow through to fuel availability, courier delays, or restocking lags. Avoid waiting until essentials run low.',
            priority: 'medium',
            source: 'Derived from maritime and energy-risk signals',
            derivedFrom: signals
                .filter((signal) => signal.kind === 'maritime')
                .map((signal) => signal.id),
            generatedAt,
            confidence: 'medium',
        });
    }

    if (hasSignal(signals, (signal) => signal.kind === 'weather')) {
        items.push({
            id: 'readiness-weather',
            icon: 'Cloud',
            title: 'Watch weather and civil-defense advisories together',
            text: 'If weather hazards and regional tension overlap, follow the more restrictive guidance and avoid unnecessary travel until both are clearer.',
            priority: 'medium',
            source: 'Derived from NCEMA and weather signals',
            derivedFrom: signals
                .filter((signal) => signal.kind === 'weather')
                .map((signal) => signal.id),
            generatedAt,
            confidence: 'high',
        });
    }

    const uniqueItems = uniqueById(items);
    if (uniqueItems.length > 0) {
        return uniqueItems;
    }

    if (fallbackGuidelines.length > 0) {
        return fallbackGuidelines.map((item) => ({
            ...item,
            generatedAt,
            derivedFrom: [],
            confidence: 'low',
        }));
    }

    return fallbackGuidance(generatedAt);
}
