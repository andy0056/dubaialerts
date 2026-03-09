// UAE Civil Defense Shelters & Safe Zones
export const SHELTER_DATA = [
    // Dubai Focus
    { id: 's1', name: "Dubai World Trade Centre Safe Zone", type: 'Mega Shelter', lat: 25.2263, lng: 55.2887, capacity: 15000, status: 'Open', contact: '800-999' },
    { id: 's2', name: "Expo City Underground Complex", type: 'Civil Defense Bunker', lat: 24.9644, lng: 55.1481, capacity: 25000, status: 'Open', contact: '800-999' },
    { id: 's3', name: "Rashidiya Medical Triage", type: 'Medical Safe Zone', lat: 25.2307, lng: 55.3857, capacity: 1200, status: 'At Capacity', contact: '998' },
    { id: 's4', name: "Al Barsha Civilian Assembly", type: 'Assembly Point', lat: 25.1065, lng: 55.2081, capacity: 5000, status: 'Open', contact: '800-999' },
    { id: 's5', name: "Jumeirah Village Circle (JVC) District Shelter", type: 'District Shelter', lat: 25.0601, lng: 55.2057, capacity: 3000, status: 'Open', contact: '800-999' },
    // Abu Dhabi Focus
    { id: 's6', name: "ADNEC Emergency Center", type: 'Mega Shelter', lat: 24.4189, lng: 54.4344, capacity: 20000, status: 'Open', contact: '800-999' },
    { id: 's7', name: "Yas Island Assembly Point", type: 'Assembly Point', lat: 24.4820, lng: 54.6072, capacity: 8000, status: 'Open', contact: '800-999' },
    { id: 's8', name: "Zayed Sports City Bunker", type: 'Civil Defense Bunker', lat: 24.4170, lng: 54.4550, capacity: 12000, status: 'Open', contact: '800-999' },
];

export const EMBASSY_DATA = {
    airports: [
        { code: 'DXB', name: 'Dubai International', status: 'Restricted Ops', note: 'Charter & Evac only', priority: 'high' },
        { code: 'AUH', name: 'Zayed International', status: 'Military Ops', note: 'Civilian flights suspended', priority: 'critical' },
    ],
    embassies: [
        { country: 'United Kingdom', flag: '🇬🇧', status: 'Active Evac', charterFlights: 4, nextFlight: '14:00', hotline: '+44 20 7008 5000', location: 'Dubai & Abu Dhabi' },
        { country: 'India', flag: '🇮🇳', status: 'Standby Evac', charterFlights: 0, nextFlight: 'TBD', hotline: '+971 50 429 2001', location: 'Dubai (Al Seef)' },
        { country: 'Philippines', flag: '🇵🇭', status: 'Active Evac', charterFlights: 2, nextFlight: '18:30', hotline: '+971 56 417 7558', location: 'Dubai (Al Qusais)' },
        { country: 'United States', flag: '🇺🇸', status: 'Advisory: Shelter', charterFlights: 0, nextFlight: 'None', hotline: '+971 4 311 6000', location: 'Abu Dhabi HQ' },
    ]
};
