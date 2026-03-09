import React, { useMemo } from 'react';
import { ShieldCheck } from 'lucide-react';
import { useLanguage } from '../context/LanguageContext';
import './TrustSummaryBar.css';

export default function TrustSummaryBar({ sections = {}, sourceHealth = [], collectorHealth = [] }) {
    const { t } = useLanguage();

    const summary = useMemo(() => {
        const values = Object.values(sections || {});
        const degradedInputs = [...sourceHealth, ...collectorHealth];

        return {
            freshLive: values.filter((section) =>
                !section.stale && !section.fallbackReason && (section.source === 'scraped' || section.source === 'official'),
            ).length,
            inferred: values.filter((section) => section.source === 'derived').length,
            stale: values.filter((section) => section.stale).length,
            fallback: values.filter((section) => section.fallbackReason).length,
            degradedSources: degradedInputs.filter((source) => source.status !== 'ok').length,
        };
    }, [sections, sourceHealth, collectorHealth]);

    return (
        <div className="trust-summary-bar glass-panel">
            <div className="trust-summary-title">
                <ShieldCheck size={16} />
                <strong>{t('trust.title')}</strong>
            </div>
            <div className="trust-summary-pills">
                <span className="trust-pill trust-live">{summary.freshLive} {t('trust.fresh')}</span>
                <span className="trust-pill trust-derived">{summary.inferred} {t('trust.inferred')}</span>
                <span className="trust-pill trust-stale">{summary.stale} {t('trust.stale')}</span>
                <span className="trust-pill trust-fallback">{summary.fallback} {t('trust.fallback')}</span>
                <span className="trust-pill trust-source">{summary.degradedSources} {t('trust.degradedSources')}</span>
            </div>
        </div>
    );
}
