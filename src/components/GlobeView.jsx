import React, { useEffect, useMemo, useRef, useState } from 'react';
import Globe from 'react-globe.gl';

const MARKER_COLORS = {
    strike: '#ff4d4d',
    target: '#ffb020',
    defended: '#00e676',
};

// High-fidelity assets
const GLOBE_IMAGE = "/globe/earth-night.jpg";
const BUMP_IMAGE = "/globe/earth-topology.png";

function getArcColors(arc) {
    const fallback = ['#ff4d4d', '#ffb020'];

    if (Array.isArray(arc.color)) {
        return arc.color.map((color, index) => (typeof color === 'string' ? color : fallback[index] || fallback[1]));
    }

    if (typeof arc.color === 'string') {
        return [arc.color, arc.color];
    }

    return fallback;
}

export default function GlobeView({ data }) {
    const globeRef = useRef();
    const [dimensions, setDimensions] = useState({
        width: window.innerWidth,
        height: window.innerHeight,
    });
    const [povAltitude, setPovAltitude] = useState(2.05);
    const [hoveredMarker, setHoveredMarker] = useState(null);

    useEffect(() => {
        const handleResize = () => {
            setDimensions({ width: window.innerWidth, height: window.innerHeight });
        };
        window.addEventListener('resize', handleResize);
        return () => window.removeEventListener('resize', handleResize);
    }, []);

    useEffect(() => {
        if (globeRef.current) {
            globeRef.current.pointOfView({ lat: 26.0, lng: 52.0, altitude: 2.05 }, 1000);

            const controls = globeRef.current.controls();
            if (controls) {
                controls.autoRotate = false;
                controls.enableRotate = true;
                controls.enableZoom = true;
                controls.enablePan = false;
                controls.enableDamping = true;
                controls.dampingFactor = 0.08;
                controls.rotateSpeed = 0.9;
                controls.zoomSpeed = 1.6;
                controls.minDistance = 82;
                controls.maxDistance = 360;
                controls.update();
            }

            const material = globeRef.current.globeMaterial?.();
            if (material) {
                material.bumpScale = 3.8;
                material.shininess = 12;
            }
        }
    }, [data]);

    if (!data || !data.markers || !data.arcs) return null;

    const visibleLabels = useMemo(() => {
        return data.markers.filter((marker) => {
            if (marker.priority === 'critical') {
                return true;
            }

            if (povAltitude > 1.7) {
                return false;
            }

            if (povAltitude > 1.15) {
                return hoveredMarker?.label === marker.label;
            }

            return true;
        });
    }, [data.markers, hoveredMarker, povAltitude]);

    const criticalMarkers = useMemo(
        () => data.markers.filter((marker) => marker.priority === 'critical'),
        [data.markers]
    );

    return (
        <Globe
            ref={globeRef}
            width={dimensions.width}
            height={dimensions.height}
            rendererConfig={{ antialias: true, alpha: true, powerPreference: 'high-performance' }}
            globeImageUrl={GLOBE_IMAGE}
            bumpImageUrl={BUMP_IMAGE}
            backgroundImageUrl="/globe/night-sky.png"
            backgroundColor="rgba(0,0,0,0)"
            enablePointerInteraction={true}

            // Atmosphere for depth and premium feel
            showAtmosphere={true}
            atmosphereColor="#3aa0ff"
            atmosphereAltitude={0.18}

            // Arcs - attack trajectories (Strategic layer)
            arcsData={data.arcs}
            arcColor={getArcColors}
            arcDashLength={0.4}
            arcDashGap={1}
            arcDashAnimateTime={2000}
            arcStroke={0.5}
            arcAltitudeAutoScale={0.5}

            // Points - Integrated WebGL Markers (Tactical layer)
            // Native points ensure no DOM blocking for zoom/drag
            pointsData={data.markers}
            pointAltitude={0.06}
            pointRadius={d => (d.priority === 'critical' ? 0.55 : 0.32)}
            pointColor={d => MARKER_COLORS[d.type] || '#ffffff'}
            pointResolution={14}
            onPointHover={(point) => setHoveredMarker(point)}
            pointLabel={d => `
                <div style="font-family:Inter, sans-serif; font-size:12px; background:rgba(10,15,25,0.95); padding:10px 14px; border-radius:10px; border:1px solid rgba(255,255,255,0.15); box-shadow: 0 4px 20px rgba(0,0,0,0.5);">
                    <div style="margin-bottom:4px; display:flex; align-items:center; gap:8px;">
                        <span style="width:8px; height:8px; border-radius:50%; background:${MARKER_COLORS[d.type]}; box-shadow: 0 0 8px ${MARKER_COLORS[d.type]};"></span>
                        <strong style="color:#fff; text-transform:uppercase; letter-spacing:0.5px;">${d.label}</strong>
                    </div>
                    <div style="color:#94a3b8; font-size:11px; line-height:1.4;">${d.info}</div>
                </div>
            `}

            labelsData={visibleLabels}
            labelLat={d => d.lat}
            labelLng={d => d.lng}
            labelText={d => (povAltitude > 1.6 ? d.shortLabel || d.label : d.label)}
            labelSize={d => (d.priority === 'critical' ? 1.18 : 0.78)}
            labelDotRadius={d => (d.priority === 'critical' ? 0.42 : 0.24)}
            labelColor={d => MARKER_COLORS[d.type] || '#ffffff'}
            labelResolution={3}
            labelAltitude={d => (d.priority === 'critical' ? 0.02 : 0.012)}
            labelsTransitionDuration={200}
            ringsData={criticalMarkers}
            ringLat={d => d.lat}
            ringLng={d => d.lng}
            ringColor={d => MARKER_COLORS[d.type] || '#ffffff'}
            ringMaxRadius={3.8}
            ringPropagationSpeed={2.6}
            ringRepeatPeriod={1400}
            onZoom={({ altitude }) => setPovAltitude(altitude)}
        />
    );
}
