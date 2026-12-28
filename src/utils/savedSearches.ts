import { BoardingHouseListing } from '../types';
import { matchesPropertyTypeFilter } from './propertyTypes';
import { getPropertyFourEssentials } from './propertyDetails';

export interface SavedSearch {
  id: string;
  label: string;
  query: string;
  propertyType: string;
  maxPrice: number;
  selectedGender: 'all' | 'female_only' | 'male_only';
  minAvailableBeds: number;
  wifiFilter: 'all' | 'free_included';
  electricityFilter: 'all' | 'included' | 'submetered';
  waterFilter: 'all' | 'included' | 'metered';
  highwayFilter: 'all' | 'along_close' | 'walking';
  hideFull: boolean;
  locationName: string;
  createdAt: string;
}

export interface MoveInCostBreakdown {
  monthlyRent: number;
  advanceMonths: number;
  advanceAmount: number;
  depositAmount: number;
  isDepositRefundable: boolean;
  totalMoveIn: number;
}

export const LANDMARK_SHORTCUTS = [
  'IT Park',
  'USC',
  'Ayala',
  'SM City',
  'Terminal',
  'Highway',
];

export const VISIT_DAY_CHECKLIST_ITEMS: { id: string; label: string }[] = [
  { id: 'water_pressure', label: 'Test water pressure and check backup supply' },
  { id: 'electricity_rate', label: 'Ask electricity sub-meter rate per kWh' },
  { id: 'wifi_speed', label: 'Check WiFi speed and router signal in the room' },
  { id: 'curfew_gate', label: 'Confirm curfew, gate key, and visitor policy' },
  { id: 'deposit_terms', label: 'Confirm deposit refund rules and advance rent' },
  { id: 'move_in_date', label: 'Verify exact move-in date and receipt process' },
];

function getSavedSearchKey(userId?: string): string {
  return `balayinn_saved_searches_${userId && userId !== 'guest' ? userId : 'guest'}`;
}

export function loadSavedSearches(userId?: string): SavedSearch[] {
  try {
    const raw = localStorage.getItem(getSavedSearchKey(userId));
    if (!raw) return [];
    const parsed = JSON.parse(raw);
    return Array.isArray(parsed) ? parsed : [];
  } catch {
    return [];
  }
}

export function saveSavedSearches(userId: string | undefined, items: SavedSearch[]): void {
  try {
    localStorage.setItem(getSavedSearchKey(userId), JSON.stringify(items));
  } catch {
    // ignore storage quota failures
  }
}

export function matchesSavedSearch(listing: BoardingHouseListing, search: SavedSearch): boolean {
  if (listing.isIllustrativeDemo && listing.status !== 'approved') return false;
  if (!matchesPropertyTypeFilter(listing.propertyType, search.propertyType)) return false;
  if (listing.minMonthlyRent > search.maxPrice) return false;
  if (search.hideFull && listing.totalAvailableBeds <= 0) return false;
  if (search.minAvailableBeds > 0 && listing.totalAvailableBeds < search.minAvailableBeds) return false;

  if (search.selectedGender !== 'all') {
    const hasMatch = listing.rooms.some(
      (r) => r.genderRule === search.selectedGender || r.genderRule === 'all'
    );
    if (!hasMatch) return false;
  }

  const essentials = getPropertyFourEssentials(listing);
  if (search.wifiFilter === 'free_included' && !essentials.wifi.isPositive) return false;
  if (search.electricityFilter === 'included' && !essentials.electricity.isIncluded) return false;
  if (search.electricityFilter === 'submetered' && essentials.electricity.status !== 'submetered') return false;
  if (search.waterFilter === 'included' && !essentials.water.isIncluded) return false;
  if (search.waterFilter === 'metered' && essentials.water.status !== 'metered') return false;
  if (
    search.highwayFilter === 'along_close' &&
    essentials.highwayDistance.distanceCategory !== 'along' &&
    essentials.highwayDistance.distanceCategory !== 'close'
  ) {
    return false;
  }
  if (
    search.highwayFilter === 'walking' &&
    essentials.highwayDistance.distanceCategory === 'interior'
  ) {
    return false;
  }

  if (search.query.trim()) {
    const q = search.query.toLowerCase();
    const matched =
      listing.title.toLowerCase().includes(q) ||
      listing.barangay.toLowerCase().includes(q) ||
      listing.city.toLowerCase().includes(q) ||
      listing.nearbyLandmark.toLowerCase().includes(q) ||
      listing.shortDescription.toLowerCase().includes(q) ||
      essentials.wifi.label.toLowerCase().includes(q) ||
      essentials.electricity.label.toLowerCase().includes(q) ||
      essentials.water.label.toLowerCase().includes(q) ||
      essentials.highwayDistance.label.toLowerCase().includes(q);
    if (!matched) return false;
  }

  return true;
}

export function buildSavedSearchLabel(params: {
  query: string;
  propertyType: string;
  maxPrice: number;
  selectedGender: 'all' | 'female_only' | 'male_only';
  wifiFilter: 'all' | 'free_included';
  locationName: string;
}): string {
  const parts: string[] = [];
  if (params.propertyType !== 'all') parts.push(params.propertyType);
  if (params.maxPrice < 6000) parts.push(`Under ₱${params.maxPrice.toLocaleString()}`);
  if (params.selectedGender === 'female_only') parts.push('Female only');
  if (params.selectedGender === 'male_only') parts.push('Male only');
  if (params.wifiFilter === 'free_included') parts.push('Free WiFi');
  if (params.query.trim()) parts.push(`"${params.query.trim()}"`);

  const city = params.locationName.split(',')[0].trim();
  if (parts.length === 0) {
    return `Available near ${city}`;
  }
  return `${parts.slice(0, 2).join(' · ')}${city ? ` · ${city}` : ''}`;
}

export function estimateMoveInCost(
  listing: BoardingHouseListing,
  roomRentOverride?: number
): MoveInCostBreakdown {
  const primaryRoom = listing.rooms && listing.rooms.length > 0 ? listing.rooms[0] : null;
  const monthlyRent = Math.max(0, Math.round(roomRentOverride ?? listing.minMonthlyRent ?? 0));
  const advanceMonths =
    listing.advanceRentMonths !== undefined ? Math.max(0, listing.advanceRentMonths) : 1;
  const advanceAmount = monthlyRent * advanceMonths;
  const depositAmount =
    listing.securityDepositAmount !== undefined
      ? Math.max(0, listing.securityDepositAmount)
      : Math.max(0, primaryRoom?.securityDeposit ?? monthlyRent);

  return {
    monthlyRent,
    advanceMonths,
    advanceAmount,
    depositAmount,
    isDepositRefundable: listing.isSecurityDepositRefundable !== false,
    // Advance rent covers 1st month when advanceMonths >= 1; if 0 advance, pay 1st month at move-in
    totalMoveIn: (advanceMonths > 0 ? advanceAmount : monthlyRent) + depositAmount,
  };
}

export function loadVisitChecklist(inquiryId: string): Record<string, boolean> {
  try {
    const raw = localStorage.getItem(`balayinn_visit_checklist_${inquiryId}`);
    if (!raw) return {};
    const parsed = JSON.parse(raw);
    return parsed && typeof parsed === 'object' ? parsed : {};
  } catch {
    return {};
  }
}

export function saveVisitChecklist(inquiryId: string, state: Record<string, boolean>): void {
  try {
    localStorage.setItem(`balayinn_visit_checklist_${inquiryId}`, JSON.stringify(state));
  } catch {
    // ignore storage errors
  }
}
