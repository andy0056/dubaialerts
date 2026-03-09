import React from 'react';
import { Building2, PlaneTakeoff, Phone, Plane } from 'lucide-react';
import { motion } from 'framer-motion';
import { useLanguage } from '../context/LanguageContext';
import SectionMetaBadge from './SectionMetaBadge';
import './Widgets.css';

export default function EmbassyWidget({ data, maxEmbassies, compact = false, sectionMeta }) {
    const { t } = useLanguage();
    if (!data || !data.embassies) return null;
    const visibleEmbassies = typeof maxEmbassies === 'number' ? data.embassies.slice(0, maxEmbassies) : data.embassies;

    return (
        <motion.section
            className={`widget glass-panel embassy-widget highlight-widget ${compact ? 'compact-widget' : ''}`}
            id="embassy"
            initial={{ opacity: 0, x: 20 }}
            animate={{ opacity: 1, x: 0 }}
            transition={{ duration: 0.5, delay: 0.4 }}
        >
            <div className="widget-header primary-header" style={{ borderColor: 'var(--accent)' }}>
                <h2><Building2 size={18} className="widget-icon" /> {t('widget.embassy')}</h2>
                <div className="widget-badges">
                    <span className="source-tag">{t('widget.sources.consulates')}</span>
                    <SectionMetaBadge sectionMeta={sectionMeta} />
                </div>
            </div>

            <div className="embassy-content list-container">
                {/* Airports Section */}
                <div className="airport-status-banner">
                    <h4 className="section-subtitle"><Plane size={14} /> {t('embassy.airportStatus')}</h4>
                    <div className="airport-grid">
                        {data.airports.map(apt => (
                            <div key={apt.code} className={`airport-card status-${apt.priority}`}>
                                <strong>{apt.code}</strong>
                                <span>{apt.status}</span>
                                <small>{apt.note}</small>
                            </div>
                        ))}
                    </div>
                </div>

                {/* Embassies List */}
                <div className="embassy-list">
                    {visibleEmbassies.map((emb, idx) => {
                        let statusClass = 'neutral';
                        let statusKey = 'embassy.advisory';
                        if (emb.status === 'Active Evac') { statusClass = 'active'; statusKey = 'embassy.active'; }
                        if (emb.status === 'Standby Evac') { statusClass = 'standby'; statusKey = 'embassy.standby'; }

                        return (
                            <motion.div
                                key={emb.country}
                                className={`embassy-item ${statusClass}-status`}
                                initial={{ opacity: 0, y: 10 }}
                                animate={{ opacity: 1, y: 0 }}
                                transition={{ delay: 0.5 + (idx * 0.1) }}
                            >
                                <div className="emb-header">
                                    <span className="emb-flag">{emb.flag}</span>
                                    <div className="emb-name">
                                        <h4>{emb.country} <span className="emb-loc">({emb.location})</span></h4>
                                        <span className={`emb-badge badge-${statusClass}`}>{t(statusKey)}</span>
                                    </div>
                                </div>

                                <div className="emb-details">
                                    <div className="detail-row">
                                        <PlaneTakeoff size={14} className="detail-icon" />
                                        <span>{t('embassy.nextFlight')}: <strong style={{ color: statusClass === 'active' ? 'var(--accent)' : 'var(--text)' }}>{emb.nextFlight}</strong></span>
                                    </div>
                                    {!compact && (
                                        <div className="detail-row">
                                            <Phone size={14} className="detail-icon" />
                                            <span>{t('embassy.hotline')}: <strong>{emb.hotline}</strong></span>
                                        </div>
                                    )}
                                </div>
                            </motion.div>
                        );
                    })}
                </div>
            </div>
        </motion.section>
    );
}
