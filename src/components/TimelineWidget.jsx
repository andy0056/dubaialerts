import React from 'react';
import { Calendar } from 'lucide-react';
import { motion } from 'framer-motion';
import { useLanguage } from '../context/LanguageContext';
import SectionMetaBadge from './SectionMetaBadge';
import './TimelineWidget.css';

export default function TimelineWidget({ events, dayOfConflict, maxItems, sectionMeta }) {
    const { t } = useLanguage();
    if (!events || !events.length) return null;
    const visibleEvents = maxItems ? events.slice(Math.max(0, events.length - maxItems)) : events;

    return (
        <motion.div
            className="timeline-widget glass-panel"
            initial={{ opacity: 0, y: 20 }}
            animate={{ opacity: 1, y: 0 }}
            transition={{ duration: 0.6, delay: 0.6 }}
        >
            <div className="timeline-header">
                <div className="timeline-header-main">
                    <Calendar size={16} />
                    <h3>{t('widget.timeline')} — {t('app.day')} {dayOfConflict}</h3>
                </div>
                <SectionMetaBadge sectionMeta={sectionMeta} />
            </div>
            <div className="timeline-track">
                {visibleEvents.map((evt, idx) => (
                    <motion.div
                        key={idx}
                        className={`timeline-node ${evt.day === dayOfConflict ? 'active-day' : ''}`}
                        initial={{ opacity: 0, scale: 0.8 }}
                        animate={{ opacity: 1, scale: 1 }}
                        transition={{ delay: 0.8 + (idx * 0.1) }}
                    >
                        <div className="node-dot" />
                        <div className="node-content">
                            <span className="node-date">{t('app.day')} {evt.day} · {evt.date}</span>
                            <strong className="node-title">{evt.title}</strong>
                        </div>
                    </motion.div>
                ))}
            </div>
        </motion.div>
    );
}
