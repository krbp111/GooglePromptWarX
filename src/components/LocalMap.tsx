import React, { useEffect, useRef } from 'react';
import L from 'leaflet';
import { Business, Mall } from '../types';

interface LocalMapProps {
  businesses: Business[];
  malls?: Mall[];
  userLocation: { lat: number; lng: number } | null;
  onSelectBusiness: (biz: Business) => void;
}

export const LocalMap: React.FC<LocalMapProps> = ({ businesses, malls = [], userLocation, onSelectBusiness }) => {
  const containerRef = useRef<HTMLDivElement | null>(null);
  const mapRef = useRef<L.Map | null>(null);
  const layerRef = useRef<L.LayerGroup | null>(null);

  useEffect(() => {
    if (!containerRef.current || mapRef.current) return;

    const center: [number, number] = userLocation
      ? [userLocation.lat, userLocation.lng]
      : [12.9756, 77.6066];

    const map = L.map(containerRef.current).setView(center, 14);
    L.tileLayer('https://{s}.tile.openstreetmap.org/{z}/{x}/{y}.png', {
      attribution: '&copy; OpenStreetMap contributors',
      maxZoom: 19,
    }).addTo(map);

    layerRef.current = L.layerGroup().addTo(map);
    mapRef.current = map;

    return () => {
      map.remove();
      mapRef.current = null;
      layerRef.current = null;
    };
  }, []);

  useEffect(() => {
    const map = mapRef.current;
    const layer = layerRef.current;
    if (!map || !layer) return;

    layer.clearLayers();

    if (userLocation) {
      map.setView([userLocation.lat, userLocation.lng], 14);
      L.circleMarker([userLocation.lat, userLocation.lng], {
        radius: 9,
        color: '#38BDF8',
        fillColor: '#0EA5E9',
        fillOpacity: 0.9,
        weight: 3,
      })
        .bindPopup('<strong>Your Location</strong>')
        .addTo(layer);
    }

    malls.forEach((mall) => {
      const marker = L.circleMarker([mall.lat, mall.lng], {
        radius: 11,
        color: '#F59E0B',
        fillColor: '#D97706',
        fillOpacity: 0.85,
        weight: 2,
      });
      marker.bindPopup(
        `<div style="color:#0f172a;font-size:12px"><strong>🏬 ${mall.name}</strong><br/>${mall.location}<br/>${mall.shops.length} registered shops</div>`
      );
      marker.addTo(layer);
    });

    businesses.forEach((b) => {
      const marker = L.circleMarker([b.lat, b.lng], {
        radius: 8,
        color: '#10B981',
        fillColor: '#059669',
        fillOpacity: 0.9,
        weight: 2,
      });
      const distText = b.distance_km !== null && b.distance_km !== undefined ? `<br/>Approx. ${b.distance_km} km away` : '';
      marker.bindPopup(
        `<div style="color:#0f172a;font-size:12px">
          <strong>${b.name}</strong><br/>
          <span>${b.category.replace('_', ' ')} • ${b.avg_rating || 'New'} ★</span>${distText}<br/>
          <span>${b.opening_hours}</span>
        </div>`
      );
      marker.on('click', () => onSelectBusiness(b));
      marker.addTo(layer);
    });
  }, [businesses, malls, userLocation]);

  return (
    <div className="rounded-2xl overflow-hidden border border-slate-800 shadow-lg bg-slate-900">
      <div ref={containerRef} className="w-full h-72 md:h-80" />
    </div>
  );
};
