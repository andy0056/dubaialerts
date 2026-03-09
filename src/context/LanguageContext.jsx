import React, { createContext, useState, useEffect, useContext } from 'react';

const LanguageContext = createContext();

const translations = {
    en: {
        // Header
        "app.title": "Situation Awareness Console",
        "app.day": "DAY",
        "app.activeConflict": "ACTIVE CONFLICT",
        "app.lastIntelligence": "Last valid intelligence",
        "app.confidence": "Confidence",
        "app.basedOn": "Based on",
        "app.signals": "signals",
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
        "stat.airports": "Airports",
        "stat.maritime": "Maritime Risk",

        // Values
        "val.low": "LOW",
        "val.medium": "MEDIUM",
        "val.high": "HIGH",
        "val.critical": "CRITICAL",
        "val.closed": "Effectively Closed",
        "val.thousands": "Thousands",
        "val.airports.suspended": "Suspended",
        "val.airports.restricted": "Restricted",
        "val.airports.delayed": "Delayed",
        "val.airports.normal": "Normal",
        "val.airports.watch": "Watch advisories",
        "val.flights.suspended": "Suspended",
        "val.flights.verify": "Verify directly",
        "val.flights.delayed": "Expect delays",
        "val.flights.normal": "Normal ops",
        "val.maritime.elevated": "Elevated risk",
        "val.maritime.closed": "High disruption",
        "val.maritime.stable": "Stable",
        "val.maritime.watch": "Monitor",

        // Widgets
        "widget.official": "Official Updates",
        "widget.sources.gov": "UAE Govt & Agencies",
        "widget.news": "Live News Feed",
        "widget.sources.int": "BBC · Al Jazeera · AP",
        "widget.timeline": "Conflict Timeline",
        "widget.readiness": "Citizen Readiness",
        "widget.actions": "What Should I Do Now?",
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
        "feed.whyThisMatters": "Why this matters locally",
        "status.ok": "OK",
        "status.degraded": "Degraded",
        "status.stale": "Stale",
        "status.failed": "Failed",
        "spatial.loading": "Loading spatial view...",
        "meta.live": "Live scraped",
        "meta.official": "Official signal",
        "meta.derived": "Derived from live signals",
        "meta.manual": "Manually maintained",
        "meta.demo": "Scenario data",
        "meta.stale": "Stale",
        "meta.fallback": "Fallback",
        "meta.source": "Source",
        "meta.source.scraped": "Live scraped reporting",
        "meta.source.official": "Official or operational signal",
        "meta.source.derived": "Derived from current live signals",
        "meta.source.manual": "Manually maintained",
        "meta.source.static": "Static scenario fixture",
        "meta.refreshed": "Refreshed",
        "meta.confidence": "Confidence",
        "meta.fallbackReason": "Fallback reason",
        "meta.why": "Why am I seeing this?",
        "meta.banner": "Demo-labeled mode: news is live-scraped, but the situation summary, official feed, readiness guidance, timeline, sentiment, globe, shelter, and embassy panels are static scenario data.",
        "trust.title": "Trust summary",
        "trust.fresh": "fresh live",
        "trust.inferred": "derived",
        "trust.stale": "stale",
        "trust.fallback": "fallback",
        "trust.degradedSources": "degraded sources",
        "actions.summary": "Low-attention summary",
        "actions.supportingSignals": "supporting signals",
        "actions.topOfficial": "Top official signal",
        "actions.noOfficial": "No current official headline is available yet. Use the derived actions below and verify through UAE channels.",
        "actions.quick": "Quick actions",
        "actions.openOfficial": "Check official updates",
        "actions.openMap": "View shelter map",
        "actions.openEmbassy": "See embassy contacts",
        "actions.openReadiness": "Review readiness steps",
        "timeline.kind.official": "Official",
        "timeline.kind.news": "News",
        "timeline.kind.transport": "Transport",
        "timeline.kind.weather": "Weather",
        "timeline.kind.consular": "Consular"
    },
    ar: {
        // Header
        "app.title": "وحدة تحكم الوعي الظرفي",
        "app.day": "اليوم",
        "app.activeConflict": "صراع نشط",
        "app.lastIntelligence": "آخر تحديث استخباراتي",
        "app.confidence": "مستوى الثقة",
        "app.basedOn": "استناداً إلى",
        "app.signals": "إشارات",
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
        "stat.airports": "المطارات",
        "stat.maritime": "المخاطر البحرية",

        // Values
        "val.low": "منخفض",
        "val.medium": "متوسط",
        "val.high": "مرتفع",
        "val.critical": "حرج",
        "val.closed": "مغلق فعلياً",
        "val.thousands": "بالآلاف",
        "val.airports.suspended": "متوقفة",
        "val.airports.restricted": "مقيدة",
        "val.airports.delayed": "متأخرة",
        "val.airports.normal": "طبيعية",
        "val.airports.watch": "راقب التحديثات",
        "val.flights.suspended": "متوقفة",
        "val.flights.verify": "تحقق مباشرة",
        "val.flights.delayed": "توقع تأخيرات",
        "val.flights.normal": "تشغيل طبيعي",
        "val.maritime.elevated": "مخاطر مرتفعة",
        "val.maritime.closed": "اضطراب شديد",
        "val.maritime.stable": "مستقرة",
        "val.maritime.watch": "تحت المراقبة",

        // Widgets
        "widget.official": "التحديثات الرسمية",
        "widget.sources.gov": "حكومة ألوجهات الإماراتية",
        "widget.news": "بث الأخبار المباشر",
        "widget.sources.int": "BBC · الجزيرة · AP",
        "widget.timeline": "الجدول الزمني للصراع",
        "widget.readiness": "استعداد المواطنين",
        "widget.actions": "ماذا يجب أن أفعل الآن؟",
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
        "feed.whyThisMatters": "لماذا يهم هذا محلياً",
        "status.ok": "جيد",
        "status.degraded": "متدهور",
        "status.stale": "قديم",
        "status.failed": "فاشل",
        "spatial.loading": "جارٍ تحميل العرض المكاني...",
        "meta.live": "بيانات حية مجمعة",
        "meta.official": "إشارة رسمية",
        "meta.derived": "مستنتجة من إشارات حية",
        "meta.manual": "محدّثة يدوياً",
        "meta.demo": "بيانات سيناريو ثابتة",
        "meta.stale": "قديمة",
        "meta.fallback": "بديل احتياطي",
        "meta.source": "المصدر",
        "meta.source.scraped": "تغطية إخبارية حية مجمعة",
        "meta.source.official": "إشارة رسمية أو تشغيلية",
        "meta.source.derived": "مستنتجة من إشارات حية حالية",
        "meta.source.manual": "محدّثة يدوياً",
        "meta.source.static": "بيانات سيناريو ثابتة",
        "meta.refreshed": "آخر تحديث",
        "meta.confidence": "مستوى الثقة",
        "meta.fallbackReason": "سبب الرجوع للوضع الاحتياطي",
        "meta.why": "لماذا أرى هذا؟",
        "meta.banner": "وضع العرض التوضيحي: الأخبار مجمعة بشكل حي، لكن ملخص الوضع والتحديثات الرسمية والإرشادات والجدول الزمني والمشاعر والخريطة والملاجئ والسفارات هي بيانات سيناريو ثابتة.",
        "trust.title": "ملخص الثقة",
        "trust.fresh": "أقسام حية حديثة",
        "trust.inferred": "أقسام مستنتجة",
        "trust.stale": "أقسام قديمة",
        "trust.fallback": "أقسام احتياطية",
        "trust.degradedSources": "مصادر متدهورة",
        "actions.summary": "ملخص سريع",
        "actions.supportingSignals": "إشارات داعمة",
        "actions.topOfficial": "أبرز إشارة رسمية",
        "actions.noOfficial": "لا يوجد عنوان رسمي مباشر حالياً. استخدم الإجراءات المستنتجة أدناه وتحقق عبر القنوات الإماراتية الرسمية.",
        "actions.quick": "إجراءات سريعة",
        "actions.openOfficial": "افتح التحديثات الرسمية",
        "actions.openMap": "اعرض خريطة الملاجئ",
        "actions.openEmbassy": "اعرض بيانات السفارات",
        "actions.openReadiness": "راجع خطوات الاستعداد",
        "timeline.kind.official": "رسمي",
        "timeline.kind.news": "أخبار",
        "timeline.kind.transport": "نقل",
        "timeline.kind.weather": "طقس",
        "timeline.kind.consular": "قنصلي"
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
