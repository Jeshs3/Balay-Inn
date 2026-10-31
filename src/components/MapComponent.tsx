import React, { useEffect, useRef, useState } from 'react';
import L from 'leaflet';
import { BoardingHouseListing, Coordinates } from '../types';
import { findNearestLandmarkRealtime, RealtimeLandmark } from '../services/landmarkService';
import { MapPin } from 'lucide-react';

interface Props {
  listings: BoardingHouseListing[];
  center: Coordinates;
  zoom?: number;
  locationName?: string;
  onSelectListing?: (listing: BoardingHouseListing) => void;
  onMapClick?: (coords: Coordinates) => void;
  selectedListingId?: string | null;
  heightClass?: string;
}

export const MapComponent: React.FC<Props> = ({
  listings,
  center,
  zoom = 14,
  locationName,
  onSelectListing,
  onMapClick,
  selectedListingId,
  heightClass = 'h-64 sm:h-80',
}) => {
  const mapContainerRef = useRef<HTMLDivElement>(null);
  const mapInstanceRef = useRef<L.Map | null>(null);
  const markersRef = useRef<L.Marker[]>([]);
  const landmarkLayersRef = useRef<L.Layer[]>([]);
  const [pinnedLandmark, setPinnedLandmark] = useState<RealtimeLandmark | null>(null);

  // Check landmark in real time whenever selectedListingId changes
  useEffect(() => {
    if (!selectedListingId) {
      setPinnedLandmark(null);
      return;
    }
    const selected = listings.find(l => l.id === selectedListingId);
    if (selected && typeof selected.latitude === 'number' && typeof selected.longitude === 'number') {
      findNearestLandmarkRealtime(selected.latitude, selected.longitude, selected.nearbyLandmark)
        .then(result => setPinnedLandmark(result))
        .catch(err => console.warn('Landmark check notice:', err));
    }
  }, [selectedListingId, listings]);

  useEffect(() => {
    if (!mapContainerRef.current) return;

    // Guaranteed safe coordinates (Cebu City center fallback if NaN or undefined)
    const safeLat = typeof center?.lat === 'number' && !isNaN(center.lat) && isFinite(center.lat)
      ? center.lat
      : 10.3157;
    const safeLng = typeof center?.lng === 'number' && !isNaN(center.lng) && isFinite(center.lng)
      ? center.lng
      : 123.8854;

    // Initialize map
    if (!mapInstanceRef.current) {
      const map = L.map(mapContainerRef.current, {
        center: [safeLat, safeLng],
        zoom: zoom,
        zoomControl: false,
        attributionControl: false,
      });

      L.tileLayer('https://{s}.tile.openstreetmap.org/{z}/{x}/{y}.png', {
        maxZoom: 19,
      }).addTo(map);

      // Add zoom control at bottom-right
      L.control.zoom({ position: 'bottomright' }).addTo(map);

      // Real-time map click with validity check & live landmark lookup
      map.on('click', (e: L.LeafletMouseEvent) => {
        if (e?.latlng) {
          const clickedLat = Number(e.latlng.lat);
          const clickedLng = Number(e.latlng.lng);
          if (!isNaN(clickedLat) && !isNaN(clickedLng) && isFinite(clickedLat) && isFinite(clickedLng)) {
            findNearestLandmarkRealtime(clickedLat, clickedLng)
              .then(result => setPinnedLandmark(result))
              .catch(() => {});
            if (onMapClick) {
              onMapClick({ lat: clickedLat, lng: clickedLng });
            }
          }
        }
      });

      mapInstanceRef.current = map;
    } else {
      // Real-time smooth animation when location changes across Visayas
      mapInstanceRef.current.flyTo([safeLat, safeLng], zoom, {
        duration: 1.2,
      });
    }

    const map = mapInstanceRef.current;

    // Clear existing markers
    markersRef.current.forEach(marker => marker.remove());
    markersRef.current = [];

    // Add Center / User Pin
    const centerIcon = L.divIcon({
      className: 'custom-center-pin',
      html: `
        <div class="relative flex items-center justify-center">
          <div class="w-8 h-8 rounded-full bg-[#4682B4]/25 animate-ping absolute"></div>
          <div class="w-4 h-4 rounded-full bg-[#4682B4] border-2 border-white shadow-md flex items-center justify-center">
            <div class="w-1.5 h-1.5 bg-white rounded-full"></div>
          </div>
        </div>
      `,
      iconSize: [24, 24],
      iconAnchor: [12, 12],
    });
    const centerMarker = L.marker([safeLat, safeLng], { icon: centerIcon }).addTo(map);
    markersRef.current.push(centerMarker);

    // Add Listing Pins with strict NaN validation
    listings.forEach(listing => {
      const itemLat = Number(listing.latitude);
      const itemLng = Number(listing.longitude);

      // Guard: strictly ignore any item with NaN or infinite coordinates
      if (isNaN(itemLat) || isNaN(itemLng) || !isFinite(itemLat) || !isFinite(itemLng)) {
        return;
      }

      const isSelected = selectedListingId === listing.id;
      const isApproved = listing.status === 'approved';

      const rentFormatted = typeof listing.minMonthlyRent === 'number' && !isNaN(listing.minMonthlyRent)
        ? listing.minMonthlyRent.toLocaleString()
        : '0';

      const pinIcon = L.divIcon({
        className: 'custom-listing-pin',
        html: `
          <div class="transition-transform duration-200 transform hover:scale-110 ${isSelected ? 'scale-110 z-30' : 'z-10'}">
            <div class="flex items-center gap-1 px-2.5 py-1 rounded-full shadow-lg border-2 ${
              isSelected 
                ? 'bg-[#1B365D] text-white border-[#5B9BD5]' 
                : isApproved
                ? 'bg-[#1B365D] text-[#F6F9FB] border-[#EAF2F8]'
                : 'bg-[#64748B] text-white border-[#CBD5E1]'
            } font-bold text-xs whitespace-nowrap">
              <span>₱${rentFormatted}</span>
              <span class="text-[9px] font-normal opacity-80">/mo</span>
            </div>
            <div class="w-2 h-2 bg-[#1B365D] rotate-45 mx-auto -mt-1 shadow-xs"></div>
          </div>
        `,
        iconSize: [80, 32],
        iconAnchor: [40, 32],
      });

      const marker = L.marker([itemLat, itemLng], { icon: pinIcon }).addTo(map);

      marker.on('click', () => {
        // Automatically check nearest landmark in real time on pin click
        findNearestLandmarkRealtime(itemLat, itemLng, listing.nearbyLandmark)
          .then(result => setPinnedLandmark(result))
          .catch(() => {});

        if (onSelectListing) {
          onSelectListing(listing);
        }
      });

      markersRef.current.push(marker);
    });

    return () => {};
  }, [listings, center, zoom, selectedListingId, onSelectListing, onMapClick]);

  // Render Real-Time Landmark Pin on the map
  useEffect(() => {
    if (!mapInstanceRef.current) return;
    const map = mapInstanceRef.current;

    // Clear previous landmark layers
    landmarkLayersRef.current.forEach(layer => layer.remove());
    landmarkLayersRef.current = [];

    if (pinnedLandmark && typeof pinnedLandmark.lat === 'number' && typeof pinnedLandmark.lng === 'number') {
      const landmarkIcon = L.divIcon({
        className: 'custom-landmark-pin',
        html: `
          <div class="relative flex flex-col items-center group cursor-pointer -translate-x-1/2 -translate-y-full">
            <div class="px-2.5 py-1 bg-[#DC2626] text-white text-[10px] font-bold rounded-lg shadow-lg border border-red-200 whitespace-nowrap flex items-center gap-1">
              <span>📍</span>
              <span class="max-w-[130px] truncate">${pinnedLandmark.name}</span>
            </div>
            <div class="w-2 h-2 bg-[#DC2626] rotate-45 -mt-1 shadow-xs"></div>
            <div class="w-1.5 h-1.5 rounded-full bg-red-600 mt-0.5"></div>
          </div>
        `,
        iconSize: [0, 0],
      });

      const landmarkMarker = L.marker([pinnedLandmark.lat, pinnedLandmark.lng], { icon: landmarkIcon }).addTo(map);
      landmarkMarker.bindPopup(`
        <div style="font-size:11px;">
          <b style="color:#DC2626;">📍 Nearest Landmark: ${pinnedLandmark.name}</b><br>
          <span>${pinnedLandmark.categoryLabel}</span><br>
          <b>${pinnedLandmark.distanceFormatted}</b> away (${pinnedLandmark.walkingTime})
        </div>
      `);
      landmarkLayersRef.current.push(landmarkMarker);

      // If a listing is selected, draw connecting line
      const selected = listings.find(l => l.id === selectedListingId);
      if (selected && typeof selected.latitude === 'number' && typeof selected.longitude === 'number') {
        const line = L.polyline(
          [
            [selected.latitude, selected.longitude],
            [pinnedLandmark.lat, pinnedLandmark.lng],
          ],
          {
            color: '#DC2626',
            weight: 2,
            opacity: 0.7,
            dashArray: '5, 5',
          }
        ).addTo(map);
        landmarkLayersRef.current.push(line);
      }
    }
  }, [pinnedLandmark, selectedListingId, listings]);

  // Clean up completely when component unmounts
  useEffect(() => {
    return () => {
      if (mapInstanceRef.current) {
        mapInstanceRef.current.remove();
        mapInstanceRef.current = null;
      }
    };
  }, []);

  return (
    <div className={`relative w-full ${heightClass} rounded-3xl overflow-hidden border border-[#CFDEEA] shadow-xs`}>
      <div ref={mapContainerRef} className="w-full h-full z-0" />
      
      {/* Live Map Transparency Badge */}
      <div className="absolute top-3 left-3 z-10 bg-white/95 backdrop-blur-md px-3 py-1 rounded-full border border-[#CFDEEA] shadow-xs text-[10px] font-semibold text-[#1B365D] flex items-center gap-1.5 pointer-events-none">
        <span className="w-2 h-2 rounded-full bg-[#4682B4] animate-pulse"></span>
        <span>Map: {locationName || 'Live Visayas Area'}</span>
      </div>

      {/* Real-time Landmark Detection Pill on Map */}
      {pinnedLandmark && (
        <div className="absolute top-3 right-3 z-10 bg-white/95 backdrop-blur-md px-3 py-1 rounded-full border border-red-200 shadow-xs text-[10px] font-bold text-red-700 flex items-center gap-1.5 animate-in fade-in">
          <MapPin className="w-3.5 h-3.5 text-red-600 shrink-0" />
          <span className="max-w-[160px] sm:max-w-[220px] truncate">
            Nearest: {pinnedLandmark.name} ({pinnedLandmark.distanceFormatted})
          </span>
        </div>
      )}

      <div className="absolute bottom-3 left-3 z-10 bg-white/90 backdrop-blur-md px-2.5 py-0.5 rounded-md border border-[#CFDEEA] shadow-xs text-[9px] text-[#4A6B82] pointer-events-none">
        Click anywhere on map to reposition &amp; check nearest landmark
      </div>
    </div>
  );
};

