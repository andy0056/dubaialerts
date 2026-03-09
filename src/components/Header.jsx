import React from 'react';
import { Webhook, Info, Clock, Globe2 } from 'lucide-react';
import { motion } from 'framer-motion';
import { useLanguage } from '../context/LanguageContext';
import { formatClockTime } from '../utils/time';
import './Header.css';

export default function Header({ situation }) {
    const { t, lang, toggleLang } = useLanguage();

    if (!situation) return null;
    const locale = lang === 'ar' ? 'ar-AE' : 'en-US';

    return (
        <motion.header
            className="header glass-panel"
            initial={{ opacity: 0, y: -20 }}
            animate={{ opacity: 1, y: 0 }}
            transition={{ duration: 0.6 }}
        >
            <div className="logo">
                <Webhook className="logo-icon accent-glow" size={32} />
                <div className="title-col">
                    <h1>{t('app.title')}</h1>
                    <div className="header-meta">
                        <span className="status-badge">
                            <span className="pulse"></span> {situation.headline || `${t('app.day')} ${situation.dayOfConflict} - ${t('app.activeConflict')}`}
                        </span>
                        <span className="last-updated">
                            <Clock size={12} /> {t('app.lastIntelligence')}: {formatClockTime(situation.lastUpdated, locale)}
                        </span>
                        {situation.confidence && (
                            <span className="last-updated">
                                {t('app.confidence')}: {t(`val.${situation.confidence}`)}
                            </span>
                        )}
                    </div>
                </div>
            </div>

            <div className="header-actions">
                <div className="disclaimer">
                    <Info className="disclaimer-icon" size={18} />
                    <p><strong>{t('app.neutralPlatform')}</strong> - {situation.summary || t('app.disclaimerText')}</p>
                </div>

                <button type="button" className="lang-toggle logic-btn" onClick={toggleLang}>
                    <Globe2 size={14} />
                    {lang === 'en' ? 'عربي' : 'English'}
                </button>
            </div>
        </motion.header>
    );
}
