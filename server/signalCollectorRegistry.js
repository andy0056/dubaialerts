import { collectDubaiAirportSignals } from './signalCollectors/dubaiAirports.js';
import { collectMofaSignals } from './signalCollectors/mofa.js';
import { collectNcemaSignals } from './signalCollectors/ncema.js';
import { collectZayedAirportSignals } from './signalCollectors/zayedAirport.js';

export const SIGNAL_COLLECTOR_REGISTRY = [
    { key: 'mofa', source: 'UAE Ministry of Foreign Affairs', collect: collectMofaSignals },
    { key: 'dubaiairports', source: 'Dubai Airports', collect: collectDubaiAirportSignals },
    { key: 'zayed', source: 'Zayed International Airport', collect: collectZayedAirportSignals },
    { key: 'ncema', source: 'NCEMA', collect: collectNcemaSignals },
];
