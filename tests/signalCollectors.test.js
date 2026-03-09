import { describe, expect, it } from 'vitest';
import { parseDubaiAirportSignals } from '../server/signalCollectors/dubaiAirports.js';
import { parseMofaSignals } from '../server/signalCollectors/mofa.js';
import { parseNcemaSignals } from '../server/signalCollectors/ncema.js';
import { parseZayedAirportSignals } from '../server/signalCollectors/zayedAirport.js';

describe('signal collectors', () => {
    it('parses MoFA advisory cards into official signals', () => {
        const html = `
            <main>
                <article>
                    <a href="/en/mediahub/news/travel-advisory">
                        <h3>Travel advisory for UAE citizens during regional airspace restrictions</h3>
                        <p>Citizens are advised to monitor airline and airport updates.</p>
                        <time>2026-03-08T12:00:00Z</time>
                    </a>
                </article>
            </main>
        `;

        const result = parseMofaSignals(html, '2026-03-08T12:05:00Z');

        expect(result.usable).toBe(true);
        expect(result.signals[0].kind).toBe('official');
        expect(result.signals[0].source).toBe('UAE Ministry of Foreign Affairs');
    });

    it('parses Dubai Airports notices into transport signals', () => {
        const html = `
            <section class="alert-banner">
                <a href="/travel-alerts/dxb-operations">
                    <h2>Dubai Airport operations restricted while airlines verify schedules</h2>
                    <p>Passengers should confirm directly with airlines before travelling.</p>
                    <time>2026-03-08T12:00:00Z</time>
                </a>
            </section>
        `;

        const result = parseDubaiAirportSignals(html, '2026-03-08T12:05:00Z');

        expect(result.usable).toBe(true);
        expect(result.signals[0].id).toBe('airport_ops_dxb');
        expect(result.signals[0].kind).toBe('transport');
        expect(result.signals[0].value).toBe('restricted');
    });

    it('parses Zayed travel alerts into AUH transport signals', () => {
        const html = `
            <article class="travel-alert-card">
                <a href="/en/travel-alerts/auh-update">
                    <h3>Zayed International Airport advises passengers to expect delays</h3>
                    <p>Check flight status before leaving for the terminal.</p>
                    <time>2026-03-08T12:00:00Z</time>
                </a>
            </article>
        `;

        const result = parseZayedAirportSignals(html, '2026-03-08T12:05:00Z');

        expect(result.usable).toBe(true);
        expect(result.signals[0].id).toBe('airport_ops_auh');
        expect(result.signals[0].value).toBe('delayed');
    });

    it('parses NCEMA alerts into safety signals', () => {
        const html = `
            <div class="warning-banner">
                <a href="/en/news/weather-alert">
                    <h3>Weather warning: residents advised to avoid unnecessary travel</h3>
                    <p>NCEMA and local authorities urge caution during severe conditions.</p>
                    <time>2026-03-08T12:00:00Z</time>
                </a>
            </div>
        `;

        const result = parseNcemaSignals(html, '2026-03-08T12:05:00Z');

        expect(result.usable).toBe(true);
        expect(result.signals[0].kind).toBe('weather');
        expect(result.signals[0].source).toBe('NCEMA');
    });
});
