import React from 'react';
import { useLanguage } from '../context/LanguageContext';
import { formatRelativeTime } from '../utils/time';

export default function SectionMetaBadge({ sectionMeta }) {
    const { lang, t } = useLanguage();

    if (!sectionMeta) {
        return null;
    }

    const locale = lang === 'ar' ? 'ar-AE' : 'en-US';
    const refreshedAt = sectionMeta.live && sectionMeta.refreshedAt
        ? ` · ${formatRelativeTime(sectionMeta.refreshedAt, locale)}`
        : '';

    return (
        <span className={`section-meta-badge ${sectionMeta.live ? 'live' : 'static'}`}>
            {sectionMeta.live ? t('meta.live') : t('meta.demo')}
            {refreshedAt}
        </span>
    );
}
