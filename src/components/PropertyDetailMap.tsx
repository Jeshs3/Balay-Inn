import React, { useEffect, useRef } from 'react';
import L from 'leaflet';
import { RealtimeLandmark } from '../services/landmarkService';
import { MapPin, Navigation, RefreshCw, CheckCircle2, Compass } from 'lucide-react';

interface Props {
  propertyTitle: string;
  propertyCoords: { lat: number; lng: number };
  landmark: RealtimeLandmark | null;
  isLoading: boolean;
  onRefresh: () => void;
}

export const PropertyDetailMap: React.FC<Props> = ({
  propertyTitle,
  propertyCoords,
  landmark,
  isLoading,
  onRefresh,
}) => {
  const mapContainerRef = useRef<HTMLDivElement>(null);
  const mapInstanceRef = useRef<L.Map | null>(null);
  const markersRef = useRef<L.Layer[]>([]);

  useEffect(() => {
    if (!mapContainerRef.current) return;

    const propLat = typeof propertyCoords?.lat === 'number' && !isNaN(propertyCoords.lat) && isFinite(propertyCoords.lat)
      ? propertyCoords.lat
      : 10.3157;
    const propLng = typeof propertyCoords?.lng === 'number' && !isNaN(propertyCoords.lng) && isFinite(propertyCoords.lng)
      ? propertyCoords.lng
      : 123.8854;

    // Initialize Leaflet Map instance
    if (!mapInstanceRef.current) {
      const map = L.map(mapContainerRef.current, {
        center: [propLat, propLng],
        zoom: 15,
        zoomControl: false,
        attributionControl: false,
        scrollWheelZoom: false, // Prevent accidental scrolling while scrolling details
      });

      L.tileLayer('https://{s}.tile.openstreetmap.org/{z}/{x}/{y}.png', {
        maxZoom: 19,
      }).addTo(map);

      L.control.zoom({ position: 'bottomright' }).addTo(map);

      mapInstanceRef.current = map;
    }

    const map = mapInstanceRef.current;

    // Clear previous markers and polylines
    markersRef.current.forEach(layer => layer.remove());
    markersRef.current = [];

    // 1. PIN THE PROPERTY (GREEN RESIDENTIAL PIN)
    const propertyIcon = L.divIcon({
      className: 'custom-property-pin',
      html: `
        <div class="relative flex flex-col items-center group cursor-pointer -translate-x-1/2 -translate-y-full">
          <div class="px-2.5 py-1 bg-[#1B365D] text-white text-[11px] font-bold rounded-lg shadow-lg border border-[#5B9BD5] whitespace-nowrap flex items-center gap-1">
            <span>🏠</span>
            <span class="max-w-[140px] truncate">${propertyTitle}</span>
          </div>
          <div class="w-2.5 h-2.5 bg-[#1B365D] rotate-45 -mt-1 border-r border-b border-[#5B9BD5]"></div>
          <div class="w-2 h-2 rounded-full bg-[#4682B4] border border-white mt-0.5 shadow-sm"></div>
        </div>
      `,
      iconSize: [0, 0],
    });

    const propMarker = L.marker([propLat, propLng], { icon: propertyIcon }).addTo(map);
    propMarker.bindPopup(`<b>${propertyTitle}</b><br><span style="font-size:11px;color:#4A6B82;">Boarding House Location</span>`);
    markersRef.current.push(propMarker);

    // 2. PIN THE REAL-TIME NEAREST LANDMARK (RED/AMBER LANDMARK PIN)
    if (landmark && typeof landmark.lat === 'number' && typeof landmark.lng === 'number') {
      const landmarkIcon = L.divIcon({
        className: 'custom-landmark-pin',
        html: `
          <div class="relative flex flex-col items-center group cursor-pointer -translate-x-1/2 -translate-y-full">
            <div class="px-2.5 py-1 bg-[#DC2626] text-white text-[11px] font-bold rounded-lg shadow-lg border border-red-200 whitespace-nowrap flex items-center gap-1">
              <span>📍</span>
              <span class="max-w-[160px] truncate">${landmark.name}</span>
            </div>
            <div class="w-2.5 h-2.5 bg-[#DC2626] rotate-45 -mt-1 border-r border-b border-red-200"></div>
            <div class="w-2 h-2 rounded-full bg-red-600 border border-white mt-0.5 shadow-sm"></div>
          </div>
        `,
        iconSize: [0, 0],
      });

      const landmarkMarker = L.marker([landmark.lat, landmark.lng], { icon: landmarkIcon }).addTo(map);
      landmarkMarker.bindPopup(`
        <div style="font-size:12px;padding:2px;">
          <b style="color:#DC2626;">📍 ${landmark.name}</b>
          <div style="color:#4A6B82;font-size:11px;margin-top:2px;">
            ${landmark.categoryLabel}<br>
            <b>${landmark.distanceFormatted}</b> away (${landmark.walkingTime})
          </div>
        </div>
      `);
      markersRef.current.push(landmarkMarker);

      // 3. DRAW CONNECTING PROXIMITY LINE
      const connectingLine = L.polyline(
        [
          [propLat, propLng],
          [landmark.lat, landmark.lng],
        ],
        {
          color: '#4682B4',
          weight: 2.5,
          opacity: 0.8,
          dashArray: '6, 6',
        }
      ).addTo(map);
      markersRef.current.push(connectingLine);

      // 4. FIT BOUNDS TO SHOW BOTH PROPERTY & NEAREST LANDMARK
      const bounds = L.latLngBounds([
        [propLat, propLng],
        [landmark.lat, landmark.lng],
      ]);
      map.fitBounds(bounds, { padding: [40, 40], maxZoom: 16 });
    } else {
      map.setView([propLat, propLng], 15);
    }

    return () => {};
  }, [propertyTitle, propertyCoords, landmark]);

  // Cleanup on unmount
  useEffect(() => {
    return () => {
      if (mapInstanceRef.current) {
        mapInstanceRef.current.remove();
        mapInstanceRef.current = null;
      }
    };
  }, []);

  return (
    <div className="space-y-2.5">
      {/* Real-time Landmark Detection Summary Banner */}
      <div className="p-3 bg-[#F6F9FB] rounded-2xl border border-stone-200 text-xs flex flex-col sm:flex-row sm:items-center justify-between gap-2 shadow-2xs">
        <div className="flex items-start gap-2.5">
          <div className="p-1.5 bg-sky-100/80 text-[#4682B4] rounded-xl shrink-0 mt-0.5">
            <Compass className="w-4 h-4" />
          </div>
          <div>
            <div className="flex items-center gap-1.5 flex-wrap">
              <span className="font-bold text-stone-900">
                Nearest Landmark:
              </span>
              <span className="font-extrabold text-[#4682B4] inline-flex items-center gap-1">
                <MapPin className="w-3.5 h-3.5 text-red-500 shrink-0" />
                {landmark?.name || 'Locating nearest landmark...'}
              </span>
              <span className="text-[10px] font-semibold text-[#1B365D] bg-sky-50 px-2 py-0.5 rounded-full border border-sky-200">
                Live Map Checked
              </span>
            </div>

            {landmark && (
              <p className="text-[11px] text-stone-500 mt-0.5 flex items-center gap-2 flex-wrap">
                <span className="font-semibold text-stone-700">{landmark.distanceFormatted}</span>
                <span>•</span>
                <span>{landmark.walkingTime}</span>
                <span>•</span>
                <span>{landmark.drivingTime}</span>
                <span>•</span>
                <span className="text-stone-400">{landmark.categoryLabel}</span>
              </p>
            )}
          </div>
        </div>

        <button
          onClick={onRefresh}
          disabled={isLoading}
          className="self-start sm:self-auto px-2.5 py-1.5 rounded-xl border border-stone-200 hover:bg-stone-100 text-stone-600 text-[11px] font-medium flex items-center gap-1 transition cursor-pointer disabled:opacity-50 shrink-0"
          title="Re-run real-time map check"
        >
          <RefreshCw className={`w-3 h-3 ${isLoading ? 'animate-spin text-[#4682B4]' : ''}`} />
          <span>{isLoading ? 'Checking...' : 'Recheck Map'}</span>
        </button>
      </div>

      {/* Embedded Map Container */}
      <div className="relative w-full h-56 sm:h-64 rounded-2xl overflow-hidden border border-stone-200 shadow-xs bg-stone-100">
        <div ref={mapContainerRef} className="w-full h-full z-0" />

        {/* Map Legend Overlay */}
        <div className="absolute top-2.5 left-2.5 z-10 bg-white/95 backdrop-blur-md px-2.5 py-1.5 rounded-xl border border-stone-200 shadow-xs text-[10px] space-y-0.5 pointer-events-none">
          <div className="flex items-center gap-1.5 font-medium text-stone-700">
            <span className="w-2.5 h-2.5 rounded-full bg-[#4682B4]"></span>
            <span>Boarding House</span>
          </div>
          <div className="flex items-center gap-1.5 font-medium text-stone-700">
            <span className="w-2.5 h-2.5 rounded-full bg-[#DC2626]"></span>
            <span>Nearest Landmark</span>
          </div>
        </div>

        <div className="absolute bottom-2 left-2.5 z-10 bg-black/60 backdrop-blur-xs text-white text-[9px] px-2 py-0.5 rounded-md pointer-events-none">
          Real-time GPS proximity pinned via OpenStreetMap
        </div>
      </div>
    </div>
  );
};
