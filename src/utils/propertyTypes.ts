export const PROPERTY_TYPES = [
  'Boarding House',
  'Apartment',
  'Condominium',
  'Studio',
  'Townhouse',
] as const;

export type CanonicalPropertyType = (typeof PROPERTY_TYPES)[number];

export interface PropertyTypePinMeta {
  shortLabel: string;
  label: string;
  bgHex: string;
  borderHex: string;
  textHex: string;
}

export const PROPERTY_TYPE_META: Record<CanonicalPropertyType, PropertyTypePinMeta> = {
  'Boarding House': {
    shortLabel: 'BH',
    label: 'Boarding House',
    bgHex: '#1B365D',
    borderHex: '#EAF2F8',
    textHex: '#FFFFFF',
  },
  Apartment: {
    shortLabel: 'APT',
    label: 'Apartment',
    bgHex: '#4682B4',
    borderHex: '#EAF2F8',
    textHex: '#FFFFFF',
  },
  Condominium: {
    shortLabel: 'CONDO',
    label: 'Condominium',
    bgHex: '#0F766E',
    borderHex: '#CCFBF1',
    textHex: '#FFFFFF',
  },
  Studio: {
    shortLabel: 'STUDIO',
    label: 'Studio',
    bgHex: '#6D28D9',
    borderHex: '#EDE9FE',
    textHex: '#FFFFFF',
  },
  Townhouse: {
    shortLabel: 'TH',
    label: 'Townhouse',
    bgHex: '#B45309',
    borderHex: '#FEF3C7',
    textHex: '#FFFFFF',
  },
};

const NORMALIZED_MAP: Record<string, CanonicalPropertyType> = {
  'boarding house': 'Boarding House',
  boarding_house: 'Boarding House',
  apartment: 'Apartment',
  condominium: 'Condominium',
  condo: 'Condominium',
  studio: 'Studio',
  townhouse: 'Townhouse',
};

/**
 * Normalizes property_type values from Supabase (title-case or snake_case)
 * into one of the 5 canonical display labels.
 */
export function normalizePropertyType(raw?: string | null): CanonicalPropertyType {
  if (!raw) return 'Boarding House';
  const key = raw.trim().toLowerCase();
  return NORMALIZED_MAP[key] || 'Boarding House';
}

export function getPropertyTypePinMeta(raw?: string | null): PropertyTypePinMeta {
  return PROPERTY_TYPE_META[normalizePropertyType(raw)];
}

/**
 * Checks if a property's type matches the active filter value.
 */
export function matchesPropertyTypeFilter(
  listingType?: string | null,
  selectedType?: string | null
): boolean {
  if (!selectedType || selectedType === 'all' || selectedType === 'All') return true;
  return normalizePropertyType(listingType) === normalizePropertyType(selectedType);
}
