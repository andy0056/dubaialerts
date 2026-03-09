import React from 'react';
import { motion } from 'framer-motion';
import { AlertTriangle, Plane, Flame, Ship, Users } from 'lucide-react';
import { useLanguage } from '../context/LanguageContext';
import './StatusBar.css';

const IconMap = {
    AlertTriangle,
    Plane,
    Flame,
    Ship,
    Users,
};

const ToneMap = {
    danger: 'var(--danger)',
    warning: 'var(--warning)',
    accent: 'var(--accent)',
    muted: 'var(--text-secondary)',
};

export default function StatusBar({ situation }) {
    const { t } = useLanguage();

    if (!situation) return null;

    const stats = Array.isArray(situation.keyStats) && situation.keyStats.length > 0
        ? situation.keyStats.map((stat) => ({
            label: stat.labelKey ? t(stat.labelKey) : stat.label,
            value: stat.valueKey ? t(stat.valueKey) : stat.value,
            icon: IconMap[stat.icon] || AlertTriangle,
            color: ToneMap[stat.tone] || 'var(--accent)',
        }))
        : [
            { label: t('stat.threatLevel'), value: t('val.high'), icon: AlertTriangle, color: 'var(--danger)' },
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
