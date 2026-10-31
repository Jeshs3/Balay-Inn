import { Coordinates } from '../types';

/**
 * Calculates the great-circle distance between two points on the earth
 * using the Haversine formula. Returns distance in kilometers (km).
 */
export function calculateDistanceKm(coord1: Coordinates, coord2: Coordinates): number {
  const c1Lat = typeof coord1?.lat === 'number' && !isNaN(coord1.lat) ? coord1.lat : 10.3157;
  const c1Lng = typeof coord1?.lng === 'number' && !isNaN(coord1.lng) ? coord1.lng : 123.8854;
  const c2Lat = typeof coord2?.lat === 'number' && !isNaN(coord2.lat) ? coord2.lat : 10.3157;
  const c2Lng = typeof coord2?.lng === 'number' && !isNaN(coord2.lng) ? coord2.lng : 123.8854;

  const R = 6371; // Earth's radius in kilometers
  const dLat = toRad(c2Lat - c1Lat);
  const dLon = toRad(c2Lng - c1Lng);
  
  const lat1 = toRad(c1Lat);
  const lat2 = toRad(c2Lat);

  const a = 
    Math.sin(dLat / 2) * Math.sin(dLat / 2) +
    Math.sin(dLon / 2) * Math.sin(dLon / 2) * Math.cos(lat1) * Math.cos(lat2);
  
  const c = 2 * Math.atan2(Math.sqrt(a), Math.sqrt(1 - a));
  const distance = R * c;

  return Math.round(distance * 10) / 10; // Round to 1 decimal place
}

function toRad(degrees: number): number {
  return (degrees * Math.PI) / 180;
}

export function formatDistance(distanceKm: number | null | undefined): string {
  if (distanceKm === null || distanceKm === undefined || isNaN(distanceKm)) return '';
  if (distanceKm < 1) {
    return `${Math.round(distanceKm * 1000)} m away`;
  }
  return `${distanceKm.toFixed(1)} km away`;
}

// Default center coordinates: Cebu City (central hub of Visayas)
export const DEFAULT_CEBU_COORDS: Coordinates = {
  lat: 10.3157,
  lng: 123.8854,
};

// Backwards compatibility alias
export const DEFAULT_PAJO_COORDS: Coordinates = {
  lat: 10.3157,
  lng: 123.9789,
};

export interface VisayasLocationItem {
  name: string;
  province: string;
  coords: Coordinates;
  popular?: boolean;
}

export const VISAYAS_LOCATIONS: VisayasLocationItem[] = [
  // Bohol
  { name: 'Sagbayan', province: 'Bohol', coords: { lat: 9.9132, lng: 124.0932 }, popular: true },
  { name: 'Tagbilaran City', province: 'Bohol', coords: { lat: 9.6444, lng: 123.8558 }, popular: true },
  { name: 'Carmen', province: 'Bohol', coords: { lat: 9.8227, lng: 124.1974 } },
  { name: 'Panglao', province: 'Bohol', coords: { lat: 9.5802, lng: 123.7712 } },
  { name: 'Tubigon', province: 'Bohol', coords: { lat: 9.9519, lng: 123.9622 } },

  // Cebu
  { name: 'Cebu City (Downtown & IT Park)', province: 'Cebu', coords: { lat: 10.3157, lng: 123.8854 }, popular: true },
  { name: 'Lapu-Lapu City (Pajo & MEPZ)', province: 'Cebu', coords: { lat: 10.3157, lng: 123.9789 }, popular: true },
  { name: 'Mandaue City', province: 'Cebu', coords: { lat: 10.3300, lng: 123.9400 } },
  { name: 'Talisay City', province: 'Cebu', coords: { lat: 10.2447, lng: 123.8494 } },
  { name: 'Toledo City', province: 'Cebu', coords: { lat: 10.3778, lng: 123.6389 } },

  // Negros
  { name: 'Dumaguete City', province: 'Negros Oriental', coords: { lat: 9.3068, lng: 123.3054 }, popular: true },
  { name: 'Bacolod City', province: 'Negros Occidental', coords: { lat: 10.6766, lng: 122.9510 }, popular: true },

  // Panay
  { name: 'Iloilo City', province: 'Iloilo', coords: { lat: 10.7202, lng: 122.5621 }, popular: true },
  { name: 'Roxas City', province: 'Capiz', coords: { lat: 11.5853, lng: 122.7511 } },
  { name: 'Boracay / Malay', province: 'Aklan', coords: { lat: 11.9674, lng: 121.9248 } },

  // Leyte & Samar
  { name: 'Tacloban City', province: 'Leyte', coords: { lat: 11.2444, lng: 125.0039 }, popular: true },
  { name: 'Ormoc City', province: 'Leyte', coords: { lat: 11.0050, lng: 124.6075 } },
  { name: 'Catbalogan City', province: 'Samar', coords: { lat: 11.7753, lng: 124.8858 } },
];

export const CEBU_LOCATIONS = VISAYAS_LOCATIONS.map(v => ({
  name: v.name,
  city: v.province,
  coords: v.coords,
}));

/**
 * Geocode any location name in the Visayas in real time
 */
export async function geocodeVisayasLocation(query: string): Promise<{ name: string; coords: Coordinates } | null> {
  const clean = query.trim().toLowerCase();
  if (!clean) return null;

  // First check local database
  const match = VISAYAS_LOCATIONS.find(loc => 
    loc.name.toLowerCase().includes(clean) || 
    `${loc.name}, ${loc.province}`.toLowerCase().includes(clean) ||
    clean.includes(loc.name.toLowerCase())
  );

  if (match) {
    return {
      name: `${match.name}, ${match.province}`,
      coords: match.coords,
    };
  }

  // Live real-time OpenStreetMap Nominatim Geocoding
  try {
    const res = await fetch(
      `https://nominatim.openstreetmap.org/search?format=json&q=${encodeURIComponent(
        query + ', Visayas, Philippines'
      )}&countrycodes=ph&limit=1`,
      { headers: { 'User-Agent': 'BH-Finder/1.0' } }
    );
    if (res.ok) {
      const data = await res.json();
      if (Array.isArray(data) && data.length > 0) {
        const parsedLat = parseFloat(data[0].lat);
        const parsedLng = parseFloat(data[0].lon);
        if (!isNaN(parsedLat) && !isNaN(parsedLng) && isFinite(parsedLat) && isFinite(parsedLng)) {
          return {
            name: query.trim(),
            coords: {
              lat: parsedLat,
              lng: parsedLng,
            },
          };
        }
      }
    }
  } catch (err) {
    console.warn('Live geocode notice:', err);
  }

  return null;
}

