import React from 'react';
import { useLanguage } from '../context/LanguageContext';
import { formatRelativeTime } from '../utils/time';

function getSourceLabel(sectionMeta, t) {
    switch (sectionMeta.source) {
        case 'scraped':
            return t('meta.source.scraped');
        case 'official':
            return t('meta.source.official');
        case 'derived':
            return t('meta.source.derived');
        case 'manual':
            return t('meta.source.manual');
        case 'static-fixture':
            return t('meta.source.static');
        default:
            return sectionMeta.source;
    }
}

export default function SectionMetaBadge({ sectionMeta }) {
    const { lang, t } = useLanguage();

    if (!sectionMeta) {
        return null;
    }

    const locale = lang === 'ar' ? 'ar-AE' : 'en-US';
    const toneClass = sectionMeta.stale
        ? 'stale'
        : sectionMeta.fallbackReason
            ? 'fallback'
            : sectionMeta.source === 'derived'
                ? 'derived'
                : sectionMeta.source === 'official'
                    ? 'official'
                    : sectionMeta.live
                        ? 'live'
                        : 'static';
    const refreshedAt = sectionMeta.refreshedAt
        ? formatRelativeTime(sectionMeta.refreshedAt, locale)
        : null;
    const confidenceLabel = sectionMeta.confidence ? t(`val.${sectionMeta.confidence}`) : t('val.low');
    const label = sectionMeta.stale
        ? t('meta.stale')
        : sectionMeta.fallbackReason
            ? t('meta.fallback')
            : sectionMeta.source === 'derived'
                ? t('meta.derived')
                : sectionMeta.source === 'official'
                    ? t('meta.official')
                    : sectionMeta.source === 'manual'
                        ? t('meta.manual')
                        : sectionMeta.live
                            ? t('meta.live')
                            : t('meta.demo');

    return (
        <details className={`section-meta-details ${toneClass}`}>
            <summary className={`section-meta-badge ${toneClass}`}>
                {label}
                {refreshedAt ? ` · ${refreshedAt}` : ''}
            </summary>
            <div className="section-meta-popover glass-panel">
                <strong>{t('meta.why')}</strong>
                <span>{t('meta.source')}: {getSourceLabel(sectionMeta, t)}</span>
                {sectionMeta.refreshedAt && (
                    <span>{t('meta.refreshed')}: {refreshedAt}</span>
                )}
                <span>{t('meta.confidence')}: {confidenceLabel}</span>
                {sectionMeta.fallbackReason && (
                    <span>{t('meta.fallbackReason')}: {sectionMeta.fallbackReason}</span>
                )}
            </div>
        </details>
    );
}
