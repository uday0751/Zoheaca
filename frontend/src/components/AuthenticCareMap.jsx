import React, { useEffect, useRef } from 'react';
import L from 'leaflet';
import 'leaflet/dist/leaflet.css';

// Fix default leaflet marker icon issue in bundlers
delete L.Icon.Default.prototype._getIconUrl;
L.Icon.Default.mergeOptions({
  iconRetinaUrl: 'https://unpkg.com/leaflet@1.9.4/dist/images/marker-icon-2x.png',
  iconUrl: 'https://unpkg.com/leaflet@1.9.4/dist/images/marker-icon.png',
  shadowUrl: 'https://unpkg.com/leaflet@1.9.4/dist/images/marker-shadow.png',
});

export default function AuthenticCareMap({
  selectedCity = 'Delhi',
  activeFacilityType = 1,
  citiesData = [],
  onSelectFacility
}) {
  const mapContainerRef = useRef(null);
  const mapInstanceRef = useRef(null);
  const markersLayerRef = useRef(null);
  const circleLayerRef = useRef(null);

  // City geo center coordinates
  const CITY_COORDS = {
    Delhi: [28.6139, 77.2090],
    Mumbai: [19.0760, 72.8777],
    Bengaluru: [12.9716, 77.5946],
    Hyderabad: [17.3850, 78.4867],
    Chennai: [13.0827, 80.2707],
    Kolkata: [22.5726, 88.3639],
    Pune: [18.5204, 73.8567],
  };

  // Specific facility coordinates relative to each city
  const FACILITY_GEO = {
    'apex-delhi': [28.6280, 77.2180],
    'delhi-clinic': [28.5494, 77.2001],
    'healthplus-delhi': [28.5580, 77.2070],
    'western-mumbai': [19.0596, 72.8295],
    'citycare-mumbai': [19.1136, 72.8697],
    'metropolis-mumbai': [19.0178, 72.8178],
    'manipal-bengaluru': [12.9592, 77.6527],
    'silicon-clinic': [12.9352, 77.6245],
    'healthplus-bengaluru': [12.9719, 77.6412],
    'care-hyderabad': [17.4401, 78.3489],
    'vijaya-hyderabad': [17.4156, 78.4482],
    'apollo-chennai': [13.0569, 80.2525],
    'medall-chennai': [13.0418, 80.2341],
    'amri-kolkata': [22.5802, 88.4225],
    'suraksha-kolkata': [22.5867, 88.4682],
    'ruby-pune': [18.5308, 73.8777],
  };

  // Initialize Map
  useEffect(() => {
    if (!mapContainerRef.current || mapInstanceRef.current) return;

    const initialCoords = CITY_COORDS[selectedCity] || [28.6139, 77.2090];

    const map = L.map(mapContainerRef.current, {
      center: initialCoords,
      zoom: 12,
      zoomControl: false,
      attributionControl: false,
      scrollWheelZoom: false,
    });

    // Authentic OpenStreetMap tiles: genuine streets, roads, landmarks with zero watermark
    L.tileLayer('https://{s}.tile.openstreetmap.org/{z}/{x}/{y}.png', {
      maxZoom: 19,
      subdomains: ['a', 'b', 'c'],
      attribution: '&copy; OpenStreetMap contributors',
    }).addTo(map);

    // Zoom control in bottom-right
    L.control.zoom({ position: 'bottomright' }).addTo(map);

    markersLayerRef.current = L.layerGroup().addTo(map);
    circleLayerRef.current = L.layerGroup().addTo(map);
    mapInstanceRef.current = map;

    return () => {
      map.remove();
      mapInstanceRef.current = null;
    };
  }, []);

  // Update map center smoothly when selectedCity changes
  useEffect(() => {
    const map = mapInstanceRef.current;
    if (!map) return;

    const targetCoords = CITY_COORDS[selectedCity] || [28.6139, 77.2090];
    map.flyTo(targetCoords, 12, {
      duration: 1.2,
      easeLinearity: 0.25,
    });
  }, [selectedCity]);

  // Update facility markers & radar accuracy range circle
  useEffect(() => {
    const map = mapInstanceRef.current;
    if (!map || !markersLayerRef.current || !circleLayerRef.current) return;

    markersLayerRef.current.clearLayers();
    circleLayerRef.current.clearLayers();

    const currentCityData = citiesData.find(
      (c) => c.name.toLowerCase() === selectedCity.toLowerCase()
    ) || citiesData[0];

    const cityCoords = CITY_COORDS[selectedCity] || [28.6139, 77.2090];

    // Add pulsing clinical search radius circle around active city
    const radiusCircle = L.circle(cityCoords, {
      radius: 4500, // 4.5 km radius
      color: '#0FA87A',
      weight: 1.5,
      opacity: 0.8,
      fillColor: '#0FA87A',
      fillOpacity: 0.08,
      dashArray: '6, 8',
    });
    radiusCircle.addTo(circleLayerRef.current);

    if (!currentCityData || !currentCityData.facilities) return;

    // Filter facilities based on activeFacilityType (1: Hospital, 2: Clinic, 3: Lab)
    const targetType = activeFacilityType === 1 ? 'hospital' : activeFacilityType === 2 ? 'clinic' : 'lab';

    currentCityData.facilities.forEach((fac, idx) => {
      const isHighlighted = fac.type === targetType;
      const baseCoords = FACILITY_GEO[fac.id] || [
        cityCoords[0] + (idx === 0 ? 0.015 : idx === 1 ? -0.012 : 0.008),
        cityCoords[1] + (idx === 0 ? 0.018 : idx === 1 ? -0.015 : -0.019),
      ];

      // Custom high-tech HTML/SVG Marker with pulse animation
      const iconHtml = `
        <div class="relative flex items-center justify-center cursor-pointer group">
          ${isHighlighted ? '<span class="absolute -inset-2.5 rounded-full bg-[#0FA87A]/35 animate-ping pointer-events-none"></span>' : ''}
          <div class="w-10 h-10 rounded-full flex items-center justify-center shadow-lg transition-transform duration-300 ${
            isHighlighted
              ? 'bg-[#0FA87A] text-white ring-4 ring-emerald-300 scale-110 shadow-emerald-700/40'
              : 'bg-white text-[#0FA87A] border-2 border-[#0FA87A] hover:scale-105'
          }">
            <svg class="w-5 h-5" fill="none" stroke="currentColor" viewBox="0 0 24 24" stroke-width="2.5">
              ${
                fac.type === 'hospital'
                  ? '<path stroke-linecap="round" stroke-linejoin="round" d="M19 21V5a2 2 0 00-2-2H7a2 2 0 00-2 2v16m14 0h2m-2 0h-5m-9 0H3m2 0h5M9 7h1m-1 4h1m4-4h1m-1 4h1m-5 10v-5a1 1 0 011-1h2a1 1 0 011 1v5m-4 0h4" />'
                  : fac.type === 'clinic'
                  ? '<path stroke-linecap="round" stroke-linejoin="round" d="M4.5 12a7.5 7.5 0 0015 0m-15 0a7.5 7.5 0 1115 0m-15 0H3m16.5 0H21m-1.5 0H12m-8.485 3.515l-.707.707m17.678 0l-.707-.707M6.343 6.343l-.707-.707m12.728 0l-.707.707" />'
                  : '<path stroke-linecap="round" stroke-linejoin="round" d="M19.428 15.428a2 2 0 00-1.022-.547l-2.387-.477a6 6 0 00-3.86.517l-.318.158a6 6 0 01-3.86.517L6.05 15.21a2 2 0 00-1.806.547M8 4h8l-1 1v5.172a2 2 0 00.586 1.414l5 5c1.26 1.26.367 3.414-1.415 3.414H4.828c-1.782 0-2.674-2.154-1.414-3.414l5-5A2 2 0 009 10.172V5L8 4z" />'
              }
            </svg>
          </div>
          <div class="absolute -bottom-8 left-1/2 -translate-x-1/2 px-2.5 py-1 rounded-lg bg-white/95 backdrop-blur-xs border border-slate-200/90 text-[11px] font-bold text-slate-800 whitespace-nowrap shadow-md pointer-events-none flex items-center gap-1">
            <span class="w-1.5 h-1.5 rounded-full ${isHighlighted ? 'bg-[#0FA87A]' : 'bg-slate-400'}"></span>
            <span>${fac.name.split(' ')[0]}</span>
          </div>
        </div>
      `;

      const customIcon = L.divIcon({
        html: iconHtml,
        className: 'custom-facility-pin',
        iconSize: [40, 40],
        iconAnchor: [20, 20],
      });

      const marker = L.marker(baseCoords, { icon: customIcon });

      const popupContent = `
        <div style="font-family: inherit; min-width: 230px; padding: 4px;">
          <div style="display: flex; align-items: center; justify-content: space-between; gap: 8px; margin-bottom: 6px;">
            <span style="font-size: 10px; font-weight: 800; color: #0FA87A; text-transform: uppercase;">${fac.typeName || 'Verified Facility'}</span>
            <span style="font-size: 10px; background: #ecfdf5; color: #047857; padding: 2px 6px; border-radius: 4px; font-weight: 700;">${fac.status || 'Active'}</span>
          </div>
          <h4 style="margin: 0 0 4px 0; font-size: 14px; font-weight: 800; color: #0B2854; line-height: 1.3;">${fac.name}</h4>
          <p style="margin: 0 0 8px 0; font-size: 11px; color: #64748b;">${fac.address}</p>
          <div style="display: flex; align-items: center; justify-content: space-between; font-size: 11px; border-top: 1px solid #f1f5f9; padding-top: 6px;">
            <span style="font-weight: 700; color: #0FA87A;">★ ${fac.rating} (${fac.reviewsCount} reviews)</span>
            ${fac.icuBeds > 0 ? `<span style="font-weight: 700; color: #0369a1;">${fac.icuBeds} ICU Beds</span>` : ''}
          </div>
        </div>
      `;

      marker.bindPopup(popupContent, {
        closeButton: true,
        className: 'custom-leaflet-popup',
      });

      marker.on('click', () => {
        if (onSelectFacility) onSelectFacility(fac);
      });

      marker.addTo(markersLayerRef.current);
    });
  }, [selectedCity, activeFacilityType, citiesData]);

  return (
    <div className="relative w-full h-full min-h-[460px] sm:min-h-[520px] rounded-[24px] overflow-hidden">
      <div ref={mapContainerRef} className="w-full h-full z-10" />
    </div>
  );
}
