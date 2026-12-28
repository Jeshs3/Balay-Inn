import { BoardingHouseListing } from '../types';

export interface PropertyFourEssentials {
  wifi: {
    status: 'included' | 'free' | 'paid' | 'none';
    label: string;
    badgeText: string;
    isPositive: boolean;
    detail: string;
  };
  electricity: {
    status: 'included' | 'submetered' | 'flat_rate';
    label: string;
    badgeText: string;
    isIncluded: boolean;
    detail: string;
  };
  water: {
    status: 'included' | 'metered' | 'flat_rate';
    label: string;
    badgeText: string;
    isIncluded: boolean;
    detail: string;
  };
  highwayDistance: {
    distanceCategory: 'along' | 'close' | 'walking' | 'interior';
    label: string;
    badgeText: string;
    detail: string;
  };
}

/**
 * Extracts and formats the 4 customer-essential boarding house details:
 * 1. WiFi (Free or Included)
 * 2. Electricity (Sub-metered or Already part of rent)
 * 3. Water (Metered or Already part of rental fee)
 * 4. Distance from Highway (Along highway / walking distance)
 */
export function getPropertyFourEssentials(listing: BoardingHouseListing): PropertyFourEssentials {
  const spec = listing.specifications;
  const amenitiesLower = (listing.amenities || []).map(a => a.toLowerCase()).join(' ');
  const roomUtilsLower = (listing.rooms || []).map(r => (r.utilityDetails || '').toLowerCase()).join(' ');
  const descLower = `${listing.shortDescription} ${listing.fullDescription} ${listing.nearbyLandmark}`.toLowerCase();

  // 1. WIFI (Free or Included)
  let wifiStatus: 'included' | 'free' | 'paid' | 'none' = 'included';
  let wifiLabel = 'Free WiFi Included';
  let wifiBadgeText = 'Free / Included';
  let wifiDetail = 'High-speed fiber WiFi included in rent';
  let wifiPositive = true;

  const wifiRaw = (spec?.wifiDetails || '').toLowerCase();
  if (wifiRaw.includes('no wifi') || wifiRaw.includes('not available')) {
    wifiStatus = 'none';
    wifiLabel = 'No WiFi Provided';
    wifiBadgeText = 'Not Available';
    wifiDetail = 'Tenant must bring mobile data or pocket WiFi';
    wifiPositive = false;
  } else if (wifiRaw.includes('additional') || wifiRaw.includes('paid') || wifiRaw.includes('separate fee')) {
    wifiStatus = 'paid';
    wifiLabel = 'Paid Add-on WiFi';
    wifiBadgeText = 'Separate Fee';
    wifiDetail = spec?.wifiDetails || 'WiFi available for separate monthly contribution';
    wifiPositive = false;
  } else if (spec?.wifiDetails) {
    wifiLabel = spec.wifiDetails.includes('200') || spec.wifiDetails.includes('Fiber')
      ? 'High-Speed Fiber WiFi'
      : 'Free WiFi Included';
    wifiBadgeText = 'Free / Included';
    wifiDetail = spec.wifiDetails;
    wifiPositive = true;
  } else if (amenitiesLower.includes('wifi') || roomUtilsLower.includes('wifi') || descLower.includes('wifi')) {
    wifiStatus = 'included';
    wifiLabel = 'Free WiFi Included';
    wifiBadgeText = 'Free / Included';
    wifiDetail = 'Free internet connection for tenants';
    wifiPositive = true;
  }

  // 2. ELECTRICITY (Sub-meter or Already part of rent)
  let elecStatus: 'included' | 'submetered' | 'flat_rate' = 'submetered';
  let elecLabel = 'Electricity: Sub-metered';
  let elecBadgeText = 'Electricity: Sub-metered';
  let elecIncluded = false;
  let elecDetail = 'Electricity: Individual sub-meter per room (pay actual kWh used)';

  const elecRaw = (spec?.electricityDetails || '').toLowerCase();
  if (
    elecRaw.includes('included') || 
    elecRaw.includes('part of rent') || 
    elecRaw.includes('already part') || 
    roomUtilsLower.includes('electric included') ||
    roomUtilsLower.includes('electricity included')
  ) {
    elecStatus = 'included';
    elecLabel = 'Electricity: Part of Rent';
    elecBadgeText = 'Electricity: Part of Rent';
    elecIncluded = true;
    elecDetail = 'Electricity: Part of rent (Included in monthly rent)';
  } else if (elecRaw.includes('flat') || roomUtilsLower.includes('flat') || roomUtilsLower.includes('₱150')) {
    elecStatus = 'flat_rate';
    elecLabel = 'Electricity: Flat Rate Fee';
    elecBadgeText = 'Electricity: Flat Rate Fee';
    elecIncluded = false;
    elecDetail = spec?.electricityDetails 
      ? (spec.electricityDetails.toLowerCase().startsWith('electricity') ? spec.electricityDetails : `Electricity: ${spec.electricityDetails}`) 
      : 'Electricity: Fixed monthly electricity allowance fee';
  } else {
    elecStatus = 'submetered';
    elecLabel = 'Electricity: Sub-metered';
    elecBadgeText = 'Electricity: Sub-metered';
    elecIncluded = false;
    elecDetail = spec?.electricityDetails 
      ? (spec.electricityDetails.toLowerCase().startsWith('electricity') ? spec.electricityDetails : `Electricity: ${spec.electricityDetails}`) 
      : 'Electricity: Sub-metered electricity (pay actual per kWh used)';
  }

  // 3. WATER (Metered or Already part of rental fee)
  let waterStatus: 'included' | 'metered' | 'flat_rate' = 'included';
  let waterLabel = 'Part of Rental Fee';
  let waterBadgeText = 'Part of Rent';
  let waterIncluded = true;
  let waterDetail = 'Water supply is already included in monthly rental fee';

  const waterRaw = (spec?.waterDetails || '').toLowerCase();
  if (
    waterRaw.includes('metered') || 
    waterRaw.includes('sub-meter') || 
    waterRaw.includes('per cubic') ||
    roomUtilsLower.includes('water metered')
  ) {
    waterStatus = 'metered';
    waterLabel = 'Metered Water';
    waterBadgeText = 'Metered (Sub-meter)';
    waterIncluded = false;
    waterDetail = spec?.waterDetails || 'Water is measured by separate sub-meter';
  } else if (waterRaw.includes('flat') || roomUtilsLower.includes('water ₱')) {
    waterStatus = 'flat_rate';
    waterLabel = 'Flat Rate Water';
    waterBadgeText = 'Flat Monthly Fee';
    waterIncluded = false;
    waterDetail = spec?.waterDetails || 'Fixed monthly water utility contribution';
  } else {
    waterStatus = 'included';
    waterLabel = 'Part of Rental Fee';
    waterBadgeText = 'Part of Rent';
    waterIncluded = true;
    waterDetail = spec?.waterDetails || 'Water supply is already included in rental fee';
  }

  // 4. DISTANCE FROM HIGHWAY
  let highwayCategory: 'along' | 'close' | 'walking' | 'interior' = 'walking';
  let highwayLabel = '50m from Highway';
  let highwayBadgeText = '50m to Highway';
  let highwayDetail = 'Walking distance to national highway jeepney route';

  const roadRaw = `${spec?.roadProximity || ''} ${listing.nearbyLandmark} ${listing.shortDescription}`.toLowerCase();
  if (
    roadRaw.includes('along national highway') || 
    roadRaw.includes('along highway') || 
    roadRaw.includes('along main highway') ||
    roadRaw.includes('along g.y.') ||
    roadRaw.includes('along m.l.')
  ) {
    highwayCategory = 'along';
    highwayLabel = 'Along National Highway';
    highwayBadgeText = 'Along Highway';
    highwayDetail = 'Direct frontage along national highway (0m walk to transport)';
  } else if (
    roadRaw.includes('30m') || 
    roadRaw.includes('40m') || 
    roadRaw.includes('50m') || 
    roadRaw.includes('within 50') ||
    roadRaw.includes('few steps')
  ) {
    highwayCategory = 'close';
    highwayLabel = '50m from Highway';
    highwayBadgeText = '50m to Highway';
    highwayDetail = 'Less than 1 minute walk to main highway';
  } else if (
    roadRaw.includes('100m') || 
    roadRaw.includes('150m') || 
    roadRaw.includes('200m') || 
    roadRaw.includes('300m') ||
    roadRaw.includes('walking distance') ||
    roadRaw.includes('mins walk')
  ) {
    highwayCategory = 'walking';
    highwayLabel = '100m from Highway';
    highwayBadgeText = '100m to Highway';
    highwayDetail = '2 to 3 minutes walk to national highway jeepneys';
  } else {
    highwayCategory = 'interior';
    highwayLabel = 'Quiet Interior (200m+)';
    highwayBadgeText = '200m+ Interior';
    highwayDetail = 'Peaceful residential zone a short stroll from highway';
  }

  if (spec?.roadProximity) {
    highwayDetail = spec.roadProximity;
    if (spec.roadProximity.toLowerCase().includes('along')) {
      highwayBadgeText = 'Along Highway';
      highwayLabel = 'Along National Highway';
    } else if (spec.roadProximity.includes('50m') || spec.roadProximity.includes('50 m')) {
      highwayBadgeText = '50m to Highway';
      highwayLabel = '50m from Highway';
    } else if (spec.roadProximity.includes('100m') || spec.roadProximity.includes('100 m')) {
      highwayBadgeText = '100m to Highway';
      highwayLabel = '100m from Highway';
    }
  }

  return {
    wifi: {
      status: wifiStatus,
      label: wifiLabel,
      badgeText: wifiBadgeText,
      isPositive: wifiPositive,
      detail: wifiDetail,
    },
    electricity: {
      status: elecStatus,
      label: elecLabel,
      badgeText: elecBadgeText,
      isIncluded: elecIncluded,
      detail: elecDetail,
    },
    water: {
      status: waterStatus,
      label: waterLabel,
      badgeText: waterBadgeText,
      isIncluded: waterIncluded,
      detail: waterDetail,
    },
    highwayDistance: {
      distanceCategory: highwayCategory,
      label: highwayLabel,
      badgeText: highwayBadgeText,
      detail: highwayDetail,
    },
  };
}

export interface ComprehensiveBoardingHouseDetails {
  livingEnvironment: {
    propertyType: string;
    atmosphere: string;
    securityLevel: string;
    commonAreas: string[];
    buildingStructure: string;
    floodingStatus: string;
    naturalVentilation: string;
    idealFor: string[];
  };
  essentials: PropertyFourEssentials;
  amenityCategories: {
    bedroom: string[];
    kitchen: string[];
    security: string[];
    utilities: string[];
  };
  rules: {
    curfew: { rule: string; summary: string; isStrict: boolean; latePassNotes: string };
    visitors: { rule: string; summary: string; isAllowed: boolean; hours: string };
    cooking: { rule: string; summary: string; isAllowed: boolean; allowedAppliances: string[] };
    laundry: { rule: string; summary: string; dryingArea: string };
    quietHours: { rule: string; summary: string; hours: string };
    smokingAndAlcohol: { rule: string; summary: string };
    pets: { rule: string; summary: string; isAllowed: boolean };
    checklist: Array<{ title: string; desc: string; type: 'allowed' | 'prohibited' | 'info' }>;
  };
  commuteGuide: {
    highwayDistance: string;
    jeepneyRoutes: string;
    tricycleAndRideHailing: string;
    walkingTimeLandmark: string;
  };
  financialSummary: {
    minMonthlyRent: number;
    maxMonthlyRent: number;
    estimatedDeposit: number;
    advanceRentMonths: number;
    estimatedAdvance: number;
    totalMoveInCash: number;
    utilityTerms: string;
    depositRefundPolicy: string;
    estimatedElectricBill: string;
    estimatedWaterBill: string;
  };
  quickPills: Array<{
    label: string;
    sublabel?: string;
    type: 'wifi' | 'zap' | 'droplets' | 'navigation' | 'clock' | 'users' | 'shield' | 'utensils' | 'shirt' | 'lock';
    variant: 'positive' | 'warning' | 'neutral';
  }>;
  faqs: Array<{ question: string; answer: string }>;
}

/**
 * Generates a comprehensive, easy-to-understand breakdown of the boarding house
 */
export function getComprehensiveBoardingHouseDetails(listing: BoardingHouseListing): ComprehensiveBoardingHouseDetails {
  const essentials = getPropertyFourEssentials(listing);
  const spec = listing.specifications || {};
  const allText = `${listing.title} ${listing.shortDescription} ${listing.fullDescription} ${(listing.amenities || []).join(' ')} ${(listing.houseRules || []).join(' ')}`.toLowerCase();

  // 1. Living Environment — authoritative classification from public.properties.property_type
  const rawType = (listing.propertyType || '').trim().toLowerCase();
  let propertyType = 'Boarding House';
  if (rawType === 'apartment') {
    propertyType = 'Apartment';
  } else if (rawType === 'condominium' || rawType === 'condo') {
    propertyType = 'Condominium';
  } else if (rawType === 'studio') {
    propertyType = 'Studio';
  } else if (rawType === 'townhouse') {
    propertyType = 'Townhouse';
  } else if (rawType === 'boarding house' || rawType === 'boarding_house') {
    propertyType = 'Boarding House';
  } else if (allText.includes('condominium') || allText.includes('condo')) {
    propertyType = 'Condominium';
  } else if (allText.includes('townhouse')) {
    propertyType = 'Townhouse';
  } else if (allText.includes('studio')) {
    propertyType = 'Studio';
  } else if (allText.includes('apartment')) {
    propertyType = 'Apartment';
  }

  let atmosphere = 'Student & Working Professional Friendly';
  if (allText.includes('female only') || allText.includes('exclusive for women')) {
    atmosphere = 'Women-Only Safe Study Environment';
  } else if (allText.includes('male only') || allText.includes('exclusive for men')) {
    atmosphere = 'Men-Only Boarding Community';
  } else if (allText.includes('quiet') || allText.includes('study')) {
    atmosphere = 'Quiet Study & Review Atmosphere';
  }

  let securityLevel = 'Gated Compound';
  if (allText.includes('cctv') || allText.includes('camera')) {
    securityLevel = 'Gated with 24/7 CCTV Monitoring';
  } else if (allText.includes('guard') || allText.includes('security personnel')) {
    securityLevel = 'Staffed Gate with Security';
  }

  const buildingStructure = allText.includes('concrete') 
    ? '2-Storey Reinforced Concrete Structure' 
    : 'Multi-Room Residential Building with Perimeter Gate';

  const floodingStatus = 'High Elevation / Non-Flooding Road Access';
  const naturalVentilation = 'Screened windows, wide hallway air-circulation, and ceiling ventilation';

  const idealFor: string[] = [];
  if (allText.includes('female') || allText.includes('women')) {
    idealFor.push('Female Students & Working Ladies');
  } else if (allText.includes('male') || allText.includes('men')) {
    idealFor.push('Male Students & Working Gentlemen');
  } else {
    idealFor.push('College Students & Board Exam Reviewees');
  }
  idealFor.push('MEPZ & BPO / Shift Workers (Flexible Entry)');
  idealFor.push('Budget-Conscious Solo Renters');

  const commonAreas: string[] = [];
  if (allText.includes('kitchen') || allText.includes('cooking')) commonAreas.push('Shared Kitchen & Dining Area');
  if (allText.includes('laundry') || allText.includes('sampayan') || allText.includes('drying')) commonAreas.push('Outdoor Covered Drying Yard (Sampayan)');
  if (allText.includes('dispenser') || allText.includes('drinking water')) commonAreas.push('Purified Drinking Water Dispenser Station');
  if (allText.includes('cctv')) commonAreas.push('24/7 Monitored Common Hallways');
  if (allText.includes('motorcycle') || allText.includes('parking')) commonAreas.push('Secured Motorcycle Parking Area');
  if (allText.includes('living') || allText.includes('lobby') || allText.includes('study')) commonAreas.push('Receiving Lobby & Study Nook');
  if (commonAreas.length === 0) {
    commonAreas.push('Shared Dining / Common Hallway', 'Outdoor Covered Sampayan', 'Secured Main Gate Lock', 'Purified Water Refill Area');
  }

  // 2. Rules Breakdown
  const rawCurfew = spec.curfewRule || listing.houseRules.find(r => r.toLowerCase().includes('curfew')) || '10:00 PM curfew gate locked for resident safety';
  const isCurfewStrict = !rawCurfew.toLowerCase().includes('no curfew') && !rawCurfew.toLowerCase().includes('24/7');
  const curfewSummary = isCurfewStrict 
    ? (rawCurfew.includes('10') ? 'Gate locked at 10:00 PM' : rawCurfew.includes('11') ? 'Gate locked at 11:00 PM' : 'Nightly Curfew Enforced')
    : 'Flexible / 24-Hour Access with Gate Key';
  const latePassNotes = isCurfewStrict
    ? 'Overtime or night-shift tenants (call center/MEPZ) can arrange duplicate gate key or late-entry notification with the landlord.'
    : 'Residents receive key access for unhindered night-shift commutes.';

  const rawVisitors = spec.visitorsRule || listing.houseRules.find(r => r.toLowerCase().includes('visitor')) || 'Visitors allowed in common receiving area until 8:00 PM; no overnight guests in bedrooms.';
  const visitorsAllowed = !rawVisitors.toLowerCase().includes('no visitors');
  const visitorsSummary = visitorsAllowed
    ? 'Allowed in common lobby until 8:00 PM'
    : 'Strictly no outside visitors permitted inside';

  const rawCooking = spec.cookingRule || listing.houseRules.find(r => r.toLowerCase().includes('cook')) || 'Light cooking allowed with electric stove or rice cooker in designated kitchen.';
  const cookingAllowed = !rawCooking.toLowerCase().includes('no cooking');
  const cookingSummary = cookingAllowed
    ? 'Light cooking permitted in shared kitchen'
    : 'No cooking inside (nearby carinderias available)';

  const rawLaundry = spec.laundryRule || listing.houseRules.find(r => r.toLowerCase().includes('laundry')) || 'Handwash allowed in utility sink; designated covered sampayan for clothes drying.';
  const laundrySummary = rawLaundry.toLowerCase().includes('nearby') 
    ? 'Nearby laundromats within walking distance' 
    : 'Utility wash sink & covered clothesline provided';

  const rawQuietHours = spec.quietHoursRule || listing.houseRules.find(r => r.toLowerCase().includes('quiet')) || 'Quiet hours strictly observed starting 9:00 PM for studying and rest.';
  const quietSummary = 'Strict quiet hours 9:00 PM - 6:00 AM';

  const rawSmoking = spec.smokingRule || listing.houseRules.find(r => r.toLowerCase().includes('smoking')) || 'Strictly NO smoking, NO vaping, and NO alcoholic beverages on property premises.';
  const smokingSummary = '100% Smoke-free & alcohol-free';

  const rawPets = spec.petsRule || listing.houseRules.find(r => r.toLowerCase().includes('pet')) || 'No pets allowed to preserve hygiene and comfort for all tenants.';
  const petsAllowed = rawPets.toLowerCase().includes('allowed');
  const petsSummary = petsAllowed ? 'Small pets permitted with consent' : 'Strictly no pets permitted';

  // Key Rules Quick Checklist
  const rulesChecklist = [
    {
      title: 'Gate & Curfew Access',
      desc: `${rawCurfew}. ${latePassNotes}`,
      type: 'info' as const,
    },
    {
      title: 'Common Lobby Visitors',
      desc: `${rawVisitors}. Visitors must present valid ID at the entrance for resident safety.`,
      type: visitorsAllowed ? 'allowed' as const : 'prohibited' as const,
    },
    {
      title: 'Kitchen & Meal Preparation',
      desc: `${rawCooking}. Keep sink clean after each use.`,
      type: cookingAllowed ? 'allowed' as const : 'prohibited' as const,
    },
    {
      title: 'Laundry & Clothes Drying',
      desc: `${rawLaundry}. Clothesline spaces are shared equally among all tenants.`,
      type: 'allowed' as const,
    },
    {
      title: 'Quiet Study & Rest Hours',
      desc: `${rawQuietHours}. Please use headphones when listening to music, watching videos, or studying late at night.`,
      type: 'info' as const,
    },
    {
      title: 'Smoking, Vaping & Alcohol',
      desc: `${rawSmoking}. Zero tolerance policy to ensure fire safety and peace of mind.`,
      type: 'prohibited' as const,
    },
  ];

  // 3. Financial Summary
  const minRent = listing.minMonthlyRent || (listing.rooms.length > 0 ? Math.min(...listing.rooms.map(r => r.monthlyRent)) : 2500);
  const maxRent = listing.maxMonthlyRent || (listing.rooms.length > 0 ? Math.max(...listing.rooms.map(r => r.monthlyRent)) : minRent);

  const firstRoom = listing.rooms[0];
  const depositAmount = firstRoom?.securityDeposit !== undefined ? firstRoom.securityDeposit : minRent;
  const advanceMonths = firstRoom?.advanceRentMonths !== undefined ? firstRoom.advanceRentMonths : 1;
  const advanceAmount = minRent * advanceMonths;
  const totalMoveIn = depositAmount + advanceAmount;

  let utilityTerms = 'Individual room submeters (electricity) + included water connection.';
  let estimatedElectricBill = '₱300 - ₱600 / mo (electric fan + laptop/phone)';
  let estimatedWaterBill = 'Already included in monthly rent (₱0 extra)';

  if (essentials.electricity.isIncluded && essentials.water.isIncluded) {
    utilityTerms = 'All-in rental rate: Both electricity and water are already included in rent!';
    estimatedElectricBill = 'Included in rent (₱0 extra)';
    estimatedWaterBill = 'Included in rent (₱0 extra)';
  } else if (!essentials.electricity.isIncluded && essentials.water.isIncluded) {
    utilityTerms = 'Water is included in rent. Electricity is submetered per actual room usage (pay actual kWh used).';
    estimatedElectricBill = '₱350 - ₱700 / mo (sub-metered per actual kWh used)';
    estimatedWaterBill = 'Included in rent (₱0 extra)';
  } else if (!essentials.electricity.isIncluded && !essentials.water.isIncluded) {
    utilityTerms = 'Electricity and water are billed separately via submeters or shared monthly dues.';
    estimatedElectricBill = '₱350 - ₱700 / mo (sub-metered per actual kWh used)';
    estimatedWaterBill = '₱100 - ₱150 / mo (flat share)';
  }

  // 4. Quick Highlights Pills
  const quickPills: ComprehensiveBoardingHouseDetails['quickPills'] = [
    {
      label: essentials.wifi.badgeText,
      sublabel: 'Internet',
      type: 'wifi',
      variant: essentials.wifi.isPositive ? 'positive' : 'warning',
    },
    {
      label: essentials.electricity.badgeText,
      sublabel: 'Power',
      type: 'zap',
      variant: essentials.electricity.isIncluded ? 'positive' : 'neutral',
    },
    {
      label: essentials.water.badgeText,
      sublabel: 'Water',
      type: 'droplets',
      variant: essentials.water.isIncluded ? 'positive' : 'neutral',
    },
    {
      label: essentials.highwayDistance.badgeText,
      sublabel: 'Commute',
      type: 'navigation',
      variant: essentials.highwayDistance.distanceCategory === 'along' || essentials.highwayDistance.distanceCategory === 'close' ? 'positive' : 'neutral',
    },
    {
      label: isCurfewStrict ? 'Curfew Policy' : 'Flexible Hours',
      sublabel: curfewSummary,
      type: 'clock',
      variant: isCurfewStrict ? 'neutral' : 'positive',
    },
    {
      label: cookingAllowed ? 'Kitchen Access' : 'No Cooking',
      sublabel: cookingSummary,
      type: 'utensils',
      variant: cookingAllowed ? 'positive' : 'warning',
    },
    {
      label: securityLevel.includes('CCTV') ? 'CCTV Monitored' : 'Gated Lock',
      sublabel: 'Security',
      type: 'shield',
      variant: 'positive',
    },
  ];

  // 5. Categorized Amenities
  const allAmenities = listing.amenities || [];
  const amenityCategories = {
    bedroom: allAmenities.filter(a => /bed|cabinet|fan|aircon|curtain|desk|foam|mattress|cr|bathroom/i.test(a)),
    kitchen: allAmenities.filter(a => /kitchen|cook|fridge|refrigerator|dining|stove|water|sink/i.test(a)),
    security: allAmenities.filter(a => /gate|cctv|lock|security|guard|fire|safe/i.test(a)),
    utilities: allAmenities.filter(a => /wifi|fiber|electric|submeter|meter|laundry|sampayan/i.test(a)),
  };

  // 6. Commute Guide
  const commuteGuide = {
    highwayDistance: essentials.highwayDistance.detail,
    jeepneyRoutes: `Passing jeepneys along the main road include local Lapu-Lapu routes (Pajo, MEPZ 1, Pusok, Marigondon, Opon Mercado) connecting directly to Cebu City and Mandaue.`,
    tricycleAndRideHailing: 'Tricycles and habal-habal available nearby; easily mapped on Maxim, Angkas, and Grab.',
    walkingTimeLandmark: `Approximately 2 to 3 minutes walk to ${listing.nearbyLandmark || 'nearest convenience store & transit stop'}.`,
  };

  // 7. Frequently Asked Questions
  const faqs = [
    {
      question: 'How is electricity and water billed in this boarding house?',
      answer: `${utilityTerms} ${estimatedElectricBill}. Water is ${estimatedWaterBill.toLowerCase()}. Monthly sub-meter readings are recorded with the tenant for full transparency.`,
    },
    {
      question: 'What is the exact curfew and gate access policy?',
      answer: `${rawCurfew}. ${latePassNotes}`,
    },
    {
      question: 'Are visitors and overnight guests permitted?',
      answer: `${rawVisitors}. Visitors must present a valid ID at the receiving area for the safety and privacy of all co-tenants.`,
    },
    {
      question: 'Can I cook my own meals and store food in a refrigerator?',
      answer: `${rawCooking}. ${commonAreas.includes('Shared Kitchen & Dining Area') ? 'A shared kitchen and dining area with sink is accessible to all tenants.' : 'Please coordinate with the host for permitted appliances such as rice cookers or electric kettles.'}`,
    },
    {
      question: 'How much total cash do I need to prepare to move in?',
      answer: `To move in, you need to prepare an estimated ₱${totalMoveIn.toLocaleString()} (covering ${advanceMonths} month advance rent of ₱${advanceAmount.toLocaleString()} plus ₱${depositAmount.toLocaleString()} security deposit). Security deposits are refundable upon move-out subject to room clearance and settled utility bills with 30 days prior notice.`,
    },
    {
      question: 'How accessible is public transportation from here?',
      answer: `${essentials.highwayDistance.detail}. Located in ${listing.barangay}, ${listing.city} near ${listing.nearbyLandmark}, providing quick access to jeepneys, tricycles, and ride-hailing services.`,
    },
  ];

  return {
    livingEnvironment: {
      propertyType,
      atmosphere,
      securityLevel,
      commonAreas,
      buildingStructure,
      floodingStatus,
      naturalVentilation,
      idealFor,
    },
    essentials,
    amenityCategories,
    rules: {
      curfew: { rule: rawCurfew, summary: curfewSummary, isStrict: isCurfewStrict, latePassNotes },
      visitors: { rule: rawVisitors, summary: visitorsSummary, isAllowed: visitorsAllowed, hours: 'Until 8:00 PM' },
      cooking: { rule: rawCooking, summary: cookingSummary, isAllowed: cookingAllowed, allowedAppliances: ['Rice Cooker', 'Electric Kettle', 'Induction / Electric Stove'] },
      laundry: { rule: rawLaundry, summary: laundrySummary, dryingArea: 'Covered Sampayan' },
      quietHours: { rule: rawQuietHours, summary: quietSummary, hours: '9:00 PM - 6:00 AM' },
      smokingAndAlcohol: { rule: rawSmoking, summary: smokingSummary },
      pets: { rule: rawPets, summary: petsSummary, isAllowed: petsAllowed },
      checklist: rulesChecklist,
    },
    commuteGuide,
    financialSummary: {
      minMonthlyRent: minRent,
      maxMonthlyRent: maxRent,
      estimatedDeposit: depositAmount,
      advanceRentMonths: advanceMonths,
      estimatedAdvance: advanceAmount,
      totalMoveInCash: totalMoveIn,
      utilityTerms,
      depositRefundPolicy: 'Refundable within 30 days after move-out with 30-day prior written notice, key surrender, and clearance of room condition & utility bills.',
      estimatedElectricBill,
      estimatedWaterBill,
    },
    quickPills,
    faqs,
  };
}
