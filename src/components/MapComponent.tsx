import React, { useEffect, useRef } from 'react';
import L from 'leaflet';
import { BoardingHouseListing, Coordinates } from '../types';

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

  useEffect(() => {
    if (!mapContainerRef.current) return;

    // Initialize map
    if (!mapInstanceRef.current) {
      const map = L.map(mapContainerRef.current, {
        center: [center.lat, center.lng],
        zoom: zoom,
        zoomControl: false,
        attributionControl: false,
      });

      L.tileLayer('https://{s}.tile.openstreetmap.org/{z}/{x}/{y}.png', {
        maxZoom: 19,
      }).addTo(map);

      // Add zoom control at bottom-right
      L.control.zoom({ position: 'bottomright' }).addTo(map);

      // Real-time map click
      map.on('click', (e: L.LeafletMouseEvent) => {
        if (onMapClick) {
          onMapClick({ lat: e.latlng.lat, lng: e.latlng.lng });
        }
      });

      mapInstanceRef.current = map;
    } else {
      // Real-time smooth animation when location changes across Visayas
      mapInstanceRef.current.flyTo([center.lat, center.lng], zoom, {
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
          <div class="w-8 h-8 rounded-full bg-[#15803D]/25 animate-ping absolute"></div>
          <div class="w-4 h-4 rounded-full bg-[#15803D] border-2 border-white shadow-md flex items-center justify-center">
            <div class="w-1.5 h-1.5 bg-white rounded-full"></div>
          </div>
        </div>
      `,
      iconSize: [24, 24],
      iconAnchor: [12, 12],
    });
    const centerMarker = L.marker([center.lat, center.lng], { icon: centerIcon }).addTo(map);
    markersRef.current.push(centerMarker);

    // Add Listing Pins
    listings.forEach(listing => {
      const isSelected = selectedListingId === listing.id;
      const isApproved = listing.status === 'approved';

      const pinIcon = L.divIcon({
        className: 'custom-listing-pin',
        html: `
          <div class="transition-transform duration-200 transform hover:scale-110 ${isSelected ? 'scale-110 z-30' : 'z-10'}">
            <div class="flex items-center gap-1 px-2.5 py-1 rounded-full shadow-lg border-2 ${
              isSelected 
                ? 'bg-[#143823] text-white border-[#22C55E]' 
                : isApproved
                ? 'bg-[#143823] text-[#FAF9F5] border-[#E8F0EC]'
                : 'bg-[#64748B] text-white border-[#CBD5E1]'
            } font-bold text-xs whitespace-nowrap">
              <span>₱${listing.minMonthlyRent.toLocaleString()}</span>
              <span class="text-[9px] font-normal opacity-80">/mo</span>
            </div>
            <div class="w-2 h-2 bg-[#143823] rotate-45 mx-auto -mt-1 shadow-xs"></div>
          </div>
        `,
        iconSize: [80, 32],
        iconAnchor: [40, 32],
      });

      const marker = L.marker([listing.latitude, listing.longitude], { icon: pinIcon }).addTo(map);

      marker.on('click', () => {
        if (onSelectListing) {
          onSelectListing(listing);
        }
      });

      markersRef.current.push(marker);
    });

    return () => {};
  }, [listings, center, zoom, selectedListingId, onSelectListing, onMapClick]);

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
    <div className={`relative w-full ${heightClass} rounded-3xl overflow-hidden border border-[#D2E3D8] shadow-xs`}>
      <div ref={mapContainerRef} className="w-full h-full z-0" />
      
      {/* Live Map Transparency Badge */}
      <div className="absolute top-3 left-3 z-10 bg-white/95 backdrop-blur-md px-3 py-1 rounded-full border border-[#D2E3D8] shadow-xs text-[10px] font-semibold text-[#143823] flex items-center gap-1.5 pointer-events-none">
        <span className="w-2 h-2 rounded-full bg-[#15803D] animate-pulse"></span>
        <span>Map: {locationName || 'Live Visayas Area'}</span>
      </div>

      <div className="absolute bottom-3 left-3 z-10 bg-white/90 backdrop-blur-md px-2.5 py-0.5 rounded-md border border-[#D2E3D8] shadow-xs text-[9px] text-[#4D6655] pointer-events-none">
        Click anywhere on map to reposition search
      </div>
    </div>
  );
};
