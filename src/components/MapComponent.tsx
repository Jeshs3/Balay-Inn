import React, { useEffect, useRef, useState } from 'react';
import L from 'leaflet';
import { BoardingHouseListing, Coordinates } from '../types';
import { findNearestLandmarkRealtime, RealtimeLandmark } from '../services/landmarkService';
import { MapPin } from 'lucide-react';
import {
  PROPERTY_TYPES,
  PROPERTY_TYPE_META,
  getPropertyTypePinMeta,
  normalizePropertyType,
} from '../utils/propertyTypes';

interface Props {
  listings: BoardingHouseListing[];
  center: Coordinates;
  zoom?: number;
  locationName?: string;
  onSelectListing?: (listing: BoardingHouseListing) => void;
  onMapClick?: (coords: Coordinates) => void;
  selectedListingId?: string | null;
  heightClass?: string;
  /** Shows color-coded property type legend below/inside map */
  showTypeLegend?: boolean;
  /** Automatically zoom to fit all listed property pins */
  fitAllPins?: boolean;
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
  showTypeLegend = false,
  fitAllPins = false,
}) => {
  const mapContainerRef = useRef<HTMLDivElement>(null);
  const mapInstanceRef = useRef<L.Map | null>(null);
  const markersRef = useRef<L.Marker[]>([]);
  const landmarkLayersRef = useRef<L.Layer[]>([]);
  const [pinnedLandmark, setPinnedLandmark] = useState<RealtimeLandmark | null>(null);

  useEffect(() => {
    if (!selectedListingId) {
      setPinnedLandmark(null);
      return;
    }
    const selected = listings.find((l) => l.id === selectedListingId);
    if (selected && typeof selected.latitude === 'number' && typeof selected.longitude === 'number') {
      findNearestLandmarkRealtime(selected.latitude, selected.longitude, selected.nearbyLandmark)
        .then((result) => setPinnedLandmark(result))
        .catch((err) => console.warn('Landmark check notice:', err));
    }
  }, [selectedListingId, listings]);

  useEffect(() => {
    if (!mapContainerRef.current) return;

    const safeLat =
      typeof center?.lat === 'number' && !isNaN(center.lat) && isFinite(center.lat)
        ? center.lat
        : 10.3157;
    const safeLng =
      typeof center?.lng === 'number' && !isNaN(center.lng) && isFinite(center.lng)
        ? center.lng
        : 123.8854;

    if (!mapInstanceRef.current) {
      const map = L.map(mapContainerRef.current, {
        center: [safeLat, safeLng],
        zoom,
        zoomControl: false,
        attributionControl: false,
      });

      L.tileLayer('https://{s}.tile.openstreetmap.org/{z}/{x}/{y}.png', {
        maxZoom: 19,
      }).addTo(map);

      L.control.zoom({ position: 'bottomright' }).addTo(map);

      map.on('click', (e: L.LeafletMouseEvent) => {
        if (e?.latlng) {
          const clickedLat = Number(e.latlng.lat);
          const clickedLng = Number(e.latlng.lng);
          if (!isNaN(clickedLat) && !isNaN(clickedLng) && isFinite(clickedLat) && isFinite(clickedLng)) {
            findNearestLandmarkRealtime(clickedLat, clickedLng)
              .then((result) => setPinnedLandmark(result))
              .catch(() => {});
            if (onMapClick) {
              onMapClick({ lat: clickedLat, lng: clickedLng });
            }
          }
        }
      });

      mapInstanceRef.current = map;
    } else if (!fitAllPins) {
      mapInstanceRef.current.flyTo([safeLat, safeLng], zoom, {
        duration: 1.0,
      });
    }

    const map = mapInstanceRef.current;

    markersRef.current.forEach((marker) => marker.remove());
    markersRef.current = [];

    // Selected location center dot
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
    centerMarker.bindTooltip(`Your location: ${locationName || 'Selected center'}`, {
      direction: 'top',
      offset: [0, -10],
    });
    markersRef.current.push(centerMarker);

    const validCoords: [number, number][] = [];

    // Color-coded pins with property-type label + price
    listings.forEach((listing) => {
      const itemLat = Number(listing.latitude);
      const itemLng = Number(listing.longitude);
      if (isNaN(itemLat) || isNaN(itemLng) || !isFinite(itemLat) || !isFinite(itemLng)) {
        return;
      }

      validCoords.push([itemLat, itemLng]);

      const isSelected = selectedListingId === listing.id;
      const isFilled = listing.totalAvailableBeds <= 0;
      const meta = getPropertyTypePinMeta(listing.propertyType);
      const fullType = normalizePropertyType(listing.propertyType);
      const rentFormatted =
        typeof listing.minMonthlyRent === 'number' && !isNaN(listing.minMonthlyRent)
          ? listing.minMonthlyRent.toLocaleString()
          : '0';

      const bgColor = isFilled ? '#64748B' : meta.bgHex;
      const borderColor = isSelected ? '#FACC15' : meta.borderHex;

      const pinIcon = L.divIcon({
        className: 'custom-listing-pin',
        html: `
          <div style="display:flex;flex-direction:column;align-items:center;transform:translate(-50%,-100%);transition:transform 0.15s ease;${isSelected ? 'transform:translate(-50%,-100%) scale(1.12);z-index:40;' : ''}">
            <div style="display:inline-flex;align-items:center;gap:4px;padding:3px 7px;border-radius:9999px;background:${bgColor};color:${meta.textHex};border:2px solid ${borderColor};box-shadow:0 3px 10px rgba(15,23,42,0.28);font-size:10px;font-weight:700;white-space:nowrap;line-height:1.1;">
              <span style="background:rgba(255,255,255,0.2);padding:1px 4px;border-radius:4px;font-size:9px;letter-spacing:0.03em;">${meta.shortLabel}</span>
              <span>₱${rentFormatted}</span>
            </div>
            <div style="width:0;height:0;border-left:5px solid transparent;border-right:5px solid transparent;border-top:6px solid ${bgColor};margin-top:-1px;"></div>
          </div>
        `,
        iconSize: [0, 0],
        iconAnchor: [0, 0],
      });

      const marker = L.marker([itemLat, itemLng], { icon: pinIcon }).addTo(map);

      const escapeHtml = (str: string) =>
        str.replace(/[&<>"']/g, (c) => ({ '&': '&amp;', '<': '&lt;', '>': '&gt;', '"': '&quot;', "'": '&#39;' }[c] || c));

      marker.bindTooltip(
        `<div style="font-size:11px;line-height:1.35;">
          <strong style="color:#1B365D;">${escapeHtml(listing.title)}</strong><br/>
          <span style="color:${bgColor};font-weight:700;">${escapeHtml(fullType)}</span>
          <span style="color:#6F8796;"> · ${escapeHtml(listing.barangay)}, ${escapeHtml(listing.city)}</span><br/>
          <span style="color:#1B365D;font-weight:600;">₱${rentFormatted}/mo</span>
          <span style="color:${isFilled ? '#B91C1C' : '#047857'};font-weight:600;"> · ${isFilled ? 'Already filled' : `${listing.totalAvailableBeds} beds open`}</span>
        </div>`,
        { direction: 'top', offset: [0, -34], opacity: 0.98 }
      );

      marker.on('click', () => {
        findNearestLandmarkRealtime(itemLat, itemLng, listing.nearbyLandmark)
          .then((result) => setPinnedLandmark(result))
          .catch(() => {});

        if (onSelectListing) {
          onSelectListing(listing);
        }
      });

      markersRef.current.push(marker);
    });

    if (fitAllPins && validCoords.length > 0) {
      const bounds = L.latLngBounds(validCoords);
      map.fitBounds(bounds, { padding: [48, 48], maxZoom: 15, animate: true });
    } else if (fitAllPins) {
      map.flyTo([safeLat, safeLng], zoom, { duration: 0.8 });
    }
  }, [listings, center, zoom, selectedListingId, onSelectListing, onMapClick, locationName, fitAllPins]);

  useEffect(() => {
    if (!mapInstanceRef.current) return;
    const map = mapInstanceRef.current;

    landmarkLayersRef.current.forEach((layer) => layer.remove());
    landmarkLayersRef.current = [];

    if (pinnedLandmark && typeof pinnedLandmark.lat === 'number' && typeof pinnedLandmark.lng === 'number') {
      const escapeHtml = (str: string) =>
        str.replace(/[&<>"']/g, (c) => ({ '&': '&amp;', '<': '&lt;', '>': '&gt;', '"': '&quot;', "'": '&#39;' }[c] || c));

      const landmarkIcon = L.divIcon({
        className: 'custom-landmark-pin',
        html: `
          <div class="relative flex flex-col items-center group cursor-pointer -translate-x-1/2 -translate-y-full">
            <div class="px-2.5 py-1 bg-[#DC2626] text-white text-[10px] font-bold rounded-lg shadow-lg border border-red-200 whitespace-nowrap flex items-center gap-1">
              <span class="max-w-[130px] truncate">${escapeHtml(pinnedLandmark.name)}</span>
            </div>
            <div class="w-2 h-2 bg-[#DC2626] rotate-45 -mt-1 shadow-xs"></div>
            <div class="w-1.5 h-1.5 rounded-full bg-red-600 mt-0.5"></div>
          </div>
        `,
        iconSize: [0, 0],
      });

      const landmarkMarker = L.marker([pinnedLandmark.lat, pinnedLandmark.lng], {
        icon: landmarkIcon,
      }).addTo(map);
      landmarkMarker.bindPopup(`
        <div style="font-size:11px;">
          <b style="color:#DC2626;">Nearest Landmark: ${escapeHtml(pinnedLandmark.name)}</b><br>
          <span>${escapeHtml(pinnedLandmark.categoryLabel)}</span><br>
          <b>${escapeHtml(pinnedLandmark.distanceFormatted)}</b> away (${escapeHtml(pinnedLandmark.walkingTime)})
        </div>
      `);
      landmarkLayersRef.current.push(landmarkMarker);

      const selected = listings.find((l) => l.id === selectedListingId);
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

  useEffect(() => {
    return () => {
      if (mapInstanceRef.current) {
        mapInstanceRef.current.remove();
        mapInstanceRef.current = null;
      }
    };
  }, []);

  // Compute counts by property type for legend
  const typeCounts = React.useMemo(() => {
    const counts: Record<string, number> = {};
    listings.forEach((l) => {
      const t = normalizePropertyType(l.propertyType);
      counts[t] = (counts[t] || 0) + 1;
    });
    return counts;
  }, [listings]);

  return (
    <div className="space-y-2">
      <div className={`relative w-full ${heightClass} rounded-2xl overflow-hidden border border-[#CFDEEA]`}>
        <div ref={mapContainerRef} className="w-full h-full z-0" />

        <div className="absolute top-3 left-3 z-10 bg-white/95 backdrop-blur-md px-3 py-1 rounded-full border border-[#CFDEEA] text-[10px] font-semibold text-[#1B365D] flex items-center gap-1.5 pointer-events-none">
          <span className="w-2 h-2 rounded-full bg-[#4682B4]" />
          <span>
            {fitAllPins
              ? `All matching areas (${listings.length} ${listings.length === 1 ? 'pin' : 'pins'})`
              : `${locationName || 'Visayas'} (${listings.length} ${listings.length === 1 ? 'pin' : 'pins'})`}
          </span>
        </div>

        {pinnedLandmark && (
          <div className="absolute top-3 right-3 z-10 bg-white/95 backdrop-blur-md px-3 py-1 rounded-full border border-red-200 text-[10px] font-bold text-red-700 flex items-center gap-1.5">
            <MapPin className="w-3.5 h-3.5 text-red-600 shrink-0" />
            <span className="max-w-[160px] sm:max-w-[220px] truncate">
              Nearest: {pinnedLandmark.name} ({pinnedLandmark.distanceFormatted})
            </span>
          </div>
        )}

        <div className="absolute bottom-3 left-3 z-10 bg-white/92 backdrop-blur-md px-2.5 py-0.5 rounded-md border border-[#CFDEEA] text-[10px] text-[#4A6B82] pointer-events-none">
          Click a pin for details · click map to move center
        </div>
      </div>

      {showTypeLegend && (
        <div className="flex flex-wrap items-center gap-x-3 gap-y-1.5 px-1 text-[11px] text-[#4A6B82]">
          {PROPERTY_TYPES.map((type) => {
            const meta = PROPERTY_TYPE_META[type];
            const count = typeCounts[type] || 0;
            return (
              <span key={type} className="inline-flex items-center gap-1.5">
                <span
                  className="inline-flex items-center px-1.5 py-0.5 rounded text-[9px] font-bold text-white leading-none"
                  style={{ backgroundColor: meta.bgHex }}
                >
                  {meta.shortLabel}
                </span>
                <span className={count > 0 ? 'font-medium text-[#1B365D]' : 'text-[#6F8796]'}>
                  {type}
                  {count > 0 ? ` (${count})` : ''}
                </span>
              </span>
            );
          })}
          <span className="inline-flex items-center gap-1.5">
            <span className="inline-flex items-center px-1.5 py-0.5 rounded text-[9px] font-bold text-white leading-none bg-[#64748B]">
              FULL
            </span>
            <span className="text-[#6F8796]">Already filled</span>
          </span>
        </div>
      )}
    </div>
  );
};
