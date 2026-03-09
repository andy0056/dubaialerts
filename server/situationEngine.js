const THREAT_LEVELS = {
    low: 0,
    medium: 1,
    high: 2,
    critical: 3,
};

const THREAT_TO_VALUE_KEY = {
    low: 'val.low',
    medium: 'val.medium',
    high: 'val.high',
    critical: 'val.critical',
};

function parseTimestamp(value) {
    const parsed = Date.parse(value || '');
    return Number.isNaN(parsed) ? null : parsed;
}

function pickMostSevere(signals = []) {
    return [...signals].sort((left, right) => {
        const severityDelta = THREAT_LEVELS[right.severity] - THREAT_LEVELS[left.severity];
        if (severityDelta !== 0) {
            return severityDelta;
        }

        return (parseTimestamp(right.publishedAt) ?? 0) - (parseTimestamp(left.publishedAt) ?? 0);
    })[0] || null;
}

function resolveThreatLevel(signals = []) {
    const topSignal = pickMostSevere(signals);
    if (!topSignal) {
        return 'medium';
    }

    if (topSignal.severity === 'critical') {
        return 'critical';
    }

    if (topSignal.severity === 'high') {
        return 'high';
    }

    return signals.some((signal) => signal.sourceKind === 'official') ? 'medium' : 'low';
}

function resolveConfidence(signals = []) {
    if (signals.some((signal) => signal.sourceKind === 'official' && signal.severity !== 'low')) {
        return 'high';
    }

    if (signals.filter((signal) => signal.sourceKind !== 'news-derived').length >= 2) {
        return 'medium';
    }

    return 'low';
}

function findLatestSignal(signals = [], predicate) {
    return [...signals]
        .filter(predicate)
        .sort((left, right) => (parseTimestamp(right.publishedAt) ?? 0) - (parseTimestamp(left.publishedAt) ?? 0))[0] || null;
}

function mapAirportValueToLabelKey(value = 'watch') {
    const key = String(value).toLowerCase();

    if (key === 'suspended') return 'val.airports.suspended';
    if (key === 'restricted') return 'val.airports.restricted';
    if (key === 'delayed') return 'val.airports.delayed';
    if (key === 'normal') return 'val.airports.normal';
    return 'val.airports.watch';
}

function mapFlightValueToLabelKey(value = 'watch') {
    const key = String(value).toLowerCase();

    if (key === 'suspended') return 'val.flights.suspended';
    if (key === 'restricted') return 'val.flights.verify';
    if (key === 'delayed') return 'val.flights.delayed';
    if (key === 'normal') return 'val.flights.normal';
    return 'val.flights.verify';
}

function mapMaritimeValueToLabelKey(value = 'elevated-risk') {
    const key = String(value).toLowerCase();

    if (key === 'elevated-risk') return 'val.maritime.elevated';
    if (key === 'closed') return 'val.maritime.closed';
    if (key === 'stable') return 'val.maritime.stable';
    return 'val.maritime.watch';
}

function buildHeadline({ topOfficialSignal, topTransportSignal, topMaritimeSignal }) {
    if (topOfficialSignal?.severity === 'critical' || topOfficialSignal?.severity === 'high') {
        return topOfficialSignal.title;
    }

    if (topTransportSignal?.severity === 'critical' || topTransportSignal?.severity === 'high') {
        return 'Airport and travel conditions require direct confirmation before departure.';
    }

    if (topMaritimeSignal) {
        return 'Regional shipping and energy risk remains elevated across the Gulf.';
    }

    return 'Official sources and regional coverage indicate continued elevated awareness conditions for UAE residents.';
}

function buildSummary({ topOfficialSignal, topTransportSignal, topMaritimeSignal, signalCount }) {
    if (topOfficialSignal) {
        return topOfficialSignal.summary || topOfficialSignal.title;
    }

    if (topTransportSignal) {
        return topTransportSignal.summary || 'Flight and airport conditions should be checked directly with operators before travel.';
    }

    if (topMaritimeSignal) {
        return topMaritimeSignal.summary || 'Maritime and energy routes remain sensitive to disruption, which may affect fuel and delivery conditions.';
    }

    return signalCount > 0
        ? 'The dashboard is deriving a citizen-focused picture from live public signals and verified regional coverage.'
        : 'Live derived signals are not available yet. Rely on official UAE channels while the dashboard refreshes.';
}

export function buildSituationSummary({
    signals = [],
    generatedAt = new Date().toISOString(),
    fallbackSituation = null,
} = {}) {
    if (signals.length === 0 && fallbackSituation) {
        return {
            ...fallbackSituation,
            headline: fallbackSituation.headline || 'Live derived situation summary unavailable',
            summary: fallbackSituation.summary || 'Fallback scenario summary is being shown until live signals are available.',
            confidence: 'low',
            derivedFrom: [],
            supportingSignalCount: 0,
            threatLevel: 'high',
            threatLevelUAE: fallbackSituation.threatLevelUAE || 'HIGH',
            lastUpdated: generatedAt,
            keyStats: fallbackSituation.keyStats || [],
        };
    }

    const officialSignals = signals.filter((signal) => signal.sourceKind === 'official');
    const transportSignals = signals.filter((signal) => signal.kind === 'transport');
    const maritimeSignals = signals.filter((signal) => signal.kind === 'maritime');
    const weatherSignals = signals.filter((signal) => signal.kind === 'weather');

    const topOfficialSignal = pickMostSevere(officialSignals);
    const topTransportSignal = pickMostSevere(transportSignals);
    const topMaritimeSignal = pickMostSevere(maritimeSignals);
    const topWeatherSignal = pickMostSevere(weatherSignals);
    const threatLevel = resolveThreatLevel(signals);
    const confidence = resolveConfidence(signals);

    const airportSignal = findLatestSignal(transportSignals, (signal) =>
        signal.id === 'airport_ops_dxb' || signal.id === 'airport_ops_auh',
    );

    const maritimeValue = topMaritimeSignal?.value || 'watch';
    const flightValue = topTransportSignal?.value || 'watch';
    const airportValue = airportSignal?.value || flightValue;

    const topSignals = [topOfficialSignal, topTransportSignal, topMaritimeSignal, topWeatherSignal]
        .filter(Boolean)
        .map((signal) => signal.id);

    return {
        headline: buildHeadline({ topOfficialSignal, topTransportSignal, topMaritimeSignal }),
        summary: buildSummary({
            topOfficialSignal,
            topTransportSignal,
            topMaritimeSignal,
            signalCount: signals.length,
        }),
        overallStatus: 'Citizen awareness mode',
        threatLevel,
        threatLevelUAE: threatLevel.toUpperCase(),
        confidence,
        derivedFrom: [...new Set(topSignals)],
        supportingSignalCount: signals.length,
        lastUpdated: generatedAt,
        airportState: airportValue,
        flightState: flightValue,
        maritimeState: maritimeValue,
        keyStats: [
            {
                id: 'threat',
                labelKey: 'stat.threatLevel',
                valueKey: THREAT_TO_VALUE_KEY[threatLevel],
                tone: threatLevel === 'critical' || threatLevel === 'high' ? 'danger' : 'warning',
                icon: 'AlertTriangle',
            },
            {
                id: 'airports',
                labelKey: 'stat.airports',
                valueKey: mapAirportValueToLabelKey(airportValue),
                tone: airportValue === 'suspended' ? 'danger' : 'warning',
                icon: 'Plane',
            },
            {
                id: 'flights',
                labelKey: 'stat.flights',
                valueKey: mapFlightValueToLabelKey(flightValue),
                tone: flightValue === 'normal' ? 'accent' : 'warning',
                icon: 'Plane',
            },
            {
                id: 'maritime',
                labelKey: 'stat.maritime',
                valueKey: mapMaritimeValueToLabelKey(maritimeValue),
                tone: maritimeValue === 'closed' ? 'danger' : 'warning',
                icon: 'Ship',
            },
        ],
    };
}
