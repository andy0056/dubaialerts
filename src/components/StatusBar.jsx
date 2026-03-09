import React from 'react';
import { motion } from 'framer-motion';
import { AlertTriangle, Plane, Flame, Ship, Users } from 'lucide-react';
import { useLanguage } from '../context/LanguageContext';
import './StatusBar.css';

export default function StatusBar({ situation }) {
    const { t } = useLanguage();

    if (!situation) return null;

    const stats = [
        { label: t('stat.threatLevel'), value: t('val.high'), icon: AlertTriangle, color: 'var(--danger)' },
        { label: t('stat.iranCas'), value: situation.keyStats.iranCasualties, icon: Users, color: 'var(--warning)' },
        { label: t('stat.uaeCas'), value: situation.keyStats.uaeCasualties, icon: AlertTriangle, color: 'var(--danger)' },
        { label: t('stat.oilPrice'), value: situation.keyStats.oilPriceChange, icon: Flame, color: 'var(--warning)' },
        { label: t('stat.hormuz'), value: t('val.closed'), icon: Ship, color: 'var(--danger)' },
        { label: t('stat.flights'), value: t('val.thousands'), icon: Plane, color: 'var(--warning)' },
    ];

    return (
        <motion.div
            className="status-bar glass-panel"
            initial={{ opacity: 0, y: -10 }}
            animate={{ opacity: 1, y: 0 }}
            transition={{ duration: 0.4, delay: 0.3 }}
        >
            {stats.map((stat, i) => (
                <div className="stat-item" key={i}>
                    <stat.icon size={14} style={{ color: stat.color }} />
                    <span className="stat-label">{stat.label}</span>
                    <span className="stat-value" style={{ color: stat.color }}>{stat.value}</span>
                </div>
            ))}
        </motion.div>
    );
}
