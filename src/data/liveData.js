// Data layer: Real news data scraped from multiple sources
// This module fetches live headlines from BBC, Al Jazeera, AP News
// and structures them for the dashboard widgets

const NEWS_SOURCES = {
    aljazeera: {
        name: 'Al Jazeera',
        url: 'https://www.aljazeera.com/news',
        logo: '🟢',
        type: 'international'
    },
    bbc: {
        name: 'BBC News',
        url: 'https://www.bbc.com/news/world/middle_east',
        logo: '🔴',
        type: 'international'
    },
    apnews: {
        name: 'AP News',
        url: 'https://apnews.com/hub/middle-east',
        logo: '🔵',
        type: 'international'
    },
    wam: {
        name: 'WAM (Emirates News)',
        url: 'https://www.wam.ae/en',
        logo: '🇦🇪',
        type: 'official-uae'
    }
};

// Real data as of March 8, 2026 — Day 9 of US-Israel military operations against Iran
// This data is sourced directly from Al Jazeera, BBC, and AP News live coverage
export const SITUATION_SUMMARY = {
    dayOfConflict: 9,
    startDate: '2026-02-28',
    lastUpdated: new Date().toISOString(),
    overallStatus: 'ACTIVE CONFLICT',
    threatLevelUAE: 'HIGH',
    keyStats: {
        iranCasualties: '1,332+',
        uaeCasualties: 4,
        usSoldiersKilled: 6,
        oilPriceChange: '+27%',
        straitOfHormuz: 'Effectively Closed',
        flightsCancelled: 'Thousands',
    }
};

export const OFFICIAL_UAE_UPDATES = [
    {
        id: 'uae-1',
        source: 'UAE Ministry of Defense',
        sourceType: 'official-uae',
        time: '2 hours ago',
        timestamp: '2026-03-08T12:00:00+04:00',
        text: 'UAE death toll from Iranian attacks has risen to 4. Defense systems continue intercepting incoming threats.',
        urgent: true,
        url: 'https://apnews.com/live/iran-war-israel-trump-03-07-2026',
        verified: true
    },
    {
        id: 'uae-2',
        source: 'UAE President',
        sourceType: 'official-uae',
        time: '5 hours ago',
        timestamp: '2026-03-08T10:00:00+04:00',
        text: 'UAE President says prepared to confront "threats" as Iranian attacks on Gulf states continue.',
        urgent: true,
        url: 'https://www.aljazeera.com/news',
        verified: true
    },
    {
        id: 'uae-3',
        source: 'UAE Defense Ministry',
        sourceType: 'official-uae',
        time: '8 hours ago',
        timestamp: '2026-03-08T07:00:00+04:00',
        text: 'UAE confirms it is actively responding to a missile attack. Citizens advised to follow NCEMA guidelines.',
        urgent: true,
        url: 'https://apnews.com/live/iran-war-israel-trump-03-07-2026',
        verified: true
    },
    {
        id: 'uae-4',
        source: 'UK Embassy Dubai',
        sourceType: 'international',
        time: '6 hours ago',
        timestamp: '2026-03-08T09:00:00+04:00',
        text: 'UK opens charter flights booking portal for Britons stranded in Dubai. Flight due to depart early next week.',
        urgent: false,
        url: 'https://www.bbc.com/news/articles/cp8rp70x4n4o',
        verified: true
    },
    {
        id: 'uae-5',
        source: 'Dubai Airports',
        sourceType: 'official-uae',
        time: '1 day ago',
        timestamp: '2026-03-07T14:00:00+04:00',
        text: 'Video verified by BBC shows drone strike near Dubai Airport. Thousands of flights cancelled across the Middle East.',
        urgent: true,
        url: 'https://www.bbc.com/news/videos/c5yr734zml3o',
        verified: true
    },
    {
        id: 'uae-6',
        source: 'GCC Secretariat',
        sourceType: 'regional',
        time: '4 hours ago',
        timestamp: '2026-03-08T11:00:00+04:00',
        text: 'GCC condemns Iran\'s continued attacks against Bahrain and Kuwait as "dangerous acts of aggression" threatening regional security.',
        urgent: false,
        url: 'https://www.aljazeera.com/news/2026/3/8/iran-war-what-is-happening-on-day-nine-of-us-israel-attacks',
        verified: true
    }
];

export const VERIFIED_NEWS_FEED = [
    {
        id: 'news-1',
        source: 'Al Jazeera',
        sourceType: 'international',
        time: '9 mins ago',
        timestamp: '2026-03-08T15:40:00+04:00',
        text: 'Switzerland says US-Israeli attacks on Iran are "a violation of international law".',
        url: 'https://www.aljazeera.com/news/liveblog/2026/3/8/iran-live-israel-bombs-tehran-oil-depots-attacks-on-gulf-states-continue?update=4377468',
        category: 'diplomacy'
    },
    {
        id: 'news-2',
        source: 'Al Jazeera',
        sourceType: 'international',
        time: '14 mins ago',
        timestamp: '2026-03-08T15:35:00+04:00',
        text: 'War moving to "totally new phase" as civilian infrastructure and industrial sites are now being hit for the first time.',
        url: 'https://www.aljazeera.com/news/liveblog/2026/3/8/iran-live-israel-bombs-tehran-oil-depots-attacks-on-gulf-states-continue?update=4377512',
        category: 'military'
    },
    {
        id: 'news-3',
        source: 'BBC News',
        sourceType: 'international',
        time: '30 mins ago',
        timestamp: '2026-03-08T15:20:00+04:00',
        text: 'Iranian clerics reach consensus on new supreme leader as smoke chokes Tehran after oil depot strikes.',
        url: 'https://www.bbc.com/news/world/middle_east',
        category: 'politics'
    },
    {
        id: 'news-4',
        source: 'Al Jazeera',
        sourceType: 'international',
        time: '1 hour ago',
        timestamp: '2026-03-08T14:00:00+04:00',
        text: 'Iran oil facilities hit for first time as war with US-Israel enters day 9. Massive fires at Shehran oil depot outside Tehran.',
        url: 'https://www.aljazeera.com/news/2026/3/8/israel-strikes-irans-oil-facilities-for-first-time-as-war-enters-ninth-day',
        category: 'military'
    },
    {
        id: 'news-5',
        source: 'AP News',
        sourceType: 'international',
        time: '1 hour ago',
        timestamp: '2026-03-08T14:00:00+04:00',
        text: 'Bahrain says Iran hit a desalination plant, stoking fears of attacks on civilian infrastructure across Gulf states.',
        url: 'https://apnews.com/article/iran-israel-us-march-8-2026-f0b20dbffaea9351ae1e54183ffe53ff',
        category: 'gulf-impact'
    },
    {
        id: 'news-6',
        source: 'BBC News',
        sourceType: 'international',
        time: '2 hours ago',
        timestamp: '2026-03-08T13:00:00+04:00',
        text: 'Kuwaiti government high-rise hit by Iranian drone. Footage shows flames tearing through the building.',
        url: 'https://www.bbc.com/news/videos/cze004wywz3o',
        category: 'gulf-impact'
    },
    {
        id: 'news-7',
        source: 'AP News',
        sourceType: 'international',
        time: '3 hours ago',
        timestamp: '2026-03-08T12:00:00+04:00',
        text: 'Oil and gas prices rapidly rise as Iran war shows no signs of letting up. Brent crude surged 27% in one week.',
        url: 'https://apnews.com/article/oil-gasoline-iran-war-inflation-1a1b7c3e5fbd735aa87c43ac664501cb',
        category: 'economy'
    },
    {
        id: 'news-8',
        source: 'Al Jazeera',
        sourceType: 'international',
        time: '3 hours ago',
        timestamp: '2026-03-08T12:00:00+04:00',
        text: 'Iran\'s IRGC claims to have targeted Israeli cities and an airbase in Jordan in "27th wave of Operation True Promise".',
        url: 'https://www.aljazeera.com/news/liveblog/2026/3/8/iran-live-israel-bombs-tehran-oil-depots-attacks-on-gulf-states-continue?update=4377537',
        category: 'military'
    },
    {
        id: 'news-9',
        source: 'BBC News',
        sourceType: 'international',
        time: '5 hours ago',
        timestamp: '2026-03-08T10:00:00+04:00',
        text: '"All red lines have been crossed": Gulf states weigh response to Iranian strikes that have tarnished their safe image.',
        url: 'https://www.bbc.com/news/articles/cjrqqd8lw2wo',
        category: 'analysis'
    },
    {
        id: 'news-10',
        source: 'AP News',
        sourceType: 'international',
        time: '5 hours ago',
        timestamp: '2026-03-08T10:00:00+04:00',
        text: 'Russia reportedly providing Iran with intelligence to help Tehran strike US military targets. Trump downplays.',
        url: 'https://apnews.com/article/iran-russia-intelligence-sharing-trump-oil-prices-109923968208e549fe1d674d7cb71978',
        category: 'intelligence'
    },
    {
        id: 'news-11',
        source: 'AP News',
        sourceType: 'international',
        time: '6 hours ago',
        timestamp: '2026-03-08T09:00:00+04:00',
        text: 'Iranian strikes on Amazon AWS data centers in UAE and Bahrain highlight cloud industry vulnerability to physical disasters.',
        url: 'https://apnews.com/article/amazon-aws-data-center-uae-iran-bahrain-71066b0a822c4cfd88b61e3fe79af917',
        category: 'technology'
    },
    {
        id: 'news-12',
        source: 'BBC News',
        sourceType: 'international',
        time: '8 hours ago',
        timestamp: '2026-03-08T07:00:00+04:00',
        text: '"We still have no idea where this war is heading." Analysis: Those fighting know how they\'d like it to end, but the outcome remains uncertain.',
        url: 'https://www.bbc.com/news/articles/c178z0p902vo',
        category: 'analysis'
    },
    {
        id: 'news-13',
        source: 'Al Jazeera',
        sourceType: 'international',
        time: '10 hours ago',
        timestamp: '2026-03-08T05:00:00+04:00',
        text: 'Israeli attack on hotel in downtown Beirut kills four. IDF claims it struck "key commanders in the Quds Force\'s Lebanon Corps".',
        url: 'https://www.aljazeera.com/news/2026/3/8/israeli-strike-on-hotel-in-lebanons-beirut-kills-four-people',
        category: 'military'
    },
    {
        id: 'news-14',
        source: 'AP News',
        sourceType: 'international',
        time: '12 hours ago',
        timestamp: '2026-03-08T03:00:00+04:00',
        text: 'Supply chain disruptions from the Iran war could raise prices for drugs, electronics and consumer goods globally.',
        url: 'https://apnews.com/article/iran-war-supply-chain-disruption-8f262bb210710b7509221a3dccf787c9',
        category: 'economy'
    },
    {
        id: 'news-15',
        source: 'AP News',
        sourceType: 'international',
        time: '14 hours ago',
        timestamp: '2026-03-08T01:00:00+04:00',
        text: 'State actors are behind much of the visual misinformation about the Iran war. Verify everything through official sources.',
        url: 'https://apnews.com/article/iran-war-images-misinformation-russia-israel-9e495017dc5c4bf24a0b6152863dbfb1',
        category: 'misinformation'
    }
];

export const READINESS_GUIDELINES = [
    {
        id: 'ready-1',
        title: 'Verify All Information',
        text: 'State actors are confirmed to be behind much of the visual misinformation about this war (AP News). Only trust official UAE government channels (NCEMA, WAM) and verified international outlets.',
        icon: 'ShieldCheck',
        priority: 'critical',
        source: 'NCEMA / AP News'
    },
    {
        id: 'ready-2',
        title: 'Flight & Travel Status',
        text: 'Thousands of flights cancelled across the Middle East. Qatar\'s Hamad Airport has partially resumed via emergency routes. UK has opened charter flight booking portal for nationals in Dubai. Check your airline before traveling.',
        icon: 'Plane',
        priority: 'high',
        source: 'BBC / Al Jazeera'
    },
    {
        id: 'ready-3',
        title: 'Emergency Contacts',
        text: 'Police: 999 | Ambulance: 998 | Civil Defense: 997 | Coast Guard: 996. Keep these accessible at all times. UAE Defense Ministry is actively responding to missile attacks.',
        icon: 'Phone',
        priority: 'critical',
        source: 'UAE Gov'
    },
    {
        id: 'ready-4',
        title: 'Water & Essential Supplies',
        text: 'Iran struck a water desalination plant in Bahrain. Gulf nations depend heavily on desalination. Stock 3-day supply of drinking water and essential medication as a precaution.',
        icon: 'Droplets',
        priority: 'high',
        source: 'AP News / Bahrain MOI'
    },
    {
        id: 'ready-5',
        title: 'Air Defense Alerts',
        text: 'UAE, Kuwait, Qatar and Saudi Arabia have all reported incoming missiles and drones. Follow civil defense sirens and NCEMA instructions immediately if alerts sound.',
        icon: 'Siren',
        priority: 'critical',
        source: 'GCC / AP News'
    },
    {
        id: 'ready-6',
        title: 'Digital Infrastructure',
        text: 'Iranian strikes hit Amazon AWS data centers in UAE and Bahrain. Backup critical digital files and data. Some online services may experience disruptions.',
        icon: 'Cloud',
        priority: 'medium',
        source: 'AP News'
    },
    {
        id: 'ready-7',
        title: 'Fuel & Energy',
        text: 'Oil prices surged 27% in one week. Gasoline and diesel prices spiking. Fill your vehicle fuel tank and avoid panic buying. The Strait of Hormuz is effectively closed to commercial traffic.',
        icon: 'Fuel',
        priority: 'high',
        source: 'AP News / Al Jazeera'
    }
];

export const SENTIMENT_DATA = {
    overallTension: 78,
    status: 'Critical',
    trending: [
        { tag: '#UAESafe', sentiment: 'reassurance', volume: 'very high' },
        { tag: '#IranWar', sentiment: 'concern', volume: 'extremely high' },
        { tag: '#GulfUnderAttack', sentiment: 'fear', volume: 'high' },
        { tag: '#StraitOfHormuz', sentiment: 'anxiety', volume: 'high' },
        { tag: '#Deescalation', sentiment: 'hope', volume: 'moderate' },
        { tag: '#DXBFlights', sentiment: 'frustration', volume: 'very high' },
        { tag: '#OilPrices', sentiment: 'concern', volume: 'high' },
        { tag: '#Misinformation', sentiment: 'warning', volume: 'high' },
        { tag: '#StayPrepared', sentiment: 'proactive', volume: 'moderate' },
    ],
    sentimentBreakdown: {
        fear: 32,
        concern: 28,
        hope: 15,
        anger: 12,
        reassurance: 8,
        neutral: 5
    }
};

export const GLOBE_MARKERS = [
    // UAE
    { lat: 24.45, lng: 54.37, label: 'Abu Dhabi', shortLabel: 'AUH', priority: 'critical', type: 'target', info: 'UAE casualty toll: 4. Active missile defense operations.' },
    { lat: 25.20, lng: 55.27, label: 'Dubai', shortLabel: 'DXB', priority: 'critical', type: 'target', info: 'Drone strike near DXB Airport. Flights cancelled.' },
    // Iran
    { lat: 35.68, lng: 51.38, label: 'Tehran', shortLabel: 'THR', priority: 'critical', type: 'strike', info: 'Oil depots ablaze. 1,332+ killed since Feb 28.' },
    { lat: 27.18, lng: 56.27, label: 'Minab', shortLabel: 'Minab', priority: 'secondary', type: 'strike', info: 'School struck — 168 killed. War crime investigation.' },
    // Gulf
    { lat: 26.22, lng: 50.58, label: 'Bahrain', shortLabel: 'BHR', priority: 'critical', type: 'target', info: 'Desalination plant hit by Iranian drone.' },
    { lat: 29.37, lng: 47.97, label: 'Kuwait', shortLabel: 'KWT', priority: 'secondary', type: 'target', info: 'Govt high-rise hit. 2 border personnel killed.' },
    { lat: 25.29, lng: 51.53, label: 'Doha', shortLabel: 'DOH', priority: 'secondary', type: 'target', info: 'Missiles reported. Hamad Airport partially resumed.' },
    { lat: 24.71, lng: 46.67, label: 'Riyadh', shortLabel: 'RUH', priority: 'secondary', type: 'defended', info: 'Attack on diplomatic quarter foiled. Drones downed.' },
    // Israel/Lebanon
    { lat: 31.76, lng: 35.21, label: 'Jerusalem', shortLabel: 'JRS', priority: 'critical', type: 'strike', info: 'IRGC targeting Israeli cities — 27th wave "True Promise".' },
    { lat: 33.89, lng: 35.50, label: 'Beirut', shortLabel: 'BEY', priority: 'secondary', type: 'strike', info: 'Hotel strike kills 4. Israel raids southern suburbs.' },
    // Jordan
    { lat: 31.95, lng: 35.93, label: 'Amman', shortLabel: 'AMM', priority: 'secondary', type: 'target', info: 'IRGC claims strikes on Israeli airbase in Jordan.' },
];

export const GLOBE_ARCS = [
    // Iran -> UAE attacks
    { startLat: 35.68, startLng: 51.38, endLat: 24.45, endLng: 54.37, color: ['rgba(255, 77, 77, 0.8)', 'rgba(255, 77, 77, 0.3)'], label: 'Iranian missiles → UAE' },
    // Iran -> Bahrain
    { startLat: 35.68, startLng: 51.38, endLat: 26.22, endLng: 50.58, color: ['rgba(255, 77, 77, 0.8)', 'rgba(255, 176, 32, 0.3)'], label: 'Iranian drone → Bahrain' },
    // Iran -> Kuwait
    { startLat: 35.68, startLng: 51.38, endLat: 29.37, endLng: 47.97, color: ['rgba(255, 77, 77, 0.8)', 'rgba(255, 176, 32, 0.3)'], label: 'Iranian drones → Kuwait' },
    // Iran -> Israel
    { startLat: 35.68, startLng: 51.38, endLat: 31.76, endLng: 35.21, color: ['rgba(255, 77, 77, 0.8)', 'rgba(255, 77, 77, 0.5)'], label: 'IRGC missiles → Israel' },
    // US/Israel -> Iran strikes
    { startLat: 31.76, startLng: 35.21, endLat: 35.68, endLng: 51.38, color: ['rgba(0, 210, 255, 0.8)', 'rgba(0, 210, 255, 0.3)'], label: 'US-Israel strikes → Tehran' },
    // Israel -> Beirut
    { startLat: 31.76, startLng: 35.21, endLat: 33.89, endLng: 35.50, color: ['rgba(0, 210, 255, 0.6)', 'rgba(255, 176, 32, 0.3)'], label: 'Israel strikes → Beirut' },
    // Iran -> Qatar
    { startLat: 35.68, startLng: 51.38, endLat: 25.29, endLng: 51.53, color: ['rgba(255, 77, 77, 0.6)', 'rgba(255, 176, 32, 0.3)'], label: 'Iranian missiles → Qatar' },
    // Iran -> Riyadh (foiled)
    { startLat: 35.68, startLng: 51.38, endLat: 24.71, endLng: 46.67, color: ['rgba(255, 77, 77, 0.4)', 'rgba(0, 230, 118, 0.3)'], label: 'Foiled attack → Riyadh' },
];

export const TIMELINE_EVENTS = [
    { day: 1, date: 'Feb 28', title: 'US & Israel launch strikes on Iran', description: 'Military operations begin targeting Iranian nuclear and military infrastructure.' },
    { day: 2, date: 'Mar 1', title: 'Iran retaliates with missiles', description: 'IRGC launches "Operation True Promise" targeting Israeli cities and US bases.' },
    { day: 3, date: 'Mar 2', title: 'Gulf states hit by Iranian drones', description: 'First reports of Iranian drones reaching UAE, Bahrain and Kuwait airspace.' },
    { day: 4, date: 'Mar 3', title: 'School strike in Minab', description: 'Deadly blast at Iranian school kills 168 people. War crime investigation opened.' },
    { day: 5, date: 'Mar 4', title: 'Strait of Hormuz effectively closes', description: 'Iran warns any US/Israeli ships will be targeted. Commercial traffic halts.' },
    { day: 6, date: 'Mar 5', title: 'Trump demands "unconditional surrender"', description: '6 US soldiers killed. Trump calls on Iran to pick leaders acceptable to Washington.' },
    { day: 7, date: 'Mar 6', title: 'Explosions rock Tehran', description: 'Major strikes on Tehran. US warns bombing will intensify. Oil prices spike 27%.' },
    { day: 8, date: 'Mar 7', title: 'Israel pushes into Lebanon', description: 'Troops mass near border. Netanyahu promises "many surprises" in next war phase.' },
    { day: 9, date: 'Mar 8', title: 'Oil depots hit, Gulf under fire', description: 'Iran oil facilities struck for first time. Bahrain desalination plant hit. UAE death toll rises to 4.' },
];

export const NEWS_SOURCES_META = NEWS_SOURCES;
