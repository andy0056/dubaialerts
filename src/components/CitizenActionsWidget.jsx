import React from 'react';
import {
    BellRing,
    Building2,
    ExternalLink,
    MapPinned,
    ShieldAlert,
    ShieldCheck,
} from 'lucide-react';
import { motion } from 'framer-motion';
import { useLanguage } from '../context/LanguageContext';
import './Widgets.css';

const priorityClassMap = {
    critical: 'priority-critical',
    high: 'priority-high',
    medium: 'priority-medium',
};

export default function CitizenActionsWidget({
    situation,
    readiness = [],
    official = [],
    onOpenOfficial,
    onOpenMap,
    onOpenEmbassies,
    onOpenReadiness,
}) {
    const { t } = useLanguage();

    if (!situation) {
        return null;
    }

    const topActions = readiness.slice(0, 3);
    const topOfficial = official.find((item) => item.urgent) || official[0] || null;

    return (
        <motion.section
            className="widget glass-panel citizen-actions-widget highlight-widget"
            id="action-center"
            initial={{ opacity: 0, y: 12 }}
            animate={{ opacity: 1, y: 0 }}
            transition={{ duration: 0.45, delay: 0.2 }}
        >
            <div className="widget-header primary-header">
                <h2><ShieldAlert size={18} className="widget-icon" /> {t('widget.actions')}</h2>
                <div className="widget-badges">
                    <span className="source-tag" style={{ borderColor: 'var(--warning)' }}>
                        {t('actions.supportingSignals')}: {situation.supportingSignalCount || 0}
                    </span>
                </div>
            </div>

            <div className="citizen-actions-body">
                <div className="citizen-summary-card">
                    <div className="citizen-summary-heading">
                        <strong>{t('actions.summary')}</strong>
                        <span className={`summary-threat threat-${situation.threatLevel || 'medium'}`}>
                            {t(`val.${situation.threatLevel || 'medium'}`)}
                        </span>
                    </div>
                    <h3>{situation.headline}</h3>
                    <p>{situation.summary}</p>
                    <div className="citizen-summary-meta">
                        <span>{t('app.confidence')}: {t(`val.${situation.confidence || 'low'}`)}</span>
                        <span>{t('actions.supportingSignals')}: {situation.supportingSignalCount || 0}</span>
                    </div>

                    {topOfficial ? (
                        <div className="citizen-official-callout">
                            <div className="citizen-official-label">
                                <BellRing size={14} />
                                <span>{t('actions.topOfficial')}</span>
                            </div>
                            <strong>{topOfficial.title || topOfficial.text}</strong>
                            {(topOfficial.summary || topOfficial.text) && (
                                <p>{topOfficial.summary || topOfficial.text}</p>
                            )}
                        </div>
                    ) : (
                        <div className="citizen-official-callout muted">
                            <div className="citizen-official-label">
                                <BellRing size={14} />
                                <span>{t('actions.topOfficial')}</span>
                            </div>
                            <p>{t('actions.noOfficial')}</p>
                        </div>
                    )}
                </div>

                <div className="citizen-action-list">
                    {topActions.map((item) => (
                        <div key={item.id} className="citizen-action-card">
                            <div className="citizen-action-topline">
                                <strong>{item.title}</strong>
                                <span className={`priority-badge ${priorityClassMap[item.priority] || 'priority-medium'}`}>
                                    {t(`ready.${item.priority}`)}
                                </span>
                            </div>
                            <p>{item.text}</p>
                            <div className="citizen-action-meta">
                                <span>{item.source}</span>
                                {Array.isArray(item.derivedFrom) && item.derivedFrom.length > 0 && (
                                    <span>{item.derivedFrom.length} {t('app.signals')}</span>
                                )}
                            </div>
                        </div>
                    ))}
                </div>

                <div className="citizen-quick-actions">
                    <strong>{t('actions.quick')}</strong>
                    <div className="citizen-quick-grid">
                        <button type="button" className="logic-btn citizen-quick-btn" onClick={onOpenOfficial}>
                            <ShieldCheck size={14} />
                            <span>{t('actions.openOfficial')}</span>
                            <ExternalLink size={13} />
                        </button>
                        <button type="button" className="logic-btn citizen-quick-btn" onClick={onOpenMap}>
                            <MapPinned size={14} />
                            <span>{t('actions.openMap')}</span>
                            <ExternalLink size={13} />
                        </button>
                        <button type="button" className="logic-btn citizen-quick-btn" onClick={onOpenEmbassies}>
                            <Building2 size={14} />
                            <span>{t('actions.openEmbassy')}</span>
                            <ExternalLink size={13} />
                        </button>
                        <button type="button" className="logic-btn citizen-quick-btn" onClick={onOpenReadiness}>
                            <ShieldAlert size={14} />
                            <span>{t('actions.openReadiness')}</span>
                            <ExternalLink size={13} />
                        </button>
                    </div>
                </div>
            </div>
        </motion.section>
    );
}
