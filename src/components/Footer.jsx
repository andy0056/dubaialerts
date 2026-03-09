import React from 'react';
import { motion } from 'framer-motion';
import { useLanguage } from '../context/LanguageContext';
import './Footer.css';

export default function Footer({ staticLayout = false }) {
    const { t } = useLanguage();

    return (
        <motion.footer
            className={`footer glass-panel ${staticLayout ? 'footer-static' : ''}`}
            initial={{ opacity: 0 }}
            animate={{ opacity: 1 }}
            transition={{ delay: 1.5 }}
        >
            <p>{t('footer.dataSourced')}</p>
            <p className="footer-disclaimer">{t('footer.disclaimer')}</p>
        </motion.footer>
    );
}
