import React from 'react';
import { Activity } from 'lucide-react';
import { motion } from 'framer-motion';
import { useLanguage } from '../context/LanguageContext';
import SectionMetaBadge from './SectionMetaBadge';
import './Widgets.css';

const sentimentColors = {
    fear: '#ff4d4d',
    concern: '#ffb020',
    hope: '#00e676',
    anger: '#ff6b6b',
    reassurance: '#00d2ff',
    neutral: '#94a3b8',
};

const tagSentimentColors = {
    reassurance: 'rgba(0, 210, 255, 0.15)',
    concern: 'rgba(255, 176, 32, 0.15)',
    fear: 'rgba(255, 77, 77, 0.15)',
    anxiety: 'rgba(255, 107, 107, 0.1)',
    hope: 'rgba(0, 230, 118, 0.15)',
    frustration: 'rgba(255, 176, 32, 0.1)',
    warning: 'rgba(255, 77, 77, 0.1)',
    proactive: 'rgba(0, 210, 255, 0.1)',
};

export default function SentimentWidget({ sentiment, compact = false, sectionMeta }) {
    const { t } = useLanguage();
    if (!sentiment) return null;

    const { overallTension, status, trending, sentimentBreakdown } = sentiment;
    const visibleTrends = compact ? (trending || []).slice(0, 4) : (trending || []);
    const visibleBreakdown = compact ? [] : Object.entries(sentimentBreakdown || {});

    return (
        <motion.section
            className={`widget glass-panel sentiment-widget ${compact ? 'compact-widget' : ''}`}
            id="sentiment"
            initial={{ opacity: 0, x: 20 }}
            animate={{ opacity: 1, x: 0 }}
            transition={{ duration: 0.5, delay: 0.5 }}
        >
            <div className="widget-header">
                <h2><Activity size={18} className="widget-icon" /> {t('widget.sentiment')}</h2>
                <div className="widget-badges">
                    <span className="source-tag">{t('widget.sources.social')}</span>
                    <SectionMetaBadge sectionMeta={sectionMeta} />
                </div>
            </div>
            <div className="sentiment-content">
                <div className="sentiment-meter">
                    <div className="meter-header">
                        <span className="meter-title">{t('sent.tension')}</span>
                        <span className="meter-value" style={{ color: 'var(--danger)' }}>{status === 'Critical' ? t('sent.critical') : status} ({overallTension}%)</span>
                    </div>
                    <div className="meter-bar">
                        <motion.div
                            className="meter-fill"
                            initial={{ width: 0 }}
                            animate={{ width: `${overallTension}%` }}
                            transition={{ duration: 1.5, delay: 0.8 }}
                        />
                    </div>
                </div>

                {!compact && (
                    <div className="sentiment-breakdown">
                        {visibleBreakdown.map(([key, val]) => (
                            <div key={key} className="breakdown-item">
                                <span className="breakdown-label">{key}</span>
                                <div className="breakdown-bar-track">
                                    <motion.div
                                        className="breakdown-bar-fill"
                                        style={{ backgroundColor: sentimentColors[key] }}
                                        initial={{ width: 0 }}
                                        animate={{ width: `${val}%` }}
                                        transition={{ duration: 1, delay: 1.2 }}
                                    />
                                </div>
                                <span className="breakdown-val" style={{ color: sentimentColors[key] }}>{val}%</span>
                            </div>
                        ))}
                    </div>
                )}

                <div className="trends-section">
                    <h3>{t('sent.trends')}</h3>
                    <ul className="trend-list">
                        {visibleTrends.map((tkn, idx) => (
                            <motion.li
                                key={idx}
                                className="trend-tag"
                                style={{ background: tagSentimentColors[tkn.sentiment] || 'rgba(255,255,255,0.05)' }}
                                initial={{ opacity: 0, scale: 0.8 }}
                                animate={{ opacity: 1, scale: 1 }}
                                transition={{ delay: 1 + (idx * 0.08) }}
                            >
                                {tkn.tag}
                                <span className="trend-volume">{tkn.volume}</span>
                            </motion.li>
                        ))}
                    </ul>
                </div>
            </div>
        </motion.section>
    );
}
