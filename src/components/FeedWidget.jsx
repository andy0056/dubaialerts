import React from 'react';
import { ShieldCheck, Newspaper, ExternalLink } from 'lucide-react';
import { motion } from 'framer-motion';
import { useLanguage } from '../context/LanguageContext';
import SectionMetaBadge from './SectionMetaBadge';
import { formatRelativeTime } from '../utils/time';
import './Widgets.css';

const IconMap = { ShieldCheck, Newspaper };

export default function FeedWidget({ id, titleKey, icon, sourceTagKey, items, accentColor, sectionMeta }) {
    const { t, lang } = useLanguage();
    const IconComponent = IconMap[icon] || ShieldCheck;
    const locale = lang === 'ar' ? 'ar-AE' : 'en-US';

    return (
        <motion.section
            className="widget glass-panel feed-widget"
            id={id}
            initial={{ opacity: 0, x: id.includes('official') ? -20 : -20 }}
            animate={{ opacity: 1, x: 0 }}
            transition={{ duration: 0.5, delay: id.includes('official') ? 0.2 : 0.4 }}
        >
            <div className={`widget-header ${id.includes('official') ? 'official-header' : ''}`}>
                <h2>
                    <IconComponent size={18} style={{ color: accentColor }} /> {t(titleKey)}
                </h2>
                <div className="widget-badges">
                    <span className="source-tag">{t(sourceTagKey)}</span>
                    <SectionMetaBadge sectionMeta={sectionMeta} />
                </div>
            </div>
            <div className="scroll-feed list-container">
                {items.map((item, idx) => (
                    <motion.a
                        key={item.id}
                        className={`feed-item ${item.urgent ? 'urgent-item' : ''}`}
                        href={item.url}
                        target="_blank"
                        rel="noopener noreferrer"
                        initial={{ opacity: 0, y: 10 }}
                        animate={{ opacity: 1, y: 0 }}
                        transition={{ delay: 0.3 + (idx * 0.08) }}
                    >
                        <div className="feed-meta">
                            <span className="feed-source" style={{ color: item.urgent ? 'var(--danger)' : accentColor }}>{item.source}</span>
                            <span className="feed-time">
                                {item.timestamp ? formatRelativeTime(item.timestamp, locale) : item.time}
                            </span>
                        </div>
                        <h3 className="feed-title">{item.text}</h3>
                        {item.category && (
                            <span className={`feed-category cat-${item.category}`}>{item.category}</span>
                        )}
                        <ExternalLink size={12} className="feed-link-icon" />
                    </motion.a>
                ))}
            </div>
        </motion.section>
    );
}
