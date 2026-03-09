import React, { Suspense, lazy, startTransition, useEffect, useMemo, useRef, useState } from 'react';
import Header from './components/Header';
import StatusBar from './components/StatusBar';
import FeedWidget from './components/FeedWidget';
import NewsFeedWidget from './components/NewsFeedWidget';
import ReadinessWidget from './components/ReadinessWidget';
import SentimentWidget from './components/SentimentWidget';
import TimelineWidget from './components/TimelineWidget';
import EmbassyWidget from './components/EmbassyWidget';
import Footer from './components/Footer';
import SectionMetaBadge from './components/SectionMetaBadge';
import TrustSummaryBar from './components/TrustSummaryBar';
import CitizenActionsWidget from './components/CitizenActionsWidget';
import { AlertTriangle, Bell, Globe2, Map as MapIcon, ShieldAlert, X } from 'lucide-react';
import { AnimatePresence, motion } from 'framer-motion';
import { useLanguage } from './context/LanguageContext';
import './App.css';

const GlobeView = lazy(() => import('./components/GlobeView'));
const ShelterMap = lazy(() => import('./components/ShelterMap'));

const MOBILE_BREAKPOINT = 768;
const TABLET_BREAKPOINT = 1200;
const API_BASE_URL = (import.meta.env.VITE_API_BASE_URL || '/api').replace(/\/$/, '');
const ENABLE_LEGACY_API_FALLBACK = (
    import.meta.env.VITE_ENABLE_LEGACY_API_FALLBACK ??
    (import.meta.env.DEV ? 'true' : 'false')
) === 'true';
const DEV_API_BASE_CANDIDATES = ENABLE_LEGACY_API_FALLBACK && import.meta.env.DEV && API_BASE_URL === '/api'
    ? ['http://localhost:3001/api', 'http://127.0.0.1:3001/api', API_BASE_URL]
    : [API_BASE_URL];
const LEGACY_ENDPOINTS = {
    status: '/status',
    situation: '/situation',
    official: '/official',
    news: '/news',
    readiness: '/readiness',
    sentiment: '/sentiment',
    globe: '/globe',
    timeline: '/timeline',
    shelters: '/shelters',
    embassies: '/embassies',
};

function formatLoadErrorMessage(error) {
    const fallbackMessage = error?.message || 'API request failed';

    if (
        import.meta.env.PROD &&
        !ENABLE_LEGACY_API_FALLBACK &&
        API_BASE_URL === '/api' &&
        (error?.status === 404 || /failed to fetch/i.test(fallbackMessage))
    ) {
        return `${fallbackMessage}. Configure VITE_API_BASE_URL to point at your deployed backend, for example https://api.example.com/api.`;
    }

    return fallbackMessage;
}

const INITIAL_DATA = {
    generatedAt: null,
    officialVersion: null,
    meta: {
        generatedAt: null,
        officialVersion: null,
        dataMode: null,
        sections: {},
    },
    situation: null,
    official: [],
    news: {
        totalArticles: 0,
        totalClusters: 0,
        clusters: [],
    },
    sourceHealth: [],
    collectorHealth: [],
    signals: [],
    readiness: [],
    sentiment: null,
    globe: { markers: [], arcs: [] },
    timeline: [],
    shelters: [],
    embassies: null,
};

function getGeneratedAtFromPayload(...payloads) {
    for (const payload of payloads) {
        if (!payload || typeof payload !== 'object') {
            continue;
        }

        const timestamp =
            payload.generatedAt ||
            payload.lastUpdated ||
            payload.updatedAt ||
            payload.timestamp ||
            payload.generated_at ||
            null;

        if (timestamp) {
            return timestamp;
        }
    }

    return new Date().toISOString();
}

function buildLegacySectionMeta(generatedAt) {
    return {
        situation: { live: false, source: 'static-fixture', refreshedAt: generatedAt, stale: false, confidence: 'low', fallbackReason: null },
        news: { live: true, source: 'scraped', refreshedAt: generatedAt, stale: false, confidence: 'high', fallbackReason: null },
        official: { live: false, source: 'static-fixture', refreshedAt: generatedAt, stale: false, confidence: 'low', fallbackReason: null },
        readiness: { live: false, source: 'static-fixture', refreshedAt: generatedAt, stale: false, confidence: 'low', fallbackReason: null },
        sentiment: { live: false, source: 'static-fixture', refreshedAt: generatedAt, stale: false, confidence: 'low', fallbackReason: null },
        globe: { live: false, source: 'static-fixture', refreshedAt: generatedAt, stale: false, confidence: 'low', fallbackReason: null },
        timeline: { live: false, source: 'static-fixture', refreshedAt: generatedAt, stale: false, confidence: 'low', fallbackReason: null },
        shelters: { live: false, source: 'static-fixture', refreshedAt: generatedAt, stale: false, confidence: 'low', fallbackReason: null },
        embassies: { live: false, source: 'static-fixture', refreshedAt: generatedAt, stale: false, confidence: 'low', fallbackReason: null },
    };
}

function normalizeLegacyNewsItems(items = [], generatedAt) {
    const newsItems = Array.isArray(items) ? items : [];

    return newsItems.map((item, index) => {
        const title = item.text || item.title || item.headline || 'Untitled update';
        const timestamp = getGeneratedAtFromPayload(item, { generatedAt });
        const source = item.source || 'Unknown source';
        const url = item.url || '#';
        const time = item.time || 'Recent';

        return {
            id: item.id || `legacy-story-${index}-${source.replace(/\s+/g, '-').toLowerCase()}`,
            title,
            category: item.category || 'general',
            primarySource: source,
            primaryUrl: url,
            time,
            timestamp,
            sources: [{
                source,
                url,
                time,
                timestamp,
                title,
                summary: item.summary || null,
            }],
            relatedCount: 1,
        };
    });
}

function buildLegacySourceHealth(items = [], generatedAt) {
    const sourceMap = new Map();

    for (const item of Array.isArray(items) ? items : []) {
        const source = item.source || 'Unknown source';
        const entry = sourceMap.get(source) || {
            source,
            status: 'ok',
            lastSuccessAt: generatedAt,
            articleCount: 0,
            errorMessage: null,
        };

        entry.articleCount += 1;
        sourceMap.set(source, entry);
    }

    return [...sourceMap.values()];
}

function normalizeLegacyStatusPayload(status, fallbackGeneratedAt, fallbackOfficialVersion) {
    return {
        generatedAt: getGeneratedAtFromPayload(status, { generatedAt: fallbackGeneratedAt }),
        officialVersion: status?.officialVersion ?? fallbackOfficialVersion ?? null,
    };
}

function buildLegacyConsolePayload(legacyPayload) {
    const {
        status,
        situation,
        official,
        news,
        readiness,
        sentiment,
        globe,
        timeline,
        shelters,
        embassies,
    } = legacyPayload;

    const generatedAt = getGeneratedAtFromPayload(status, situation, { generatedAt: null });
    const normalizedNews = normalizeLegacyNewsItems(news, generatedAt);

    return {
        generatedAt,
        officialVersion: status?.officialVersion ?? null,
        meta: {
            generatedAt,
            officialVersion: status?.officialVersion ?? null,
            dataMode: 'demo-labeled',
            sections: buildLegacySectionMeta(generatedAt),
        },
        situation: situation || INITIAL_DATA.situation,
        official: Array.isArray(official) ? official : [],
        news: {
            totalArticles: normalizedNews.length,
            totalClusters: normalizedNews.length,
            clusters: normalizedNews,
        },
        sourceHealth: buildLegacySourceHealth(news, generatedAt),
        collectorHealth: [],
        signals: [],
        readiness: Array.isArray(readiness) ? readiness : [],
        sentiment: sentiment || INITIAL_DATA.sentiment,
        globe: globe || INITIAL_DATA.globe,
        timeline: Array.isArray(timeline) ? timeline : [],
        shelters: Array.isArray(shelters) ? shelters : [],
        embassies: embassies || INITIAL_DATA.embassies,
    };
}

class SpatialErrorBoundary extends React.Component {
    constructor(props) {
        super(props);
        this.state = { hasError: false };
    }

    static getDerivedStateFromError() {
        return { hasError: true };
    }

    componentDidCatch(error) {
        this.props.onError?.(error);
    }

    componentDidUpdate(prevProps) {
        if (prevProps.resetKey !== this.props.resetKey && this.state.hasError) {
            this.setState({ hasError: false });
        }
    }

    render() {
        if (this.state.hasError) {
            return this.props.fallback;
        }

        return this.props.children;
    }
}

function SpatialFailureFallback({ shelters, loadingLabel, mobile = false }) {
    const hasShelterMap = Array.isArray(shelters) && shelters.length > 0;

    return (
        <div className={`spatial-fallback ${mobile ? 'mobile-spatial-stage' : ''}`}>
            <div className={`spatial-fallback-notice glass-panel ${mobile ? 'mobile-spatial-fallback-notice' : ''}`}>
                <AlertTriangle size={16} />
                <span>Globe unavailable. Showing shelter map instead.</span>
            </div>
            {hasShelterMap ? (
                <Suspense
                    fallback={(
                        <div className={`spatial-loading ${mobile ? 'mobile-spatial-loading' : ''}`}>
                            {loadingLabel}
                        </div>
                    )}
                >
                    <ShelterMap data={shelters} />
                </Suspense>
            ) : (
                <div className={`spatial-loading ${mobile ? 'mobile-spatial-loading' : ''}`}>
                    Spatial view temporarily unavailable.
                </div>
            )}
        </div>
    );
}

function SpatialView({ viewMode, globe, shelters, loadingLabel, mobile = false, onChangeViewMode }) {
    const handleSpatialError = () => {
        if (viewMode === 'globe' && typeof onChangeViewMode === 'function') {
            startTransition(() => onChangeViewMode('map'));
        }
    };

    return (
        <div className={`spatial-stage ${mobile ? 'mobile-spatial-stage' : ''}`}>
            <SpatialErrorBoundary
                resetKey={viewMode}
                onError={handleSpatialError}
                fallback={(
                    <SpatialFailureFallback
                        shelters={shelters}
                        loadingLabel={loadingLabel}
                        mobile={mobile}
                    />
                )}
            >
                <Suspense
                    fallback={(
                        <div className={`spatial-loading ${mobile ? 'mobile-spatial-loading' : ''}`}>
                            {loadingLabel}
                        </div>
                    )}
                >
                    {viewMode === 'globe' ? (
                        <GlobeView data={globe} />
                    ) : (
                        <ShelterMap data={shelters} />
                    )}
                </Suspense>
            </SpatialErrorBoundary>
        </div>
    );
}

function ViewToggle({ viewMode, onChange, globeLabel, shelterLabel, sectionMeta, mobile = false }) {
    return (
        <div className={`view-toggle-container glass-panel ${mobile ? 'mobile-view-toggle' : ''}`}>
            <button
                type="button"
                className={`view-btn ${viewMode === 'globe' ? 'active' : ''}`}
                onClick={() => onChange('globe')}
            >
                <Globe2 size={16} /> {globeLabel}
            </button>
            <button
                type="button"
                className={`view-btn ${viewMode === 'map' ? 'active' : ''}`}
                onClick={() => onChange('map')}
            >
                <MapIcon size={16} /> {shelterLabel}
            </button>
            <div className="view-toggle-meta">
                <SectionMetaBadge sectionMeta={sectionMeta} />
            </div>
        </div>
    );
}

function UrgentToast({ alert, onClose, title, mobile = false }) {
    if (!alert) {
        return null;
    }

    return (
        <motion.div
            className={`urgent-toast ${mobile ? 'mobile-toast' : ''}`}
            initial={{ opacity: 0, y: -20 }}
            animate={{ opacity: 1, y: 0 }}
            exit={{ opacity: 0, scale: 0.96 }}
            transition={{ type: 'spring', stiffness: 280, damping: 22 }}
        >
            <ShieldAlert className="toast-icon" size={20} />
            <div className="toast-content">
                <strong>{title} - {alert.source}</strong>
                <p>{alert.text}</p>
            </div>
            <button type="button" className="toast-close" onClick={onClose}>
                <X size={16} />
            </button>
        </motion.div>
    );
}

function DemoModeBanner({ text }) {
    return (
        <div className="demo-mode-banner glass-panel">
            {text}
        </div>
    );
}

function scrollToSection(sectionId) {
    const element = document.getElementById(sectionId);
    if (!element) {
        return;
    }

    element.scrollIntoView({ behavior: 'smooth', block: 'start' });
}

export default function App() {
    const { t } = useLanguage();
    const [data, setData] = useState(INITIAL_DATA);
    const [loading, setLoading] = useState(true);
    const [loadError, setLoadError] = useState(null);
    const [urgentAlert, setUrgentAlert] = useState(null);
    const [viewMode, setViewMode] = useState('globe');
    const [mobileTab, setMobileTab] = useState('overview');
    const [mobileFeedMode, setMobileFeedMode] = useState('news');
    const [viewportWidth, setViewportWidth] = useState(window.innerWidth);
    const latestStatusRef = useRef({
        generatedAt: null,
        officialVersion: null,
    });
    const apiBaseRef = useRef(DEV_API_BASE_CANDIDATES[0]);
    const lastUrgentIdRef = useRef(null);

    const isMobile = viewportWidth < MOBILE_BREAKPOINT;
    const isTablet = viewportWidth >= MOBILE_BREAKPOINT && viewportWidth < TABLET_BREAKPOINT;

    useEffect(() => {
        const handleResize = () => setViewportWidth(window.innerWidth);
        window.addEventListener('resize', handleResize);
        return () => window.removeEventListener('resize', handleResize);
    }, []);

    const applyConsoleData = (payload) => {
        const officialItems = Array.isArray(payload.official) ? payload.official : [];
        const newestUrgent = officialItems.find((item) => item.urgent);
        if (newestUrgent && newestUrgent.id !== lastUrgentIdRef.current) {
            setUrgentAlert(newestUrgent);
            lastUrgentIdRef.current = newestUrgent.id;
        }

        latestStatusRef.current = {
            generatedAt: payload.generatedAt,
            officialVersion: payload.officialVersion,
        };

        setLoadError(null);
        setLoading(false);
        startTransition(() => {
            setData({
                ...INITIAL_DATA,
                ...payload,
                official: officialItems,
            });
        });
    };

    const getCandidateApiBases = () => ([
        apiBaseRef.current,
        ...DEV_API_BASE_CANDIDATES.filter((baseUrl) => baseUrl !== apiBaseRef.current),
    ]);

    const fetchJsonFromBase = async (baseUrl, path) => {
        const response = await fetch(`${baseUrl}${path}`);

        if (!response.ok) {
            let errorMessage = `API request failed with ${response.status}`;
            try {
                const payload = await response.json();
                errorMessage = payload.error || errorMessage;
            } catch {
                // Fall back to the status-based message when the response is not JSON.
            }

            const error = new Error(errorMessage);
            error.status = response.status;
            throw error;
        }

        return await response.json();
    };

    const fetchLegacyConsoleFromBase = async (baseUrl) => {
        const [
            status,
            situation,
            official,
            news,
            readiness,
            sentiment,
            globe,
            timeline,
            shelters,
            embassies,
        ] = await Promise.all([
            fetchJsonFromBase(baseUrl, LEGACY_ENDPOINTS.status).catch(() => null),
            fetchJsonFromBase(baseUrl, LEGACY_ENDPOINTS.situation),
            fetchJsonFromBase(baseUrl, LEGACY_ENDPOINTS.official),
            fetchJsonFromBase(baseUrl, LEGACY_ENDPOINTS.news),
            fetchJsonFromBase(baseUrl, LEGACY_ENDPOINTS.readiness),
            fetchJsonFromBase(baseUrl, LEGACY_ENDPOINTS.sentiment),
            fetchJsonFromBase(baseUrl, LEGACY_ENDPOINTS.globe),
            fetchJsonFromBase(baseUrl, LEGACY_ENDPOINTS.timeline),
            fetchJsonFromBase(baseUrl, LEGACY_ENDPOINTS.shelters),
            fetchJsonFromBase(baseUrl, LEGACY_ENDPOINTS.embassies),
        ]);

        return buildLegacyConsolePayload({
            status,
            situation,
            official,
            news,
            readiness,
            sentiment,
            globe,
            timeline,
            shelters,
            embassies,
        });
    };

    const fetchConsolePayload = async () => {
        const candidateBases = getCandidateApiBases();
        let lastError = null;

        for (const baseUrl of candidateBases) {
            try {
                const payload = await fetchJsonFromBase(baseUrl, '/console');
                apiBaseRef.current = baseUrl;
                return payload;
            } catch (error) {
                lastError = error;

                if (ENABLE_LEGACY_API_FALLBACK && error.status === 404) {
                    try {
                        const legacyPayload = await fetchLegacyConsoleFromBase(baseUrl);
                        apiBaseRef.current = baseUrl;
                        return legacyPayload;
                    } catch (legacyError) {
                        lastError = legacyError;
                    }
                }

                const canRetryNextBase =
                    candidateBases.length > 1 &&
                    (lastError.status === undefined || lastError.status === 404 || lastError.status >= 500);

                if (!canRetryNextBase) {
                    break;
                }
            }
        }

        throw lastError || new Error('API request failed');
    };

    const fetchStatusPayload = async () => {
        const candidateBases = getCandidateApiBases();
        let lastError = null;

        for (const baseUrl of candidateBases) {
            try {
                const status = await fetchJsonFromBase(baseUrl, '/status');
                apiBaseRef.current = baseUrl;
                return normalizeLegacyStatusPayload(
                    status,
                    latestStatusRef.current.generatedAt,
                    latestStatusRef.current.officialVersion,
                );
            } catch (error) {
                lastError = error;

                if (ENABLE_LEGACY_API_FALLBACK && error.status === 404) {
                    try {
                        const situation = await fetchJsonFromBase(baseUrl, LEGACY_ENDPOINTS.situation);
                        apiBaseRef.current = baseUrl;
                        return normalizeLegacyStatusPayload(
                            situation,
                            latestStatusRef.current.generatedAt,
                            latestStatusRef.current.officialVersion,
                        );
                    } catch (legacyError) {
                        lastError = legacyError;
                    }
                }

                const canRetryNextBase =
                    candidateBases.length > 1 &&
                    (lastError.status === undefined || lastError.status === 404 || lastError.status >= 500);

                if (!canRetryNextBase) {
                    break;
                }
            }
        }

        throw lastError || new Error('API request failed');
    };

    useEffect(() => {
        let isDisposed = false;

        const fetchConsole = async () => {
            try {
                const payload = await fetchConsolePayload();

                if (!isDisposed) {
                    applyConsoleData(payload);
                }
            } catch (error) {
                if (!isDisposed) {
                    setLoadError(formatLoadErrorMessage(error));
                    setLoading(false);
                }
            }
        };

        const checkHeartbeat = async () => {
            try {
                const status = await fetchStatusPayload();
                const hasChanged =
                    status.generatedAt !== latestStatusRef.current.generatedAt ||
                    status.officialVersion !== latestStatusRef.current.officialVersion;

                if (hasChanged) {
                    await fetchConsole();
                }
            } catch (error) {
                if (!isDisposed) {
                    setLoadError(formatLoadErrorMessage(error));
                }
            }
        };

        fetchConsole();
        const intervalId = window.setInterval(checkHeartbeat, 60 * 1000);

        return () => {
            isDisposed = true;
            window.clearInterval(intervalId);
        };
    }, []);

    const mobileTabs = useMemo(() => ([
        { id: 'overview', label: t('nav.overview') },
        { id: 'feed', label: t('nav.feed') },
        { id: 'map', label: t('nav.map') },
        { id: 'readiness', label: t('widget.readiness') },
    ]), [t]);

    if (loading) {
        return (
            <div className="loading-screen">
                <div className="pulse loading-pulse"></div>
                {loadError || t('loading')}
            </div>
        );
    }

    if (loadError && !data.situation) {
        return (
            <div className="loading-screen">
                {loadError}
            </div>
        );
    }

    const officialFeed = (
        <FeedWidget
            id="official-updates"
            titleKey="widget.official"
            icon="ShieldCheck"
            sourceTagKey="widget.sources.gov"
            items={data.official}
            accentColor="var(--accent)"
            sectionMeta={data.meta?.sections?.official}
        />
    );

    const newsFeed = (
        <NewsFeedWidget
            news={data.news}
            sourceHealth={data.sourceHealth}
            sectionMeta={data.meta?.sections?.news}
        />
    );

    const demoModeBanner = data.meta?.dataMode === 'demo-labeled'
        ? <DemoModeBanner text={t('meta.banner')} />
        : null;
    const trustSummary = (
        <TrustSummaryBar
            sections={data.meta?.sections}
            sourceHealth={data.sourceHealth}
            collectorHealth={data.collectorHealth}
        />
    );

    const openOfficialUpdates = () => {
        if (isMobile) {
            setMobileTab('feed');
            setMobileFeedMode('official');
            return;
        }

        scrollToSection('official-updates');
    };

    const openShelterMap = () => {
        setViewMode('map');

        if (isMobile) {
            setMobileTab('map');
            return;
        }

        scrollToSection('spatial-container');
    };

    const openEmbassyDetails = () => {
        if (isMobile) {
            setMobileTab('readiness');
            return;
        }

        scrollToSection('embassy');
    };

    const openReadiness = () => {
        if (isMobile) {
            setMobileTab('readiness');
            return;
        }

        scrollToSection('readiness');
    };

    const citizenActionCenter = (
        <CitizenActionsWidget
            situation={data.situation}
            readiness={data.readiness}
            official={data.official}
            onOpenOfficial={openOfficialUpdates}
            onOpenMap={openShelterMap}
            onOpenEmbassies={openEmbassyDetails}
            onOpenReadiness={openReadiness}
        />
    );

    if (isMobile) {
        return (
            <div className="mobile-shell">
                <main className={`mobile-content ${mobileTab === 'map' ? 'map-tab-active' : ''}`}>
                    {demoModeBanner}
                    {trustSummary}
                    {mobileTab === 'overview' && (
                        <div className="mobile-panel-stack">
                            <Header situation={data.situation} />
                            <AnimatePresence>
                                {urgentAlert && (
                                    <UrgentToast
                                        alert={urgentAlert}
                                        onClose={() => setUrgentAlert(null)}
                                        title={t('toast.urgent')}
                                        mobile
                                    />
                                )}
                            </AnimatePresence>
                            <StatusBar situation={data.situation} />
                            {citizenActionCenter}
                            <EmbassyWidget
                                data={data.embassies}
                                maxEmbassies={2}
                                compact
                                sectionMeta={data.meta?.sections?.embassies}
                            />
                            <TimelineWidget
                                events={data.timeline}
                                dayOfConflict={data.situation?.dayOfConflict}
                                maxItems={4}
                                sectionMeta={data.meta?.sections?.timeline}
                            />
                            <SentimentWidget
                                sentiment={data.sentiment}
                                compact
                                sectionMeta={data.meta?.sections?.sentiment}
                            />
                        </div>
                    )}

                    {mobileTab === 'feed' && (
                        <div className="mobile-panel-stack">
                            <AnimatePresence>
                                {urgentAlert && (
                                    <UrgentToast
                                        alert={urgentAlert}
                                        onClose={() => setUrgentAlert(null)}
                                        title={t('toast.urgent')}
                                        mobile
                                    />
                                )}
                            </AnimatePresence>
                            <div className="mobile-feed-switch glass-panel">
                                <button
                                    type="button"
                                    className={`mobile-feed-switch-btn ${mobileFeedMode === 'news' ? 'active' : ''}`}
                                    onClick={() => setMobileFeedMode('news')}
                                >
                                    {t('widget.news')}
                                </button>
                                <button
                                    type="button"
                                    className={`mobile-feed-switch-btn ${mobileFeedMode === 'official' ? 'active' : ''}`}
                                    onClick={() => setMobileFeedMode('official')}
                                >
                                    {t('widget.official')}
                                </button>
                            </div>
                            {mobileFeedMode === 'news' ? newsFeed : officialFeed}
                        </div>
                    )}

                    {mobileTab === 'map' && (
                        <div className="mobile-map-layout">
                            <div className="mobile-map-header">
                                <div className="mobile-map-title glass-panel">
                                    <Bell size={16} />
                                    <span>{viewMode === 'globe' ? t('widget.globe') : t('widget.shelters')}</span>
                                    <SectionMetaBadge
                                        sectionMeta={viewMode === 'globe' ? data.meta?.sections?.globe : data.meta?.sections?.shelters}
                                    />
                                </div>
                                <ViewToggle
                                    viewMode={viewMode}
                                    onChange={setViewMode}
                                    globeLabel={t('widget.globe')}
                                    shelterLabel={t('widget.shelters')}
                                    sectionMeta={viewMode === 'globe' ? data.meta?.sections?.globe : data.meta?.sections?.shelters}
                                    mobile
                                />
                            </div>
                            <AnimatePresence>
                                {urgentAlert && (
                                    <UrgentToast
                                        alert={urgentAlert}
                                        onClose={() => setUrgentAlert(null)}
                                        title={t('toast.urgent')}
                                        mobile
                                    />
                                )}
                            </AnimatePresence>
                            <div className="mobile-map-frame">
                                <SpatialView
                                    viewMode={viewMode}
                                    globe={data.globe}
                                    shelters={data.shelters}
                                    loadingLabel={t('spatial.loading')}
                                    mobile
                                    onChangeViewMode={setViewMode}
                                />
                            </div>
                        </div>
                    )}

                    {mobileTab === 'readiness' && (
                        <div className="mobile-panel-stack">
                            <AnimatePresence>
                                {urgentAlert && (
                                    <UrgentToast
                                        alert={urgentAlert}
                                        onClose={() => setUrgentAlert(null)}
                                        title={t('toast.urgent')}
                                        mobile
                                    />
                                )}
                            </AnimatePresence>
                            <ReadinessWidget guidelines={data.readiness} sectionMeta={data.meta?.sections?.readiness} />
                            <EmbassyWidget data={data.embassies} sectionMeta={data.meta?.sections?.embassies} />
                            <Footer staticLayout />
                        </div>
                    )}
                </main>

                <nav className="mobile-tabbar glass-panel">
                    {mobileTabs.map((tab) => (
                        <button
                            type="button"
                            key={tab.id}
                            className={`mobile-tab-btn ${mobileTab === tab.id ? 'active' : ''}`}
                            onClick={() => setMobileTab(tab.id)}
                        >
                            {tab.label}
                        </button>
                    ))}
                </nav>
            </div>
        );
    }

    return (
        <>
            <div id="spatial-container">
                <SpatialView
                    viewMode={viewMode}
                    globe={data.globe}
                    shelters={data.shelters}
                    loadingLabel={t('spatial.loading')}
                    onChangeViewMode={setViewMode}
                />
            </div>

            <div className={`overlay ${isTablet ? 'tablet-overlay' : ''}`}>
                <AnimatePresence>
                    {urgentAlert && (
                        <UrgentToast
                            alert={urgentAlert}
                            onClose={() => setUrgentAlert(null)}
                            title={t('toast.urgent')}
                        />
                    )}
                </AnimatePresence>

                {demoModeBanner}
                {trustSummary}
                <Header situation={data.situation} />
                <StatusBar situation={data.situation} />
                <ViewToggle
                    viewMode={viewMode}
                    onChange={setViewMode}
                    globeLabel={t('widget.globe')}
                    shelterLabel={t('widget.shelters')}
                    sectionMeta={viewMode === 'globe' ? data.meta?.sections?.globe : data.meta?.sections?.shelters}
                />

                <main className={`dashboard-grid ${isTablet ? 'tablet-grid' : 'desktop-grid'}`}>
                    <div className="grid-left">
                        <EmbassyWidget data={data.embassies} sectionMeta={data.meta?.sections?.embassies} />
                        {officialFeed}
                    </div>

                    <div className="grid-center">
                        {citizenActionCenter}
                        {viewMode === 'globe' && (
                            <TimelineWidget
                                events={data.timeline}
                                dayOfConflict={data.situation?.dayOfConflict}
                                sectionMeta={data.meta?.sections?.timeline}
                            />
                        )}
                    </div>

                    <div className="grid-right">
                        <ReadinessWidget guidelines={data.readiness} sectionMeta={data.meta?.sections?.readiness} />
                        {newsFeed}
                        {viewMode === 'globe' && (
                            <SentimentWidget sentiment={data.sentiment} sectionMeta={data.meta?.sections?.sentiment} />
                        )}
                    </div>
                </main>

                <Footer staticLayout={isTablet} />
            </div>
        </>
    );
}
