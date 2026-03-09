import React from 'react';
import { ShieldAlert, ShieldCheck, Plane, Phone, Droplets, Siren, Cloud, Fuel } from 'lucide-react';
import { motion } from 'framer-motion';
import { useLanguage } from '../context/LanguageContext';
import SectionMetaBadge from './SectionMetaBadge';
import './Widgets.css';

const IconMap = { ShieldCheck, Plane, Phone, Droplets, Siren, Cloud, Fuel };

const priorityColors = {
    critical: 'var(--danger)',
    high: 'var(--warning)',
    medium: 'var(--accent)',
};

export default function ReadinessWidget({ guidelines, sectionMeta }) {
    const { t } = useLanguage();
    if (!guidelines) return null;

    return (
        <motion.section
            className="widget glass-panel readiness-widget highlight-widget"
            id="readiness"
            initial={{ opacity: 0, x: 20 }}
            animate={{ opacity: 1, x: 0 }}
            transition={{ duration: 0.5, delay: 0.3 }}
        >
            <div className="widget-header primary-header">
                <h2><ShieldAlert size={18} className="widget-icon" /> {t('widget.readiness')}</h2>
                <div className="widget-badges">
                    <span className="source-tag" style={{ borderColor: 'var(--warning)' }}>{t('widget.sources.ncema')}</span>
                    <SectionMetaBadge sectionMeta={sectionMeta} />
                </div>
            </div>
            <div className="readiness-content list-container">
                {guidelines.map((item, idx) => {
                    const IconComponent = IconMap[item.icon] || ShieldCheck;
                    const color = priorityColors[item.priority] || 'var(--accent)';
                    // Translate dynamic priority key
                    const prioKey = `ready.${item.priority}`;

                    return (
                        <motion.div
                            key={item.id}
                            className="guidance-item"
                            style={{ borderLeftColor: color }}
                            initial={{ opacity: 0, scale: 0.95 }}
                            animate={{ opacity: 1, scale: 1 }}
                            transition={{ delay: 0.4 + (idx * 0.08) }}
                        >
                            <IconComponent className="guidance-icon" size={22} style={{ color }} />
                            <div className="guidance-text">
                                <h4>{item.title} <span className={`priority-badge priority-${item.priority}`}>{t(prioKey)}</span></h4>
                                <p>{item.text}</p>
                                <span className="guidance-source">{t('ready.source')}: {item.source}</span>
                                {Array.isArray(item.derivedFrom) && item.derivedFrom.length > 0 && (
                                    <span className="guidance-derived">
                                        {t('app.basedOn')}: {item.derivedFrom.length} {t('app.signals')}
                                    </span>
                                )}
                            </div>
                        </motion.div>
                    );
                })}
            </div>
        </motion.section>
    );
}
