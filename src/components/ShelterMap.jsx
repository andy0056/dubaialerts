import React, { useEffect, useState } from 'react';
import { MapContainer, TileLayer, Marker, Popup } from 'react-leaflet';
import L from 'leaflet';
import 'leaflet/dist/leaflet.css';
import { useLanguage } from '../context/LanguageContext';

import markerIcon from 'leaflet/dist/images/marker-icon.png';
import markerIcon2x from 'leaflet/dist/images/marker-icon-2x.png';
import markerShadow from 'leaflet/dist/images/marker-shadow.png';

// Fix for default Leaflet markers in React
delete L.Icon.Default.prototype._getIconUrl;
L.Icon.Default.mergeOptions({
    iconRetinaUrl: markerIcon2x,
    iconUrl: markerIcon,
    shadowUrl: markerShadow,
});

// Custom Icons for Shelters
const openIcon = new L.Icon({
    iconUrl: 'https://raw.githubusercontent.com/pointhi/leaflet-color-markers/master/img/marker-icon-green.png',
    shadowUrl: 'https://cdnjs.cloudflare.com/ajax/libs/leaflet/0.7.7/images/marker-shadow.png',
    iconSize: [25, 41],
    iconAnchor: [12, 41],
    popupAnchor: [1, -34],
    shadowSize: [41, 41]
});

const fullIcon = new L.Icon({
    iconUrl: 'https://raw.githubusercontent.com/pointhi/leaflet-color-markers/master/img/marker-icon-orange.png',
    shadowUrl: 'https://cdnjs.cloudflare.com/ajax/libs/leaflet/0.7.7/images/marker-shadow.png',
    iconSize: [25, 41],
    iconAnchor: [12, 41],
    popupAnchor: [1, -34],
    shadowSize: [41, 41]
});

export default function ShelterMap({ data }) {
    const { t } = useLanguage();
    // Default center roughly between Dubai and Abu Dhabi
    const center = [24.8, 54.8];

    if (!data || data.length === 0) return null;

    return (
        <div style={{ position: 'absolute', top: 0, left: 0, width: '100%', height: '100%', zIndex: 0 }}>
            {/* 
        We use CartoDB Dark Matter tile layer to match the dashboard's dark theme
        without needing any API keys.
      */}
            <MapContainer
                center={center}
                zoom={9}
                style={{ width: '100%', height: '100%', background: '#050505' }}
                zoomControl={false}
            >
                <TileLayer
                    attribution='&copy; <a href="https://www.openstreetmap.org/copyright">OpenStreetMap</a> contributors &copy; <a href="https://carto.com/attributions">CARTO</a>'
                    url="https://{s}.basemaps.cartocdn.com/dark_all/{z}/{x}/{y}{r}.png"
                />

                {data.map(shelter => {
                    const isFull = shelter.status === 'At Capacity';
                    return (
                        <Marker
                            key={shelter.id}
                            position={[shelter.lat, shelter.lng]}
                            icon={isFull ? fullIcon : openIcon}
                        >
                            <Popup className="shelter-popup">
                                <strong>{shelter.name}</strong><br />
                                <span style={{ color: 'var(--text-secondary)', fontSize: '0.8rem' }}>{shelter.type}</span>
                                <hr style={{ borderColor: 'var(--border)', margin: '8px 0' }} />
                                <div style={{ fontSize: '0.85rem' }}>
                                    <span style={{ color: isFull ? 'var(--warning)' : 'var(--success)' }}>
                                        ● {isFull ? t('map.status.full') : t('map.status.open')}
                                    </span><br />
                                    {t('map.capacity')}: {shelter.capacity.toLocaleString()}<br />
                                    {t('map.contact')}: <strong>{shelter.contact}</strong>
                                </div>
                            </Popup>
                        </Marker>
                    );
                })}
            </MapContainer>
        </div>
    );
}
