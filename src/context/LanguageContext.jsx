import React, { createContext, useState, useEffect, useContext } from 'react';

const LanguageContext = createContext();

const translations = {
    en: {
        // Header
        "app.title": "Situation Awareness Console",
        "app.day": "DAY",
        "app.activeConflict": "ACTIVE CONFLICT",
        "app.lastIntelligence": "Last valid intelligence",
        "app.neutralPlatform": "Neutral Platform",
        "app.disclaimerText": "Independent, non-partisan monitoring dashboard. We aggregate official sources and verified news only. No stance or ownership in this conflict.",
        "app.explainer": "Day 9 Explainer →",

        // Status Bar
        "stat.threatLevel": "UAE Threat Level",
        "stat.iranCas": "Iran Casualties",
        "stat.uaeCas": "UAE Casualties",
        "stat.oilPrice": "Oil Price",
        "stat.hormuz": "Strait of Hormuz",
        "stat.flights": "Flights",

        // Values
        "val.high": "HIGH",
        "val.closed": "Effectively Closed",
        "val.thousands": "Thousands",

        // Widgets
        "widget.official": "Official Updates",
        "widget.sources.gov": "UAE Govt & Agencies",
        "widget.news": "Live News Feed",
        "widget.sources.int": "BBC · Al Jazeera · AP",
        "widget.timeline": "Conflict Timeline",
        "widget.readiness": "Citizen Readiness",
        "widget.sources.ncema": "NCEMA + Official",
        "widget.sentiment": "Community Sentiment",
        "widget.sources.social": "Social Analysis",

        // Readiness
        "ready.critical": "CRITICAL",
        "ready.high": "HIGH",
        "ready.medium": "MEDIUM",
        "ready.source": "Source",

        // Sentiment
        "sent.tension": "Regional Tension Index",
        "sent.critical": "Critical",
        "sent.trends": "Trending Topics",

        // Footer
        "footer.dataSourced": "Data sourced from BBC, Al Jazeera, AP News, and official UAE government channels. All rights belong to original publishers.",
        "footer.disclaimer": "This platform is built for citizen awareness only. No data is collected. No agenda is promoted. Verify all information through official channels.",

        // Loading
        "loading": "ESTABLISHING SECURE CONNECTION TO DATA SOURCES...",

        // Toast
        "toast.urgent": "URGENT ALERT",

        // Embassy Widget
        "widget.embassy": "Embassy & Repatriation",
        "widget.sources.consulates": "Active Consulates",
        "embassy.airportStatus": "Airport Operations",
        "embassy.active": "Active Evac",
        "embassy.standby": "Standby Evac",
        "embassy.advisory": "Advisory: Shelter",
        "embassy.nextFlight": "Next Flight",
        "embassy.hotline": "Hotline",

        // Shelter Map
        "widget.shelters": "Local Shelter Map",
        "widget.globe": "Regional Threat Map",
        "map.toggleLocal": "View Local Shelters",
        "map.toggleRegional": "View Regional Globe",
        "map.capacity": "Capacity",
        "map.contact": "Emergency Contact",
        "map.status.open": "Open",
        "map.status.full": "At Capacity",
        "nav.overview": "Overview",
        "nav.feed": "Feed",
        "nav.map": "Map",
        "feed.alternateCoverage": "Alternate coverage",
        "feed.showSources": "Show sources",
        "feed.hideSources": "Hide sources",
        "feed.partialCoverage": "Coverage is partial or stale because one or more monitored sources are degraded.",
        "feed.sourceHealth": "Source health",
        "feed.relatedSources": "sources",
        "feed.latestSuccess": "Last success",
        "feed.empty": "No clustered coverage is available right now.",
        "status.ok": "OK",
        "status.degraded": "Degraded",
        "status.stale": "Stale",
        "status.failed": "Failed",
        "spatial.loading": "Loading spatial view...",
        "meta.live": "Live scraped",
        "meta.demo": "Scenario data",
        "meta.banner": "Demo-labeled mode: news is live-scraped, but the situation summary, official feed, readiness guidance, timeline, sentiment, globe, shelter, and embassy panels are static scenario data."
    },
    ar: {
        // Header
        "app.title": "وحدة تحكم الوعي الظرفي",
        "app.day": "اليوم",
        "app.activeConflict": "صراع نشط",
        "app.lastIntelligence": "آخر تحديث استخباراتي",
        "app.neutralPlatform": "منصة محايدة",
        "app.disclaimerText": "لوحة مراقبة مستقلة وغير حزبية. نجمع المصادر الرسمية والأخبار الموثقة فقط. ليس لدينا موقف أو ملكية في هذا الصراع.",
        "app.explainer": "← إيضاح اليوم التاسع",

        // Status Bar
        "stat.threatLevel": "مستوى التهديد في الإمارات",
        "stat.iranCas": "خسائر إيران",
        "stat.uaeCas": "خسائر الإمارات",
        "stat.oilPrice": "سعر النفط",
        "stat.hormuz": "مضيق هرمز",
        "stat.flights": "الرحلات الجوية",

        // Values
        "val.high": "مرتفع",
        "val.closed": "مغلق فعلياً",
        "val.thousands": "بالآلاف",

        // Widgets
        "widget.official": "التحديثات الرسمية",
        "widget.sources.gov": "حكومة ألوجهات الإماراتية",
        "widget.news": "بث الأخبار المباشر",
        "widget.sources.int": "BBC · الجزيرة · AP",
        "widget.timeline": "الجدول الزمني للصراع",
        "widget.readiness": "استعداد المواطنين",
        "widget.sources.ncema": "الهيئة الوطنية + رسمي",
        "widget.sentiment": "المشاعر المجتمعية",
        "widget.sources.social": "تحليل اجتماعي",

        // Readiness
        "ready.critical": "حرج",
        "ready.high": "عالي",
        "ready.medium": "متوسط",
        "ready.source": "المصدر",

        // Sentiment
        "sent.tension": "مؤشر التوتر الإقليمي",
        "sent.critical": "حرج",
        "sent.trends": "المواضيع الشائعة",

        // Footer
        "footer.dataSourced": "البيانات مأخوذة من بي بي سي والجزيرة وأسوشيتد برس والقنوات الحكومية الرسمية في الإمارات. جميع الحقوق تعود للناشرين الأصليين.",
        "footer.disclaimer": "تم بناء هذه المنصة لتوعية المواطنين فقط. لا يتم جمع أي بيانات. لا يتم الترويج لأي أجندة. تحقق من جميع المعلومات عبر القنوات الرسمية.",

        // Loading
        "loading": "جارٍ إنشاء اتصال آمن بمصادر البيانات...",

        // Toast
        "toast.urgent": "تنبيه عاجل",

        // Embassy Widget
        "widget.embassy": "السفارات والإجلاء",
        "widget.sources.consulates": "القنصليات النشطة",
        "embassy.airportStatus": "عمليات المطارات",
        "embassy.active": "إجلاء نشط",
        "embassy.standby": "استعداد للإجلاء",
        "embassy.advisory": "توجيه: البقاء في الملاجئ",
        "embassy.nextFlight": "الرحلة القادمة",
        "embassy.hotline": "الخط الساخن",

        // Shelter Map
        "widget.shelters": "خريطة الملاجئ المحلية",
        "widget.globe": "خريطة التهديدات الإقليمية",
        "map.toggleLocal": "عرض الملاجئ المحلية",
        "map.toggleRegional": "عرض الكرة الإقليمية",
        "map.capacity": "السعة",
        "map.contact": "جهة الاتصال في حالات الطوارئ",
        "map.status.open": "مفتوح",
        "map.status.full": "ممتلئ",
        "nav.overview": "نظرة عامة",
        "nav.feed": "الخلاصة",
        "nav.map": "الخريطة",
        "feed.alternateCoverage": "تغطيات أخرى",
        "feed.showSources": "عرض المصادر",
        "feed.hideSources": "إخفاء المصادر",
        "feed.partialCoverage": "التغطية جزئية أو قديمة لأن واحداً أو أكثر من المصادر المتابعة متدهور.",
        "feed.sourceHealth": "حالة المصادر",
        "feed.relatedSources": "مصادر",
        "feed.latestSuccess": "آخر نجاح",
        "feed.empty": "لا توجد تغطية مجمعة متاحة حالياً.",
        "status.ok": "جيد",
        "status.degraded": "متدهور",
        "status.stale": "قديم",
        "status.failed": "فاشل",
        "spatial.loading": "جارٍ تحميل العرض المكاني...",
        "meta.live": "بيانات حية مجمعة",
        "meta.demo": "بيانات سيناريو ثابتة",
        "meta.banner": "وضع العرض التوضيحي: الأخبار مجمعة بشكل حي، لكن ملخص الوضع والتحديثات الرسمية والإرشادات والجدول الزمني والمشاعر والخريطة والملاجئ والسفارات هي بيانات سيناريو ثابتة."
    }
};

export function LanguageProvider({ children }) {
    // Default to English, but allow user preference
    const [lang, setLang] = useState(() => window.localStorage.getItem('situation-console-lang') || 'en');

    // Handle RTL direction on the document body
    useEffect(() => {
        document.documentElement.dir = lang === 'ar' ? 'rtl' : 'ltr';
        document.documentElement.lang = lang;
        window.localStorage.setItem('situation-console-lang', lang);

        // Add/remove font class if needed
        if (lang === 'ar') {
            document.body.classList.add('ar-font');
        } else {
            document.body.classList.remove('ar-font');
        }
    }, [lang]);

    const toggleLang = () => {
        setLang(prev => (prev === 'en' ? 'ar' : 'en'));
    };

    const t = (key) => {
        return translations[lang][key] || key;
    };

    return (
        <LanguageContext.Provider value={{ lang, toggleLang, t }}>
            {children}
        </LanguageContext.Provider>
    );
}

export const useLanguage = () => useContext(LanguageContext);
