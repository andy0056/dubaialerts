import React, { useMemo, useState } from 'react';
import { AnimatePresence, motion } from 'framer-motion';
import { ChevronDown, ChevronUp, ExternalLink, Newspaper } from 'lucide-react';
import { useLanguage } from '../context/LanguageContext';
import SectionMetaBadge from './SectionMetaBadge';
import { formatRelativeTime } from '../utils/time';
import './Widgets.css';

const statusClassMap = {
    ok: 'status-ok',
    degraded: 'status-degraded',
    stale: 'status-stale',
    failed: 'status-failed',
};

function ClusterCard({ cluster, locale, t }) {
    const [expanded, setExpanded] = useState(false);
    const sourceNames = [...new Set(cluster.sources.map((source) => source.source))];

    return (
        <motion.article
            className="news-cluster-card"
            initial={{ opacity: 0, y: 10 }}
            animate={{ opacity: 1, y: 0 }}
        >
            <div className="feed-meta cluster-meta">
                <span className="feed-source">{cluster.primarySource}</span>
                <span className="feed-time">{cluster.time === 'Recent' ? formatRelativeTime(cluster.timestamp, locale) : cluster.time}</span>
            </div>

            <div className="cluster-title-row">
                <h3 className="feed-title cluster-title">{cluster.title}</h3>
                <a
                    className="cluster-primary-link"
                    href={cluster.primaryUrl}
                    target="_blank"
                    rel="noopener noreferrer"
                    aria-label={cluster.title}
                >
                    <ExternalLink size={14} />
                </a>
            </div>

            <div className="cluster-chip-row">
                <span className={`feed-category cat-${cluster.category}`}>{cluster.category}</span>
                <span className="cluster-source-count">{cluster.relatedCount} {t('feed.relatedSources')}</span>
                {sourceNames.map((source) => (
                    <span key={`${cluster.id}-${source}`} className="cluster-source-chip">
                        {source}
                    </span>
                ))}
            </div>

            {cluster.whyThisMatters && (
                <div className="cluster-why">
                    <strong>{t('feed.whyThisMatters')}</strong>
                    <p>{cluster.whyThisMatters}</p>
                </div>
            )}

            <button
                className="cluster-toggle"
                type="button"
                onClick={() => setExpanded((previous) => !previous)}
            >
                <span>{expanded ? t('feed.hideSources') : t('feed.showSources')}</span>
                {expanded ? <ChevronUp size={14} /> : <ChevronDown size={14} />}
            </button>

            <AnimatePresence initial={false}>
                {expanded && (
                    <motion.div
                        className="cluster-sources"
                        initial={{ height: 0, opacity: 0 }}
                        animate={{ height: 'auto', opacity: 1 }}
                        exit={{ height: 0, opacity: 0 }}
                    >
                        <h4>{t('feed.alternateCoverage')}</h4>
                        {cluster.sources.map((source) => (
                            <a
                                key={`${cluster.id}-${source.source}-${source.url}`}
                                className="cluster-source-link"
                                href={source.url}
                                target="_blank"
                                rel="noopener noreferrer"
                            >
                                <div>
                                    <strong>{source.source}</strong>
                                    <p>{source.title}</p>
                                </div>
                                <span>{source.time === 'Recent' ? formatRelativeTime(source.timestamp, locale) : source.time}</span>
                            </a>
                        ))}
                    </motion.div>
                )}
            </AnimatePresence>
        </motion.article>
    );
}

export default function NewsFeedWidget({ news, sourceHealth, sectionMeta }) {
    const { t, lang } = useLanguage();
    const locale = lang === 'ar' ? 'ar-AE' : 'en-US';
    const hasCoverageIssues = sourceHealth.some((source) => source.status !== 'ok');
    const clusters = news?.clusters || [];

    const orderedHealth = useMemo(
        () => [...sourceHealth].sort((left, right) => left.source.localeCompare(right.source)),
        [sourceHealth],
    );

    return (
        <motion.section
            className="widget glass-panel feed-widget news-widget"
            id="news-aggregator"
            initial={{ opacity: 0, x: 20 }}
            animate={{ opacity: 1, x: 0 }}
            transition={{ duration: 0.5, delay: 0.4 }}
        >
            <div className="widget-header">
                <h2>
                    <Newspaper size={18} style={{ color: 'var(--text-secondary)' }} />
                    {t('widget.news')}
                </h2>
                <div className="widget-badges">
                    <span className="source-tag">{t('widget.sources.int')}</span>
                    <SectionMetaBadge sectionMeta={sectionMeta} />
                </div>
            </div>

            <div className="source-health-strip">
                <span className="health-strip-label">{t('feed.sourceHealth')}</span>
                <div className="source-health-list">
                    {orderedHealth.map((source) => (
                        <span key={source.source} className={`source-health-pill ${statusClassMap[source.status]}`}>
                            <strong>{source.source}</strong>
                            <span>{t(`status.${source.status}`)}</span>
                            <small>{t('feed.latestSuccess')}: {formatRelativeTime(source.lastSuccessAt, locale)}</small>
                        </span>
                    ))}
                </div>
            </div>

            {hasCoverageIssues && (
                <div className="feed-status-banner">
                    {t('feed.partialCoverage')}
                </div>
            )}

            <div className="scroll-feed list-container">
                {clusters.length === 0 && (
                    <div className="feed-empty-state">{t('feed.empty')}</div>
                )}

                {clusters.map((cluster) => (
                    <ClusterCard
                        key={cluster.id}
                        cluster={cluster}
                        locale={locale}
                        t={t}
                    />
                ))}
            </div>
        </motion.section>
    );
}
