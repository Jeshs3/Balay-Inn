import React, { useState, useEffect } from 'react';
import { 
  Building, Plus, Bed, ShieldCheck, Clock, CheckCircle2, 
  AlertCircle, MessageSquare, ChevronRight, X, Sparkles, Send, Eye,
  Wifi, Droplets, Zap, Navigation, Shield, CheckSquare, Square, Home, MapPin,
  Upload, Image, Camera
} from 'lucide-react';
import { BoardingHouseListing, UserProfile, RoomType, Inquiry } from '../types';
import { storageService } from '../services/storage';
import { 
  getVisayasProvinces, 
  getCitiesForProvince, 
  getBarangaysForCity, 
  getCoordinatesForCity 
} from '../utils/visayasLocations';

interface Props {
  currentUser: UserProfile;
  hostListings: BoardingHouseListing[];
  initialSubTab?: 'listings' | 'inquiries' | 'create';
  onRefresh: () => void;
  onSelectListing: (listing: BoardingHouseListing) => void;
}

export const HostDashboard: React.FC<Props> = ({
  currentUser,
  hostListings,
  initialSubTab = 'listings',
  onRefresh,
  onSelectListing,
}) => {
  const [activeTab, setActiveTab] = useState<'listings' | 'inquiries' | 'create'>(initialSubTab);

  // Sync when initialSubTab changes
  useEffect(() => {
    if (initialSubTab) {
      setActiveTab(initialSubTab);
    }
  }, [initialSubTab]);

  const [inquiries, setInquiries] = useState<Inquiry[]>(() => 
    storageService.getInquiriesForUser(currentUser.id, 'host')
  );
  const [replyTextMap, setReplyTextMap] = useState<Record<string, string>>({});
  const [feedbackMsg, setFeedbackMsg] = useState<string | null>(null);

  // Quick Bed Editor State
  const [editingBedRoomId, setEditingBedRoomId] = useState<string | null>(null);
  const [tempBedValue, setTempBedValue] = useState<number>(0);

  // =========================================================
  // REFINED SPECIFIC DRAFT WIZARD FORM STATE
  // =========================================================
  const [draftTitle, setDraftTitle] = useState('');
  
  // Real-time Cascading Visayas Location Dropdowns
  const visayasProvinces = getVisayasProvinces();
  const [draftProvince, setDraftProvince] = useState('Cebu');
  const [draftCity, setDraftCity] = useState('Lapu-Lapu City');
  const [draftBarangay, setDraftBarangay] = useState('Pajo');
  const [barangaySearchQuery, setBarangaySearchQuery] = useState('');
  const [isCustomBarangay, setIsCustomBarangay] = useState(false);
  const [customBarangayInput, setCustomBarangayInput] = useState('');
  const [draftLandmark, setDraftLandmark] = useState('');
  const [draftExactAddress, setDraftExactAddress] = useState('');

  // Host Identity & Verification
  const [draftOwnership, setDraftOwnership] = useState<'owner' | 'authorized_manager'>('owner');
  const [draftIdType, setDraftIdType] = useState('Philippine National ID');
  const [draftPhone, setDraftPhone] = useState(currentUser.phone || '+63 919 720 8831');

  // 1. Room Specifications
  const [specRoomType, setSpecRoomType] = useState('Air-Conditioned Room');
  const [specBathroomType, setSpecBathroomType] = useState('Private en-suite CR');
  const [specFurnishings, setSpecFurnishings] = useState<string[]>([
    'Bed frame with URATEX foam',
    'Study desk & chair',
    'Clothes cabinet / locker with padlock hasp',
    'Window with security grille & screen'
  ]);
  const [specRoomNotes, setSpecRoomNotes] = useState('');

  // 2. WiFi & Internet Specifics
  const [specWifiProvider, setSpecWifiProvider] = useState('PLDT Home Fiber (200 Mbps)');
  const [specWifiCost, setSpecWifiCost] = useState('Free / Included in Rent');
  const [specWifiReliability, setSpecWifiReliability] = useState('24/7 Uninterrupted (WFH & Night-shift BPO friendly)');

  // 3. Water Connection & Supply
  const [specWaterSource, setSpecWaterSource] = useState('Dual System: MCWD City Line + Overhead Tank (No water outage)');
  const [specWaterBilling, setSpecWaterBilling] = useState('Free / Included in Rent');
  const [specDrinkingWater, setSpecDrinkingWater] = useState('Free Purified Alkaline Water Dispenser provided');

  // 4. Electricity & Appliances
  const [specElectricityBilling, setSpecElectricityBilling] = useState('Individual Digital Submeter per room (pay actual kWh used)');
  const [specElectricityRate, setSpecElectricityRate] = useState('₱16 / kWh');
  const [specAllowedAppliances, setSpecAllowedAppliances] = useState<string[]>([
    'Laptop & Phone Chargers',
    'Rice Cooker',
    'Electric Kettle',
    'Mini Refrigerator'
  ]);

  // 5. Road Proximity, Highway Access & Transport
  const [specRoadProximity, setSpecRoadProximity] = useState('1-2 minutes walk from National Highway (approx 120m)');
  const [specPublicTransport, setSpecPublicTransport] = useState<string[]>([
    'Jeepney & Modern PUJ route passing nearby',
    'Tricycle terminal at corner',
    'Habal-habal stand nearby'
  ]);
  const [specNearbyHubs, setSpecNearbyHubs] = useState<string[]>([
    'Near MEPZ / IT Park / Industrial Hub',
    'Near 24/7 Convenience Store (7-Eleven / Uncle John\'s)',
    'Near Public Market & Mall'
  ]);

  // 6. Specific House Rules
  const [ruleCurfew, setRuleCurfew] = useState('No Curfew (Tenants provided personal main gate key/RFID)');
  const [ruleVisitors, setRuleVisitors] = useState('Daytime visitors allowed in common area until 8:00 PM');
  const [ruleCooking, setRuleCooking] = useState('Full cooking allowed in shared kitchen (clean as you go)');
  const [ruleLaundry, setRuleLaundry] = useState('Dedicated rooftop clothesline & wash area provided');
  const [ruleSmoking, setRuleSmoking] = useState('Strictly 100% smoke-free & vape-free property');
  const [ruleAlcohol, setRuleAlcohol] = useState('Strictly no alcohol, drinking sessions, or rowdy parties');
  const [rulePets, setRulePets] = useState('Strictly no pets allowed');
  const [ruleQuietHours, setRuleQuietHours] = useState('Strict quiet hours 10:00 PM – 6:00 AM');
  const [customRulesText, setCustomRulesText] = useState('');

  // Rooms Inventory
  const [draftRooms, setDraftRooms] = useState<RoomType[]>([
    {
      id: 'room-' + Date.now(),
      name: 'Double Sharing Aircon Room',
      genderRule: 'all',
      totalBeds: 2,
      occupiedBeds: 0,
      availableBeds: 2,
      monthlyRent: 3000,
      securityDeposit: 3000,
      advanceRentMonths: 1,
      utilityDetails: 'Submetered electric. Water & WiFi included.',
      hasAircon: true,
      hasPrivateBathroom: true,
    },
  ]);

  // Available cities & barangays based on cascading selection
  const currentCities = getCitiesForProvince(draftProvince);
  const currentBarangays = getBarangaysForCity(draftProvince, draftCity);

  // Filtered barangays in real time based on search query
  const filteredBarangays = currentBarangays.filter(b => 
    b.toLowerCase().includes(barangaySearchQuery.toLowerCase().trim())
  );

  // When Province changes, update city & barangay automatically in real time
  const handleProvinceChange = (newProvince: string) => {
    setDraftProvince(newProvince);
    const cities = getCitiesForProvince(newProvince);
    if (cities.length > 0) {
      setDraftCity(cities[0].name);
      const brgys = cities[0].barangays;
      setDraftBarangay(brgys.length > 0 ? brgys[0] : 'Poblacion');
    }
    setBarangaySearchQuery('');
    setIsCustomBarangay(false);
  };

  // When City changes, update barangay automatically in real time
  const handleCityChange = (newCity: string) => {
    setDraftCity(newCity);
    const brgys = getBarangaysForCity(draftProvince, newCity);
    setDraftBarangay(brgys.length > 0 ? brgys[0] : 'Poblacion');
    setBarangaySearchQuery('');
    setIsCustomBarangay(false);
  };

  // Boarding House Photos
  const [draftPhotos, setDraftPhotos] = useState<string[]>([
    'https://images.unsplash.com/photo-1555854877-bab0e564b8d5?auto=format&fit=crop&w=1000&q=80',
    'https://images.unsplash.com/photo-1595526114035-0d45ed16cfbf?auto=format&fit=crop&w=1000&q=80',
  ]);

  const handleImageUpload = (e: React.ChangeEvent<HTMLInputElement>) => {
    const files = e.target.files;
    if (!files || files.length === 0) return;

    Array.from(files).forEach((file) => {
      const reader = new FileReader();
      reader.onload = (event) => {
        if (event.target?.result) {
          setDraftPhotos((prev) => [...prev, event.target!.result as string]);
        }
      };
      reader.readAsDataURL(file);
    });
  };

  const handleRemovePhoto = (index: number) => {
    setDraftPhotos((prev) => prev.filter((_, i) => i !== index));
  };

  const handleMakeCoverPhoto = (index: number) => {
    if (index === 0) return;
    setDraftPhotos(prev => {
      const updated = [...prev];
      const selected = updated.splice(index, 1)[0];
      return [selected, ...updated];
    });
  };

  const handleUsePresetPhotos = () => {
    setDraftPhotos([
      'https://images.unsplash.com/photo-1555854877-bab0e564b8d5?auto=format&fit=crop&w=1000&q=80',
      'https://images.unsplash.com/photo-1595526114035-0d45ed16cfbf?auto=format&fit=crop&w=1000&q=80',
      'https://images.unsplash.com/photo-1522771739844-6a9f6d5f14af?auto=format&fit=crop&w=1000&q=80',
      'https://images.unsplash.com/photo-1584622650111-993a426fbf0a?auto=format&fit=crop&w=1000&q=80'
    ]);
  };

  const handleAddPhotoUrl = () => {
    const url = prompt('Enter image URL:');
    if (url && url.trim()) {
      setDraftPhotos((prev) => [...prev, url.trim()]);
    }
  };

  // Furnishings toggle logic with "Not Applicable" mutual exclusivity
  const isNotApplicableFurnishings = specFurnishings.includes('Not Applicable') || 
                                    specFurnishings.includes('Not Applicable / Bare Room (No Furnishings)');

  const handleToggleNotApplicableFurnishing = (checked: boolean) => {
    if (checked) {
      setSpecFurnishings(['Not Applicable']);
    } else {
      setSpecFurnishings([]);
    }
  };

  const handleToggleFurnishingItem = (item: string) => {
    // Clear Not Applicable when any specific furnishing is chosen
    const cleanList = specFurnishings.filter(f => 
      f !== 'Not Applicable' && f !== 'Not Applicable / Bare Room (No Furnishings)'
    );
    if (cleanList.includes(item)) {
      setSpecFurnishings(cleanList.filter(i => i !== item));
    } else {
      setSpecFurnishings([...cleanList, item]);
    }
  };

  const toggleArrayItem = (list: string[], item: string, setter: (val: string[]) => void) => {
    setter(
      list.includes(item)
        ? list.filter(i => i !== item)
        : [...list, item]
    );
  };

  const handleUpdateBedCount = (listing: BoardingHouseListing, roomId: string) => {
    try {
      storageService.updateAvailableBeds(listing.id, roomId, tempBedValue, currentUser);
      setEditingBedRoomId(null);
      setFeedbackMsg(`Updated available beds for ${listing.title}!`);
      setTimeout(() => setFeedbackMsg(null), 3000);
      onRefresh();
    } catch (err: any) {
      alert(err.message || 'Failed to update beds');
    }
  };

  const handleReplyInquiry = (inquiryId: string) => {
    const text = replyTextMap[inquiryId];
    if (!text?.trim()) return;

    try {
      storageService.replyToInquiry(inquiryId, text.trim(), currentUser);
      setInquiries(storageService.getInquiriesForUser(currentUser.id, 'host'));
      setReplyTextMap(prev => ({ ...prev, [inquiryId]: '' }));
      setFeedbackMsg('Replied to renter successfully!');
      setTimeout(() => setFeedbackMsg(null), 3000);
    } catch (err: any) {
      alert(err.message || 'Failed to reply');
    }
  };

  const handleSubmitDraft = (e: React.FormEvent) => {
    e.preventDefault();
    const finalBarangay = isCustomBarangay ? customBarangayInput.trim() : draftBarangay;

    if (!draftTitle.trim() || !finalBarangay || !draftExactAddress.trim()) {
      alert('Please fill out the property name, barangay, and exact address for verification.');
      return;
    }

    // Synthesize structured descriptions from the specific answers
    const generatedShortDesc = `${specRoomType} · ${specRoadProximity}. Features ${specWifiProvider} & ${specWaterSource.split(':')[0]}.`;

    const generatedFullDesc = [
      `🏡 ROOM & INCLUSIONS:`,
      `• Room Type: ${specRoomType}`,
      `• Comfort Room: ${specBathroomType}`,
      specFurnishings.includes('Not Applicable / Bare Room (No Furnishings)')
        ? `• Furnishings: Not Applicable (Bare Room / No Furnishings Provided)`
        : `• Furnishings: ${specFurnishings.length > 0 ? specFurnishings.join(', ') : 'None specified'}`,
      specRoomNotes ? `• Host Notes: ${specRoomNotes}` : null,
      ``,
      `📶 WIFI & INTERNET:`,
      `• Connection: ${specWifiProvider}`,
      `• Billing: ${specWifiCost}`,
      `• Reliability: ${specWifiReliability}`,
      ``,
      `💧 WATER SUPPLY:`,
      `• Source: ${specWaterSource}`,
      `• Water Billing: ${specWaterBilling}`,
      `• Drinking Water: ${specDrinkingWater}`,
      ``,
      `⚡ ELECTRICITY & UTILITIES:`,
      `• Metering: ${specElectricityBilling} (${specElectricityRate})`,
      `• Permitted Appliances: ${specAllowedAppliances.join(', ')}`,
      ``,
      `📍 LOCATION & ACCESSIBILITY:`,
      `• Proximity to Highway: ${specRoadProximity}`,
      `• Public Transport: ${specPublicTransport.join(', ')}`,
      `• Nearby Hubs: ${specNearbyHubs.join(', ')}`,
      draftLandmark ? `• Landmarks: ${draftLandmark}` : null,
    ].filter(Boolean).join('\n');

    // Synthesize house rules list
    const generatedHouseRules = [
      `Curfew: ${ruleCurfew}`,
      `Visitors: ${ruleVisitors}`,
      `Cooking: ${ruleCooking}`,
      `Laundry: ${ruleLaundry}`,
      `Smoking: ${ruleSmoking}`,
      `Alcohol & Noise: ${ruleAlcohol}`,
      `Pets: ${rulePets}`,
      `Quiet Hours: ${ruleQuietHours}`,
      customRulesText ? customRulesText.trim() : null
    ].filter(Boolean) as string[];

    // Synthesize amenities list
    const generatedAmenities = Array.from(new Set([
      specWifiProvider !== 'No WiFi' ? 'Fiber WiFi Internet' : null,
      specRoomType.includes('Aircon') ? 'Air Conditioning' : 'Wall/Ceiling Fan',
      specBathroomType.includes('Private') ? 'Private Bathroom' : 'Shared Clean CR',
      'Purified Drinking Water',
      'Submetered Electricity',
      'Shared Kitchen',
      !specFurnishings.includes('Not Applicable / Bare Room (No Furnishings)') && specFurnishings.includes('Bed frame with URATEX foam') ? 'Bed & Mattress Included' : null,
      !specFurnishings.includes('Not Applicable / Bare Room (No Furnishings)') && specFurnishings.includes('Study desk & chair') ? 'Study Desk & Chair' : null,
      !specFurnishings.includes('Not Applicable / Bare Room (No Furnishings)') && specFurnishings.includes('Clothes cabinet / locker with padlock hasp') ? 'Locker / Closet' : null,
      specWaterSource.includes('Overhead') ? 'Overhead Water Storage Tank' : null,
      '24/7 CCTV Security',
    ])).filter(Boolean) as string[];

    const coords = getCoordinatesForCity(draftProvince, draftCity);

    try {
      const newListing = storageService.createListingDraft(
        {
          title: draftTitle.trim(),
          shortDescription: generatedShortDesc,
          fullDescription: generatedFullDesc,
          isIllustrativeDemo: false,
          hostId: currentUser.id,
          hostName: currentUser.name,
          hostPhone: draftPhone,
          hostJoinedDate: 'Sep 2026',
          hostResponseTime: 'Within 1 hour',
          barangay: finalBarangay,
          city: draftCity,
          province: draftProvince,
          nearbyLandmark: draftLandmark.trim() || `${specRoadProximity}`,
          latitude: coords.lat + (Math.random() - 0.5) * 0.005,
          longitude: coords.lng + (Math.random() - 0.5) * 0.005,
          privateVerification: {
            exactAddress: draftExactAddress.trim(),
            hostFullName: currentUser.name,
            hostPhone: draftPhone,
            idDocumentName: `${draftIdType.toLowerCase().replace(/\s+/g, '_')}_${currentUser.name.toLowerCase().replace(/\s+/g, '_')}.pdf`,
            idDocumentType: draftIdType,
            authorizationDocName: draftOwnership === 'owner' ? 'land_title_deed.pdf' : 'notarized_management_spa.pdf',
            isOwner: draftOwnership === 'owner',
            managerAuthorizationProof: draftOwnership === 'authorized_manager' ? 'Notarized Management Agreement' : undefined,
            recentPropertyPhotoName: 'facade_recent_photo.jpg',
            notesToAdmin: `Draft verified in ${finalBarangay}, ${draftCity}, ${draftProvince}.`,
          },
          minMonthlyRent: draftRooms.length > 0 ? Math.min(...draftRooms.map(r => r.monthlyRent)) : 3000,
          maxMonthlyRent: draftRooms.length > 0 ? Math.max(...draftRooms.map(r => r.monthlyRent)) : 3000,
          amenities: generatedAmenities,
          houseRules: generatedHouseRules,
          specifications: {
            roomDescription: `${specRoomType} · ${specBathroomType}`,
            wifiDetails: `${specWifiProvider} · ${specWifiCost}`,
            waterDetails: `${specWaterSource} · ${specWaterBilling}`,
            electricityDetails: `${specElectricityBilling} (${specElectricityRate})`,
            roadProximity: specRoadProximity,
            curfewRule: ruleCurfew,
            visitorsRule: ruleVisitors,
            cookingRule: ruleCooking,
            laundryRule: ruleLaundry,
            smokingRule: ruleSmoking,
            petsRule: rulePets,
            quietHoursRule: ruleQuietHours,
          },
          photos: draftPhotos.length > 0 ? draftPhotos : [
            'https://images.unsplash.com/photo-1555854877-bab0e564b8d5?auto=format&fit=crop&w=1000&q=80',
            'https://images.unsplash.com/photo-1595526114035-0d45ed16cfbf?auto=format&fit=crop&w=1000&q=80',
          ],
          rooms: draftRooms,
          verifications: {
            hostIdentity: true,
            hostIdentityType: draftIdType,
            authorizationToList: false,
            propertyLocation: false,
            listingDetails: false,
          },
        },
        currentUser
      );

      // Auto-submit draft for verification review
      storageService.submitForVerification(newListing.id, currentUser);

      setFeedbackMsg(`Created "${newListing.title}" in ${finalBarangay}, ${draftCity}! It is now pending verification.`);
      setActiveTab('listings');
      onRefresh();
    } catch (err: any) {
      alert(err.message || 'Error creating listing');
    }
  };

  // Pipeline counts
  const pendingCount = hostListings.filter(l => l.status === 'pending_verification').length;
  const approvedCount = hostListings.filter(l => l.status === 'approved').length;

  return (
    <div className="space-y-5">
      {/* Header */}
      <div className="flex flex-col sm:flex-row sm:items-center justify-between gap-3 bg-white p-5 rounded-3xl border border-[#D2E3D8] shadow-xs">
        <div>
          <div className="flex items-center gap-2">
            <h2 className="font-extrabold text-xl text-[#143823]">Host Dashboard</h2>
            <span className="text-[10px] font-bold px-2.5 py-0.5 rounded-full bg-[#E8F0EC] text-[#15803D]">
              Host: {currentUser.name}
            </span>
          </div>
          <p className="text-xs text-[#4D6655] mt-0.5">
            Manage your rooms, bed availability, and renter viewing requests across the Visayas.
          </p>
        </div>

        <button
          onClick={() => setActiveTab('create')}
          className="py-2.5 px-4 bg-[#143823] hover:bg-[#0D2417] text-white rounded-2xl font-bold text-xs flex items-center justify-center gap-1.5 shadow-md transition-colors shrink-0"
        >
          <Plus className="w-4 h-4 text-[#22C55E]" />
          Create New Draft
        </button>
      </div>

      {feedbackMsg && (
        <div className="p-3 bg-[#E8F0EC] border border-[#15803D] rounded-2xl text-xs text-[#143823] font-semibold flex items-center gap-2 animate-in fade-in">
          <CheckCircle2 className="w-4 h-4 text-[#15803D] shrink-0" />
          <span>{feedbackMsg}</span>
        </div>
      )}

      {/* Navigation Sub-Tabs */}
      <div className="flex items-center gap-2 border-b border-[#D2E3D8] pb-1 overflow-x-auto">
        <button
          onClick={() => setActiveTab('listings')}
          className={`py-2 px-4 rounded-2xl font-bold text-xs flex items-center gap-2 transition-colors whitespace-nowrap ${
            activeTab === 'listings'
              ? 'bg-[#143823] text-white shadow-xs'
              : 'bg-white text-[#4D6655] hover:bg-[#FAF9F5] border border-[#D2E3D8]'
          }`}
        >
          <Building className="w-4 h-4" />
          <span>My Added Properties</span>
          <span className="px-1.5 py-0.2 rounded-full bg-white/20 text-[10px]">
            {hostListings.length}
          </span>
        </button>

        <button
          onClick={() => setActiveTab('inquiries')}
          className={`py-2 px-4 rounded-2xl font-bold text-xs flex items-center gap-2 transition-colors whitespace-nowrap ${
            activeTab === 'inquiries'
              ? 'bg-[#143823] text-white shadow-xs'
              : 'bg-white text-[#4D6655] hover:bg-[#FAF9F5] border border-[#D2E3D8]'
          }`}
        >
          <MessageSquare className="w-4 h-4" />
          <span>Tenant Inquiries &amp; Viewings</span>
          {inquiries.length > 0 && (
            <span className="px-1.5 py-0.2 rounded-full bg-[#15803D] text-white text-[10px]">
              {inquiries.length}
            </span>
          )}
        </button>

        <button
          onClick={() => setActiveTab('create')}
          className={`py-2 px-4 rounded-2xl font-bold text-xs flex items-center gap-2 transition-colors whitespace-nowrap ${
            activeTab === 'create'
              ? 'bg-[#143823] text-white shadow-xs'
              : 'bg-white text-[#4D6655] hover:bg-[#FAF9F5] border border-[#D2E3D8]'
          }`}
        >
          <Plus className="w-4 h-4" />
          <span>Draft Wizard</span>
        </button>
      </div>

      {/* Tab 1: Listings Overview & Live Bed Manager */}
      {activeTab === 'listings' && (
        <div className="space-y-4">
          <div className="grid grid-cols-2 sm:grid-cols-4 gap-3">
            <div className="p-3 bg-white rounded-2xl border border-[#D2E3D8] text-center">
              <span className="text-[10px] text-[#4D6655] font-semibold uppercase block">Total Listings</span>
              <span className="text-xl font-black text-[#143823]">{hostListings.length}</span>
            </div>
            <div className="p-3 bg-white rounded-2xl border border-[#D2E3D8] text-center">
              <span className="text-[10px] text-[#4D6655] font-semibold uppercase block">Approved &amp; Live</span>
              <span className="text-xl font-black text-[#15803D]">{approvedCount}</span>
            </div>
            <div className="p-3 bg-white rounded-2xl border border-[#D2E3D8] text-center">
              <span className="text-[10px] text-[#4D6655] font-semibold uppercase block">Pending Audit</span>
              <span className="text-xl font-black text-amber-600">{pendingCount}</span>
            </div>
            <div className="p-3 bg-white rounded-2xl border border-[#D2E3D8] text-center">
              <span className="text-[10px] text-[#4D6655] font-semibold uppercase block">Total Available Beds</span>
              <span className="text-xl font-black text-blue-700">
                {hostListings.reduce((sum, l) => sum + (l.totalAvailableBeds || 0), 0)}
              </span>
            </div>
          </div>

          {hostListings.length === 0 ? (
            <div className="p-8 bg-white rounded-3xl border border-[#D2E3D8] text-center space-y-3">
              <Building className="w-10 h-10 text-[#8C9E92] mx-auto" />
              <h3 className="font-bold text-base text-[#143823]">No Properties Registered Yet</h3>
              <p className="text-xs text-[#4D6655] max-w-sm mx-auto">
                Use the Draft Wizard to specify your rooms, water connection, WiFi speed, and electricity rules.
              </p>
              <button
                onClick={() => setActiveTab('create')}
                className="py-2 px-4 bg-[#143823] text-white rounded-xl font-bold text-xs inline-flex items-center gap-1.5"
              >
                <Plus className="w-3.5 h-3.5 text-[#22C55E]" />
                Start Draft Wizard
              </button>
            </div>
          ) : (
            hostListings.map(listing => (
              <div
                key={listing.id}
                className="p-5 bg-white rounded-3xl border border-[#D2E3D8] shadow-xs space-y-4"
              >
                <div className="flex flex-col sm:flex-row sm:items-start justify-between gap-3">
                  <div className="flex items-start gap-3">
                    <img
                      src={listing.photos[0]}
                      alt={listing.title}
                      className="w-16 h-16 rounded-2xl object-cover border border-[#D2E3D8] shrink-0"
                    />
                    <div>
                      <div className="flex items-center gap-2 flex-wrap">
                        <h4 className="font-bold text-base text-[#143823]">{listing.title}</h4>
                        <span className={`text-[10px] font-extrabold px-2.5 py-0.5 rounded-full uppercase ${
                          listing.status === 'approved'
                            ? 'bg-[#E8F0EC] text-[#15803D]'
                            : listing.status === 'pending_verification'
                            ? 'bg-amber-100 text-amber-900 border border-amber-300'
                            : 'bg-gray-100 text-gray-700'
                        }`}>
                          {listing.status.replace('_', ' ')}
                        </span>
                      </div>
                      <p className="text-xs text-[#4D6655] mt-0.5">
                        {listing.barangay}, {listing.city}, {listing.province} · {listing.nearbyLandmark}
                      </p>
                      <p className="text-xs font-semibold text-[#143823] mt-1">
                        ₱{listing.minMonthlyRent.toLocaleString()} - ₱{listing.maxMonthlyRent.toLocaleString()} / mo
                      </p>
                    </div>
                  </div>

                  <button
                    onClick={() => onSelectListing(listing)}
                    className="py-1.5 px-3 bg-[#FAF9F5] hover:bg-[#E8F0EC] text-[#143823] border border-[#D2E3D8] rounded-xl text-xs font-semibold flex items-center gap-1 self-start transition-colors"
                  >
                    <Eye className="w-3.5 h-3.5 text-[#15803D]" />
                    Preview Listing
                  </button>
                </div>

                {/* Rooms and Live Bed Vacancy Editor */}
                <div className="pt-3 border-t border-[#E8F0EC] space-y-2">
                  <span className="text-[11px] font-bold text-[#8C9E92] uppercase block">
                    Room Inventory &amp; Live Available Beds
                  </span>
                  <div className="grid grid-cols-1 sm:grid-cols-2 gap-2.5">
                    {listing.rooms.map(room => (
                      <div
                        key={room.id}
                        className="p-3 bg-[#FAF9F5] rounded-2xl border border-[#E8F0EC] flex items-center justify-between gap-2"
                      >
                        <div>
                          <h5 className="font-bold text-xs text-[#143823]">{room.name}</h5>
                          <span className={`text-[11px] font-bold block ${
                            room.availableBeds > 0 ? 'text-[#15803D]' : 'text-red-600'
                          }`}>
                            {room.availableBeds} of {room.totalBeds} beds available
                          </span>
                        </div>

                        {editingBedRoomId === room.id ? (
                          <div className="flex items-center gap-1.5">
                            <input
                              type="number"
                              min={0}
                              max={room.totalBeds}
                              value={tempBedValue}
                              onChange={(e) => setTempBedValue(Math.min(room.totalBeds, Math.max(0, parseInt(e.target.value, 10) || 0)))}
                              className="w-14 text-xs p-1.5 bg-white border border-[#15803D] rounded-lg font-bold text-center"
                            />
                            <button
                              onClick={() => handleUpdateBedCount(listing, room.id)}
                              className="py-1 px-2.5 bg-[#15803D] text-white text-xs font-bold rounded-lg"
                            >
                              Save
                            </button>
                            <button
                              onClick={() => setEditingBedRoomId(null)}
                              className="py-1 px-1.5 text-gray-500 hover:text-gray-700 text-xs"
                            >
                              ✕
                            </button>
                          </div>
                        ) : (
                          <button
                            onClick={() => {
                              setEditingBedRoomId(room.id);
                              setTempBedValue(room.availableBeds);
                            }}
                            className="py-1 px-2.5 bg-white hover:bg-blue-50 border border-[#D2E3D8] text-blue-700 text-xs font-bold rounded-xl transition-colors"
                          >
                            Update Beds
                          </button>
                        )}
                      </div>
                    ))}
                  </div>
                </div>
              </div>
            ))
          )}
        </div>
      )}

      {/* Tab 2: Tenant Inquiries */}
      {activeTab === 'inquiries' && (
        <div className="space-y-3">
          {inquiries.length === 0 ? (
            <div className="p-8 bg-white rounded-3xl border border-[#D2E3D8] text-center space-y-2">
              <MessageSquare className="w-10 h-10 text-[#8C9E92] mx-auto" />
              <h3 className="font-bold text-base text-[#143823]">No Renter Inquiries Yet</h3>
              <p className="text-xs text-[#4D6655]">
                When renters request to schedule an in-person viewing or ask about room rules, they will appear here.
              </p>
            </div>
          ) : (
            inquiries.map(inq => (
              <div
                key={inq.id}
                className="p-4 bg-white rounded-3xl border border-[#D2E3D8] shadow-xs space-y-3"
              >
                <div className="flex items-center justify-between">
                  <div>
                    <span className="text-[10px] font-bold px-2 py-0.5 rounded-full bg-[#E8F0EC] text-[#15803D] uppercase">
                      {inq.type.replace('_', ' ')}
                    </span>
                    <h4 className="font-bold text-sm text-[#143823] mt-1">{inq.renterName}</h4>
                    <p className="text-xs text-[#4D6655]">Contact: {inq.renterPhone} · {inq.renterEmail}</p>
                  </div>
                  <span className="text-[11px] text-[#8C9E92]">
                    {new Date(inq.createdAt).toLocaleDateString()}
                  </span>
                </div>

                {inq.preferredViewingDate && (
                  <div className="p-2.5 bg-[#FAF9F5] rounded-xl border border-[#E8F0EC] text-xs text-[#2A4736]">
                    📅 Requested Viewing: <strong>{inq.preferredViewingDate}</strong> at <strong>{inq.preferredViewingTime}</strong>
                  </div>
                )}

                <p className="text-xs text-[#2A4736] bg-[#FAF9F5] p-3 rounded-xl border border-[#E8F0EC]">
                  "{inq.message}"
                </p>

                {inq.hostReply ? (
                  <div className="p-3 bg-[#E8F0EC] rounded-xl border border-[#15803D] text-xs text-[#143823]">
                    <span className="font-bold">Your Reply:</span> {inq.hostReply}
                  </div>
                ) : (
                  <div className="space-y-2 pt-1">
                    <input
                      type="text"
                      placeholder="Write reply (e.g. Viewing confirmed! Please look for Ate Nena at the gate)..."
                      value={replyTextMap[inq.id] || ''}
                      onChange={(e) => setReplyTextMap({ ...replyTextMap, [inq.id]: e.target.value })}
                      className="w-full text-xs p-2.5 bg-[#FAF9F5] border border-[#D2E3D8] rounded-xl focus:outline-hidden focus:border-[#15803D]"
                    />
                    <button
                      onClick={() => handleReplyInquiry(inq.id)}
                      className="py-1.5 px-4 bg-[#143823] text-white rounded-xl font-bold text-xs hover:bg-[#0D2417] transition-colors"
                    >
                      Send Reply
                    </button>
                  </div>
                )}
              </div>
            ))
          )}
        </div>
      )}

      {/* ========================================================= */}
      {/* Tab 3: Refined Specific Draft Wizard */}
      {/* ========================================================= */}
      {activeTab === 'create' && (
        <form onSubmit={handleSubmitDraft} className="p-5 sm:p-7 bg-white rounded-3xl border border-[#D2E3D8] shadow-xs space-y-6">
          <div className="border-b border-[#E8F0EC] pb-3">
            <h3 className="font-black text-xl text-[#143823]">Draft Wizard</h3>
            <p className="text-xs text-[#4D6655] mt-0.5">
              Register boarding house rooms, upload photos, and set living rules.
            </p>
          </div>

          <div className="space-y-6">
            
            {/* SECTION 1: VISAYAS REGIONAL CASCADING LOCATION */}
            <div className="p-4 sm:p-5 bg-[#FAF9F5] rounded-3xl border border-[#D2E3D8] space-y-4">
              <div className="flex items-center gap-2">
                <MapPin className="w-4 h-4 text-[#15803D]" />
                <h4 className="text-xs font-black text-[#143823] uppercase tracking-wider">
                  1. Property Identity &amp; Visayas Location (Cascading Dropdowns)
                </h4>
              </div>

              <div>
                <label className="block text-xs font-bold text-[#143823] mb-1">Boarding House Name *</label>
                <input
                  type="text"
                  required
                  placeholder="e.g. Mactan Haven Boarding & Dormitory"
                  value={draftTitle}
                  onChange={(e) => setDraftTitle(e.target.value)}
                  className="w-full text-xs p-2.5 bg-white border border-[#D2E3D8] rounded-xl focus:outline-hidden focus:border-[#15803D]"
                />
              </div>

              {/* 3-Tier Visayas Cascading Dropdown: Province -> City/Municipality -> Barangay */}
              <div className="grid grid-cols-1 sm:grid-cols-3 gap-3">
                {/* 1. Province Dropdown */}
                <div>
                  <label className="block text-[11px] font-bold text-[#143823] mb-1">
                    Province (Visayas) *
                  </label>
                  <select
                    value={draftProvince}
                    onChange={(e) => handleProvinceChange(e.target.value)}
                    className="w-full text-xs p-2.5 bg-white border border-[#D2E3D8] rounded-xl font-semibold text-[#143823] focus:outline-hidden focus:border-[#15803D]"
                  >
                    {visayasProvinces.map(prov => (
                      <option key={prov} value={prov}>{prov}</option>
                    ))}
                  </select>
                </div>

                {/* 2. City / Municipality Dropdown */}
                <div>
                  <label className="block text-[11px] font-bold text-[#143823] mb-1">
                    City / Municipality *
                  </label>
                  <select
                    value={draftCity}
                    onChange={(e) => handleCityChange(e.target.value)}
                    className="w-full text-xs p-2.5 bg-white border border-[#D2E3D8] rounded-xl font-semibold text-[#143823] focus:outline-hidden focus:border-[#15803D]"
                  >
                    {currentCities.map(city => (
                      <option key={city.name} value={city.name}>{city.name}</option>
                    ))}
                  </select>
                </div>

                {/* 3. Barangay Dropdown (Filtered automatically by Province & City) */}
                <div>
                  <div className="flex items-center justify-between mb-1">
                    <label className="text-[11px] font-bold text-[#143823]">
                      Barangay *
                    </label>
                    <button
                      type="button"
                      onClick={() => setIsCustomBarangay(!isCustomBarangay)}
                      className="text-[10px] text-blue-700 font-bold hover:underline"
                    >
                      {isCustomBarangay ? 'Use List' : '+ Type Other'}
                    </button>
                  </div>

                  {isCustomBarangay ? (
                    <input
                      type="text"
                      required
                      placeholder="Type specific Barangay or Sitio..."
                      value={customBarangayInput}
                      onChange={(e) => setCustomBarangayInput(e.target.value)}
                      className="w-full text-xs p-2.5 bg-white border border-blue-400 rounded-xl focus:outline-hidden"
                    />
                  ) : (
                    <select
                      value={draftBarangay}
                      onChange={(e) => setDraftBarangay(e.target.value)}
                      className="w-full text-xs p-2.5 bg-white border border-[#D2E3D8] rounded-xl font-semibold text-[#143823] focus:outline-hidden focus:border-[#15803D]"
                    >
                      {currentBarangays.map(b => (
                        <option key={b} value={b}>{b}</option>
                      ))}
                    </select>
                  )}
                </div>
              </div>

              {/* Exact Private Address (for admin compliance check only) */}
              <div className="p-3.5 bg-white rounded-2xl border border-[#D2E3D8] space-y-1">
                <label className="block text-xs font-bold text-[#143823]">
                  Exact Street &amp; Lot Address <span className="text-[#15803D] font-normal">(Private for Verification Only)</span> *
                </label>
                <input
                  type="text"
                  required
                  placeholder="e.g. Door 4, Lot 18, S. Osmeña St., Sitio Sangi, Pajo"
                  value={draftExactAddress}
                  onChange={(e) => setDraftExactAddress(e.target.value)}
                  className="w-full text-xs p-2.5 bg-[#FAF9F5] border border-[#D2E3D8] rounded-xl focus:outline-hidden focus:border-[#15803D]"
                />
                <p className="text-[11px] text-[#4D6655]">
                  🔒 Strict Privacy Guarantee: Exact street number is never shown on the public map.
                </p>
              </div>
            </div>

            {/* SECTION 2: UPLOAD BOARDING HOUSE IMAGES */}
            <div className="p-4 sm:p-5 bg-[#FAF9F5] rounded-3xl border border-[#D2E3D8] space-y-4">
              <div className="flex items-center justify-between">
                <div className="flex items-center gap-2">
                  <Image className="w-4 h-4 text-blue-700" />
                  <h4 className="text-xs font-black text-[#143823] uppercase tracking-wider">
                    2. Upload Boarding House Images
                  </h4>
                </div>
                <span className="text-[11px] font-bold text-[#15803D]">
                  {draftPhotos.length} {draftPhotos.length === 1 ? 'photo' : 'photos'} attached
                </span>
              </div>

              <p className="text-xs text-[#4D6655]">
                Upload clear photos of the property facade, bedrooms, comfort room, and shared areas.
              </p>

              {/* Upload Dropzone & Actions */}
              <div className="flex flex-col sm:flex-row items-center gap-3">
                <label className="flex-1 w-full border-2 border-dashed border-[#15803D]/40 hover:border-[#15803D] bg-white rounded-2xl p-4 flex flex-col items-center justify-center gap-2 cursor-pointer transition-colors group">
                  <input
                    type="file"
                    multiple
                    accept="image/*"
                    onChange={handleImageUpload}
                    className="hidden"
                  />
                  <div className="w-10 h-10 rounded-xl bg-[#E8F0EC] text-[#15803D] flex items-center justify-center group-hover:scale-110 transition-transform">
                    <Upload className="w-5 h-5" />
                  </div>
                  <div className="text-center">
                    <span className="text-xs font-bold text-[#143823] block">Click to upload photos from device</span>
                    <span className="text-[10px] text-[#8C9E92]">Supports multiple JPG, PNG, WEBP files</span>
                  </div>
                </label>

                <button
                  type="button"
                  onClick={handleAddPhotoUrl}
                  className="w-full sm:w-auto py-3 px-4 bg-white hover:bg-[#FAF9F5] border border-[#D2E3D8] rounded-2xl text-xs font-semibold text-[#143823] flex items-center justify-center gap-2 shrink-0 transition-colors"
                >
                  <Plus className="w-4 h-4 text-[#15803D]" />
                  <span>Add by Image URL</span>
                </button>
              </div>

              {/* Uploaded Photos Preview Grid */}
              {draftPhotos.length > 0 && (
                <div className="grid grid-cols-2 sm:grid-cols-4 gap-3 pt-1">
                  {draftPhotos.map((photo, idx) => (
                    <div key={idx} className="relative aspect-4/3 rounded-2xl overflow-hidden border border-[#D2E3D8] bg-white shadow-2xs group">
                      <img src={photo} alt={`BH photo ${idx + 1}`} className="w-full h-full object-cover" />
                      {idx === 0 && (
                        <span className="absolute top-2 left-2 text-[9px] font-black uppercase bg-[#143823] text-white px-2 py-0.5 rounded-md shadow-xs">
                          Cover Photo
                        </span>
                      )}
                      <button
                        type="button"
                        onClick={() => handleRemovePhoto(idx)}
                        className="absolute top-2 right-2 w-6 h-6 rounded-full bg-red-600/90 hover:bg-red-700 text-white flex items-center justify-center shadow-md transition-colors"
                        title="Remove photo"
                      >
                        <X className="w-3.5 h-3.5" />
                      </button>
                    </div>
                  ))}
                </div>
              )}
            </div>

            {/* SECTION 3: ROOM DESCRIPTION & SETUP */}
            <div className="p-4 sm:p-5 bg-[#FAF9F5] rounded-3xl border border-[#D2E3D8] space-y-4">
              <div className="flex items-center gap-2">
                <Home className="w-4 h-4 text-[#15803D]" />
                <h4 className="text-xs font-black text-[#143823] uppercase tracking-wider">
                  3. Room Description &amp; Inclusions
                </h4>
              </div>

              <div className="grid grid-cols-1 sm:grid-cols-2 gap-3">
                <div>
                  <label className="block text-[11px] font-bold text-[#143823] mb-1">Room Cooling &amp; Ventilation</label>
                  <select
                    value={specRoomType}
                    onChange={(e) => setSpecRoomType(e.target.value)}
                    className="w-full text-xs p-2.5 bg-white border border-[#D2E3D8] rounded-xl focus:outline-hidden"
                  >
                    <option value="Air-Conditioned Room">Air-Conditioned Room (Split / Window Type)</option>
                    <option value="Ceiling / Wall Fan Room">Ceiling / Wall Electric Fan Room</option>
                    <option value="Screened Window Cross-Ventilation">Natural Screened Window Cross-Ventilation</option>
                  </select>
                </div>

                <div>
                  <label className="block text-[11px] font-bold text-[#143823] mb-1">Comfort Room (CR) Setup</label>
                  <select
                    value={specBathroomType}
                    onChange={(e) => setSpecBathroomType(e.target.value)}
                    className="w-full text-xs p-2.5 bg-white border border-[#D2E3D8] rounded-xl focus:outline-hidden"
                  >
                    <option value="Private en-suite CR">Private en-suite CR inside room</option>
                    <option value="Dedicated outside CR">Dedicated outside CR (Exclusive to room)</option>
                    <option value="Shared common CR with bidet">Shared common CR with bidet &amp; regular cleaning</option>
                  </select>
                </div>
              </div>

              {/* Furnishings Checkboxes */}
              <div>
                <label className="block text-[11px] font-bold text-[#143823] mb-1.5">Furnishings &amp; Inclusions Provided</label>

                {/* Not Applicable Checkbox Option */}
                <div className="mb-2.5">
                  <label
                    onClick={() => handleToggleFurnishing('Not Applicable / Bare Room (No Furnishings)')}
                    className={`flex items-center gap-2.5 p-2.5 rounded-xl border cursor-pointer transition-all ${
                      specFurnishings.includes('Not Applicable / Bare Room (No Furnishings)')
                        ? 'bg-amber-50 border-amber-400 text-amber-900 font-bold shadow-2xs'
                        : 'bg-white border-[#D2E3D8] hover:border-amber-400 text-[#4D6655]'
                    }`}
                  >
                    {specFurnishings.includes('Not Applicable / Bare Room (No Furnishings)') ? (
                      <CheckSquare className="w-4 h-4 text-amber-700 shrink-0" />
                    ) : (
                      <Square className="w-4 h-4 text-gray-400 shrink-0" />
                    )}
                    <span className="text-xs">
                      Not Applicable / Bare Room (No Furnishings Provided)
                    </span>
                  </label>
                </div>

                <div className="grid grid-cols-1 sm:grid-cols-2 gap-2 text-xs">
                  {[
                    'Bed frame with URATEX foam',
                    'Study desk & chair',
                    'Clothes cabinet / locker with padlock hasp',
                    'Window with security grille & screen',
                    'Blackout curtains / window blinds',
                    'Individual shoe rack / storage compartment'
                  ].map((item) => (
                    <label
                      key={item}
                      onClick={() => handleToggleFurnishing(item)}
                      className={`flex items-center gap-2 p-2 bg-white rounded-xl border cursor-pointer transition-all ${
                        specFurnishings.includes(item)
                          ? 'border-[#15803D] bg-[#F4F9F6]'
                          : 'border-[#D2E3D8] hover:border-[#15803D]'
                      } ${specFurnishings.includes('Not Applicable / Bare Room (No Furnishings)') ? 'opacity-40 pointer-events-none' : ''}`}
                    >
                      {specFurnishings.includes(item) ? (
                        <CheckSquare className="w-4 h-4 text-[#15803D] shrink-0" />
                      ) : (
                        <Square className="w-4 h-4 text-gray-400 shrink-0" />
                      )}
                      <span className="text-[#143823]">{item}</span>
                    </label>
                  ))}
                </div>
              </div>

              <div>
                <label className="block text-[11px] font-bold text-[#143823] mb-1">Additional Room Specifics (Optional)</label>
                <input
                  type="text"
                  placeholder="e.g. Spacious 14 sqm corner room with high ceiling and ceramic tile flooring."
                  value={specRoomNotes}
                  onChange={(e) => setSpecRoomNotes(e.target.value)}
                  className="w-full text-xs p-2.5 bg-white border border-[#D2E3D8] rounded-xl focus:outline-hidden"
                />
              </div>
            </div>

            {/* SECTION 4: WIFI & INTERNET SPECIFICS */}
            <div className="p-4 sm:p-5 bg-[#FAF9F5] rounded-3xl border border-[#D2E3D8] space-y-4">
              <div className="flex items-center gap-2">
                <Wifi className="w-4 h-4 text-blue-700" />
                <h4 className="text-xs font-black text-[#143823] uppercase tracking-wider">
                  4. WiFi &amp; Internet Connection
                </h4>
              </div>

              <div className="grid grid-cols-1 sm:grid-cols-3 gap-3">
                <div>
                  <label className="block text-[11px] font-bold text-[#143823] mb-1">Provider &amp; Plan</label>
                  <select
                    value={specWifiProvider}
                    onChange={(e) => setSpecWifiProvider(e.target.value)}
                    className="w-full text-xs p-2.5 bg-white border border-[#D2E3D8] rounded-xl focus:outline-hidden"
                  >
                    <option value="PLDT Home Fiber (200 Mbps)">PLDT Home Fiber (200 Mbps)</option>
                    <option value="Converge FiberX (100 Mbps)">Converge FiberX (100 Mbps)</option>
                    <option value="Globe At Home Fiber (150 Mbps)">Globe At Home Fiber (150 Mbps)</option>
                    <option value="Prepaid WiFi (Smart/Globe)">Prepaid / Pocket WiFi</option>
                    <option value="No WiFi">No WiFi provided yet</option>
                  </select>
                </div>

                <div>
                  <label className="block text-[11px] font-bold text-[#143823] mb-1">WiFi Billing</label>
                  <select
                    value={specWifiCost}
                    onChange={(e) => setSpecWifiCost(e.target.value)}
                    className="w-full text-xs p-2.5 bg-white border border-[#D2E3D8] rounded-xl focus:outline-hidden"
                  >
                    <option value="Free / Included in Rent">Free / Included in Monthly Rent</option>
                    <option value="Shared equally (₱150/person/mo)">Shared equally (₱150/person/mo)</option>
                    <option value="Optional WiFi voucher access">Optional WiFi voucher access</option>
                  </select>
                </div>

                <div>
                  <label className="block text-[11px] font-bold text-[#143823] mb-1">Speed &amp; Reliability</label>
                  <select
                    value={specWifiReliability}
                    onChange={(e) => setSpecWifiReliability(e.target.value)}
                    className="w-full text-xs p-2.5 bg-white border border-[#D2E3D8] rounded-xl focus:outline-hidden"
                  >
                    <option value="24/7 Uninterrupted (WFH & Night-shift BPO friendly)">24/7 Uninterrupted (WFH &amp; BPO friendly)</option>
                    <option value="Router on UPS battery backup">Router on UPS battery backup</option>
                    <option value="Standard Student Study Browsing">Standard Student Study Browsing</option>
                  </select>
                </div>
              </div>
            </div>

            {/* SECTION 4: WATER SUPPLY & CONNECTION */}
            <div className="p-4 sm:p-5 bg-[#FAF9F5] rounded-3xl border border-[#D2E3D8] space-y-4">
              <div className="flex items-center gap-2">
                <Droplets className="w-4 h-4 text-cyan-600" />
                <h4 className="text-xs font-black text-[#143823] uppercase tracking-wider">
                  4. Water Supply &amp; Drinking Water
                </h4>
              </div>

              <div className="grid grid-cols-1 sm:grid-cols-3 gap-3">
                <div>
                  <label className="block text-[11px] font-bold text-[#143823] mb-1">Water Supply Source</label>
                  <select
                    value={specWaterSource}
                    onChange={(e) => setSpecWaterSource(e.target.value)}
                    className="w-full text-xs p-2.5 bg-white border border-[#D2E3D8] rounded-xl focus:outline-hidden"
                  >
                    <option value="Dual System: MCWD City Line + Overhead Tank (No water outage)">
                      Dual System: City Line + Overhead Tank (No outage)
                    </option>
                    <option value="City Water District Direct (MCWD / Primewater)">
                      City Water District Direct Line
                    </option>
                    <option value="Deep Well with Electric Pressure Pump">
                      Deep Well with Electric Pressure Pump
                    </option>
                    <option value="Continuous Supply with Backup Storage Drums">
                      Continuous Supply with Backup Drums
                    </option>
                  </select>
                </div>

                <div>
                  <label className="block text-[11px] font-bold text-[#143823] mb-1">Water Billing</label>
                  <select
                    value={specWaterBilling}
                    onChange={(e) => setSpecWaterBilling(e.target.value)}
                    className="w-full text-xs p-2.5 bg-white border border-[#D2E3D8] rounded-xl focus:outline-hidden"
                  >
                    <option value="Free / Included in Rent">Free / Included in Rent</option>
                    <option value="Submetered per room (actual cu.m)">Submetered per room</option>
                    <option value="Fixed ₱150 / person / month">Fixed ₱150 / person / month</option>
                  </select>
                </div>

                <div>
                  <label className="block text-[11px] font-bold text-[#143823] mb-1">Drinking Water Station</label>
                  <select
                    value={specDrinkingWater}
                    onChange={(e) => setSpecDrinkingWater(e.target.value)}
                    className="w-full text-xs p-2.5 bg-white border border-[#D2E3D8] rounded-xl focus:outline-hidden"
                  >
                    <option value="Free Purified Alkaline Water Dispenser provided">
                      Free Purified Water Dispenser Provided (Hot &amp; Cold)
                    </option>
                    <option value="Tenants bring own drinking water container">
                      Tenants bring own water container
                    </option>
                  </select>
                </div>
              </div>
            </div>

            {/* SECTION 5: ELECTRICITY & APPLIANCE POLICIES */}
            <div className="p-4 sm:p-5 bg-[#FAF9F5] rounded-3xl border border-[#D2E3D8] space-y-4">
              <div className="flex items-center gap-2">
                <Zap className="w-4 h-4 text-amber-500" />
                <h4 className="text-xs font-black text-[#143823] uppercase tracking-wider">
                  5. Electricity &amp; Appliance Policy
                </h4>
              </div>

              <div className="grid grid-cols-1 sm:grid-cols-2 gap-3">
                <div>
                  <label className="block text-[11px] font-bold text-[#143823] mb-1">Electric Metering</label>
                  <select
                    value={specElectricityBilling}
                    onChange={(e) => setSpecElectricityBilling(e.target.value)}
                    className="w-full text-xs p-2.5 bg-white border border-[#D2E3D8] rounded-xl focus:outline-hidden"
                  >
                    <option value="Individual Digital Submeter per room (pay actual kWh used)">
                      Individual Digital Submeter per room (pay actual kWh)
                    </option>
                    <option value="Included in Rent (Lights & phone chargers only)">
                      Included in Rent (Lights &amp; phone chargers only)
                    </option>
                    <option value="Fixed monthly utility fee (₱500/mo)">
                      Fixed monthly utility fee
                    </option>
                  </select>
                </div>

                <div>
                  <label className="block text-[11px] font-bold text-[#143823] mb-1">Rate per kWh (if submetered)</label>
                  <select
                    value={specElectricityRate}
                    onChange={(e) => setSpecElectricityRate(e.target.value)}
                    className="w-full text-xs p-2.5 bg-white border border-[#D2E3D8] rounded-xl focus:outline-hidden"
                  >
                    <option value="₱15 / kWh">₱15 / kWh</option>
                    <option value="₱16 / kWh">₱16 / kWh (Standard Mactan/MECO rate)</option>
                    <option value="₱18 / kWh">₱18 / kWh</option>
                    <option value="Actual VECO/MECO utility bill split">Actual utility bill split</option>
                  </select>
                </div>
              </div>

              <div>
                <label className="block text-[11px] font-bold text-[#143823] mb-1.5">Permitted Appliances in Room</label>
                <div className="grid grid-cols-2 sm:grid-cols-3 gap-2 text-xs">
                  {[
                    'Laptop & Phone Chargers',
                    'Rice Cooker',
                    'Electric Kettle',
                    'Mini Refrigerator',
                    'Induction Cooker',
                    'Hair Dryer / Iron'
                  ].map(appliance => (
                    <label
                      key={appliance}
                      onClick={() => toggleArrayItem(specAllowedAppliances, appliance, setSpecAllowedAppliances)}
                      className="flex items-center gap-2 p-2 bg-white rounded-xl border border-[#D2E3D8] cursor-pointer hover:border-[#15803D]"
                    >
                      {specAllowedAppliances.includes(appliance) ? (
                        <CheckSquare className="w-4 h-4 text-[#15803D] shrink-0" />
                      ) : (
                        <Square className="w-4 h-4 text-gray-400 shrink-0" />
                      )}
                      <span className="text-[#143823]">{appliance}</span>
                    </label>
                  ))}
                </div>
              </div>
            </div>

            {/* SECTION 6: HIGHWAY ACCESS & TRANSPORTATION PROXIMITY */}
            <div className="p-4 sm:p-5 bg-[#FAF9F5] rounded-3xl border border-[#D2E3D8] space-y-4">
              <div className="flex items-center gap-2">
                <Navigation className="w-4 h-4 text-emerald-700" />
                <h4 className="text-xs font-black text-[#143823] uppercase tracking-wider">
                  6. Highway Access &amp; Transport Proximity
                </h4>
              </div>

              <div>
                <label className="block text-[11px] font-bold text-[#143823] mb-1">
                  Proximity to Highway / Main Road *
                </label>
                <select
                  value={specRoadProximity}
                  onChange={(e) => setSpecRoadProximity(e.target.value)}
                  className="w-full text-xs p-2.5 bg-white border border-[#D2E3D8] rounded-xl focus:outline-hidden"
                >
                  <option value="Along National Highway / Main Road">Along National Highway / Main Thoroughfare</option>
                  <option value="1-2 minutes walk from Highway (approx 100m)">1-2 minutes walk from Highway (approx 100m)</option>
                  <option value="3-5 minutes walk from Highway (peaceful inner residential street)">3-5 minutes walk from Highway (Quiet inner street)</option>
                  <option value="Inside gated subdivision (peaceful & secure)">Inside gated subdivision with 24/7 guard</option>
                </select>
              </div>

              <div className="grid grid-cols-1 sm:grid-cols-2 gap-4">
                {/* Public Transport */}
                <div>
                  <label className="block text-[11px] font-bold text-[#143823] mb-1.5">Public Transport Access</label>
                  <div className="space-y-1.5 text-xs">
                    {[
                      'Jeepney & Modern PUJ route passing nearby',
                      'Tricycle terminal at corner',
                      'Habal-habal stand nearby',
                      'Walking distance to Bus / Ferry terminal'
                    ].map(transport => (
                      <label
                        key={transport}
                        onClick={() => toggleArrayItem(specPublicTransport, transport, setSpecPublicTransport)}
                        className="flex items-center gap-2 p-2 bg-white rounded-xl border border-[#D2E3D8] cursor-pointer hover:border-[#15803D]"
                      >
                        {specPublicTransport.includes(transport) ? (
                          <CheckSquare className="w-4 h-4 text-[#15803D] shrink-0" />
                        ) : (
                          <Square className="w-4 h-4 text-gray-400 shrink-0" />
                        )}
                        <span className="text-[#143823]">{transport}</span>
                      </label>
                    ))}
                  </div>
                </div>

                {/* Nearby Hubs */}
                <div>
                  <label className="block text-[11px] font-bold text-[#143823] mb-1.5">Nearby Key Landmarks</label>
                  <div className="space-y-1.5 text-xs">
                    {[
                      'Near MEPZ / IT Park / Industrial Hub',
                      'Near 24/7 Convenience Store (7-Eleven / Uncle John\'s)',
                      'Near Public Market & Mall',
                      'Near University / College Campus',
                      'Near Hospital / Medical Clinic'
                    ].map(hub => (
                      <label
                        key={hub}
                        onClick={() => toggleArrayItem(specNearbyHubs, hub, setSpecNearbyHubs)}
                        className="flex items-center gap-2 p-2 bg-white rounded-xl border border-[#D2E3D8] cursor-pointer hover:border-[#15803D]"
                      >
                        {specNearbyHubs.includes(hub) ? (
                          <CheckSquare className="w-4 h-4 text-[#15803D] shrink-0" />
                        ) : (
                          <Square className="w-4 h-4 text-gray-400 shrink-0" />
                        )}
                        <span className="text-[#143823]">{hub}</span>
                      </label>
                    ))}
                  </div>
                </div>
              </div>

              <div>
                <label className="block text-[11px] font-bold text-[#143823] mb-1">Specific Landmark Description</label>
                <input
                  type="text"
                  placeholder="e.g. 150m from Pajo Barangay Hall, right behind 7-Eleven"
                  value={draftLandmark}
                  onChange={(e) => setDraftLandmark(e.target.value)}
                  className="w-full text-xs p-2.5 bg-white border border-[#D2E3D8] rounded-xl focus:outline-hidden"
                />
              </div>
            </div>

            {/* SECTION 7: SPECIFIC HOUSE RULES */}
            <div className="p-4 sm:p-5 bg-[#FAF9F5] rounded-3xl border border-[#D2E3D8] space-y-4">
              <div className="flex items-center gap-2">
                <Shield className="w-4 h-4 text-purple-700" />
                <h4 className="text-xs font-black text-[#143823] uppercase tracking-wider">
                  7. Specific House Rules
                </h4>
              </div>

              <div className="grid grid-cols-1 sm:grid-cols-2 gap-3">
                <div>
                  <label className="block text-[11px] font-bold text-[#143823] mb-1">Curfew &amp; Gate Policy</label>
                  <select
                    value={ruleCurfew}
                    onChange={(e) => setRuleCurfew(e.target.value)}
                    className="w-full text-xs p-2.5 bg-white border border-[#D2E3D8] rounded-xl focus:outline-hidden"
                  >
                    <option value="No Curfew (Tenants provided personal main gate key/RFID)">
                      No Curfew (Tenants get personal gate key/RFID)
                    </option>
                    <option value="11:00 PM gate lock for security">
                      11:00 PM gate lock for security
                    </option>
                    <option value="10:00 PM strict curfew">
                      10:00 PM strict curfew
                    </option>
                  </select>
                </div>

                <div>
                  <label className="block text-[11px] font-bold text-[#143823] mb-1">Visitors Policy</label>
                  <select
                    value={ruleVisitors}
                    onChange={(e) => setRuleVisitors(e.target.value)}
                    className="w-full text-xs p-2.5 bg-white border border-[#D2E3D8] rounded-xl focus:outline-hidden"
                  >
                    <option value="Daytime visitors allowed in common area until 8:00 PM">
                      Daytime visitors allowed in common area until 8:00 PM
                    </option>
                    <option value="Visitors allowed inside room (same-gender only)">
                      Visitors allowed inside room (same-gender only)
                    </option>
                    <option value="Strictly no outside visitors for safety & privacy">
                      Strictly no outside visitors for privacy &amp; security
                    </option>
                    <option value="Overnight guests allowed with prior notice (₱150/night)">
                      Overnight guests allowed with prior notice
                    </option>
                  </select>
                </div>

                <div>
                  <label className="block text-[11px] font-bold text-[#143823] mb-1">Cooking Policy</label>
                  <select
                    value={ruleCooking}
                    onChange={(e) => setRuleCooking(e.target.value)}
                    className="w-full text-xs p-2.5 bg-white border border-[#D2E3D8] rounded-xl focus:outline-hidden"
                  >
                    <option value="Full cooking allowed in shared kitchen (clean as you go)">
                      Full cooking allowed in shared kitchen
                    </option>
                    <option value="Rice cooker & electric kettle only inside room">
                      Rice cooker &amp; electric kettle only
                    </option>
                    <option value="Light cooking only (no gas stove inside room)">
                      Light cooking only (no LPG stove)
                    </option>
                    <option value="No cooking on premises (eat-out only)">
                      No cooking on premises (eat-out only)
                    </option>
                  </select>
                </div>

                <div>
                  <label className="block text-[11px] font-bold text-[#143823] mb-1">Laundry &amp; Drying Policy</label>
                  <select
                    value={ruleLaundry}
                    onChange={(e) => setRuleLaundry(e.target.value)}
                    className="w-full text-xs p-2.5 bg-white border border-[#D2E3D8] rounded-xl focus:outline-hidden"
                  >
                    <option value="Dedicated rooftop clothesline & wash area provided">
                      Dedicated rooftop clothesline &amp; wash area
                    </option>
                    <option value="Coin-operated automatic washing machine available">
                      Coin-operated automatic washing machine available
                    </option>
                    <option value="Handwash allowed in sink">
                      Handwash allowed in sink
                    </option>
                    <option value="No laundry on premises (Laundromat 1 min walk)">
                      No laundry on premises (Laundromat 1 min walk)
                    </option>
                  </select>
                </div>

                <div>
                  <label className="block text-[11px] font-bold text-[#143823] mb-1">Smoking &amp; Vaping</label>
                  <select
                    value={ruleSmoking}
                    onChange={(e) => setRuleSmoking(e.target.value)}
                    className="w-full text-xs p-2.5 bg-white border border-[#D2E3D8] rounded-xl focus:outline-hidden"
                  >
                    <option value="Strictly 100% smoke-free & vape-free property">
                      Strictly 100% smoke-free &amp; vape-free property
                    </option>
                    <option value="Designated outdoor smoking corner only">
                      Designated outdoor smoking corner only
                    </option>
                  </select>
                </div>

                <div>
                  <label className="block text-[11px] font-bold text-[#143823] mb-1">Pets &amp; Quiet Hours</label>
                  <select
                    value={rulePets}
                    onChange={(e) => setRulePets(e.target.value)}
                    className="w-full text-xs p-2.5 bg-white border border-[#D2E3D8] rounded-xl focus:outline-hidden"
                  >
                    <option value="Strictly no pets allowed">Strictly no pets allowed</option>
                    <option value="Small caged pets allowed (hamster/fish/bird)">Small caged pets allowed</option>
                    <option value="Cats allowed with pet deposit">Cats allowed with deposit</option>
                  </select>
                </div>
              </div>

              <div>
                <label className="block text-[11px] font-bold text-[#143823] mb-1">Extra House Rules (Optional)</label>
                <input
                  type="text"
                  placeholder="e.g. Please turn off aircon when leaving room. No footwear on polished floors."
                  value={customRulesText}
                  onChange={(e) => setCustomRulesText(e.target.value)}
                  className="w-full text-xs p-2.5 bg-white border border-[#D2E3D8] rounded-xl focus:outline-hidden"
                />
              </div>
            </div>

            {/* SECTION 8: ROOM PRICING & BED COUNT */}
            <div className="p-4 sm:p-5 bg-[#FAF9F5] rounded-3xl border border-[#D2E3D8] space-y-4">
              <div className="flex items-center gap-2">
                <Bed className="w-4 h-4 text-blue-700" />
                <h4 className="text-xs font-black text-[#143823] uppercase tracking-wider">
                  8. Room Capacity, Rates &amp; Beds
                </h4>
              </div>

              {draftRooms.map((room, idx) => (
                <div key={room.id} className="p-4 bg-white rounded-2xl border border-[#D2E3D8] space-y-3">
                  <div className="grid grid-cols-1 sm:grid-cols-2 gap-3">
                    <div>
                      <label className="block text-[11px] font-bold text-[#143823] mb-1">Room Category Name</label>
                      <input
                        type="text"
                        value={room.name}
                        onChange={(e) => {
                          const updated = [...draftRooms];
                          updated[idx].name = e.target.value;
                          setDraftRooms(updated);
                        }}
                        className="w-full text-xs p-2 bg-[#FAF9F5] border border-[#D2E3D8] rounded-xl font-semibold"
                      />
                    </div>
                    <div>
                      <label className="block text-[11px] font-bold text-[#143823] mb-1">Monthly Rent per Bed (₱)</label>
                      <input
                        type="number"
                        value={room.monthlyRent}
                        onChange={(e) => {
                          const updated = [...draftRooms];
                          updated[idx].monthlyRent = parseInt(e.target.value, 10) || 0;
                          updated[idx].securityDeposit = parseInt(e.target.value, 10) || 0;
                          setDraftRooms(updated);
                        }}
                        className="w-full text-xs p-2 bg-[#FAF9F5] border border-[#D2E3D8] rounded-xl font-semibold"
                      />
                    </div>
                  </div>

                  <div className="grid grid-cols-3 gap-3">
                    <div>
                      <label className="block text-[11px] font-bold text-[#143823] mb-1">Total Beds</label>
                      <input
                        type="number"
                        min={1}
                        value={room.totalBeds}
                        onChange={(e) => {
                          const val = parseInt(e.target.value, 10) || 1;
                          const updated = [...draftRooms];
                          updated[idx].totalBeds = val;
                          updated[idx].availableBeds = Math.max(0, val - updated[idx].occupiedBeds);
                          setDraftRooms(updated);
                        }}
                        className="w-full text-xs p-2 bg-[#FAF9F5] border border-[#D2E3D8] rounded-xl text-center font-bold"
                      />
                    </div>
                    <div>
                      <label className="block text-[11px] font-bold text-[#143823] mb-1">Occupied Beds</label>
                      <input
                        type="number"
                        min={0}
                        max={room.totalBeds}
                        value={room.occupiedBeds}
                        onChange={(e) => {
                          const occ = Math.min(room.totalBeds, Math.max(0, parseInt(e.target.value, 10) || 0));
                          const updated = [...draftRooms];
                          updated[idx].occupiedBeds = occ;
                          updated[idx].availableBeds = room.totalBeds - occ;
                          setDraftRooms(updated);
                        }}
                        className="w-full text-xs p-2 bg-[#FAF9F5] border border-[#D2E3D8] rounded-xl text-center font-bold"
                      />
                    </div>
                    <div>
                      <label className="block text-[11px] font-bold text-[#143823] mb-1">Available Beds</label>
                      <input
                        type="number"
                        disabled
                        value={room.availableBeds}
                        className="w-full text-xs p-2 bg-emerald-50 border border-emerald-300 rounded-xl font-bold text-center text-[#15803D]"
                      />
                    </div>
                  </div>
                </div>
              ))}
            </div>

            {/* SECTION 9: HOST LEGAL PROOF FOR VERIFICATION */}
            <div className="p-4 sm:p-5 bg-[#FAF9F5] rounded-3xl border border-[#D2E3D8] space-y-4">
              <div className="flex items-center gap-2">
                <ShieldCheck className="w-4 h-4 text-[#15803D]" />
                <h4 className="text-xs font-black text-[#143823] uppercase tracking-wider">
                  9. Host Authorization &amp; Government ID
                </h4>
              </div>

              <div className="grid grid-cols-1 sm:grid-cols-2 gap-3">
                <div>
                  <label className="block text-[11px] font-bold text-[#143823] mb-1">Your Legal Authority</label>
                  <select
                    value={draftOwnership}
                    onChange={(e) => setDraftOwnership(e.target.value as any)}
                    className="w-full text-xs p-2.5 bg-white border border-[#D2E3D8] rounded-xl focus:outline-hidden"
                  >
                    <option value="owner">Direct Property Owner (Title Deed / Tax Dec)</option>
                    <option value="authorized_manager">Authorized Property Manager (Notarized SPA)</option>
                  </select>
                </div>

                <div>
                  <label className="block text-[11px] font-bold text-[#143823] mb-1">Government ID for Verification</label>
                  <select
                    value={draftIdType}
                    onChange={(e) => setDraftIdType(e.target.value)}
                    className="w-full text-xs p-2.5 bg-white border border-[#D2E3D8] rounded-xl focus:outline-hidden"
                  >
                    <option value="Philippine National ID">Philippine National ID (PhilID)</option>
                    <option value="LTO Driver's License">LTO Driver's License</option>
                    <option value="Philippine Passport">Philippine Passport</option>
                    <option value="Unified Multi-Purpose ID (UMID)">UMID</option>
                    <option value="PRC Professional License">PRC License</option>
                  </select>
                </div>
              </div>
            </div>

          </div>

          {/* Form Actions */}
          <div className="flex flex-col sm:flex-row items-center gap-3 pt-4 border-t border-[#E8F0EC]">
            <button
              type="button"
              onClick={() => setActiveTab('listings')}
              className="w-full sm:w-auto py-3 px-6 bg-gray-100 hover:bg-gray-200 text-[#4D6655] rounded-2xl font-bold text-xs transition-colors"
            >
              Cancel
            </button>
            <button
              type="submit"
              className="w-full sm:flex-1 py-3 px-6 bg-[#143823] hover:bg-[#0D2417] text-white rounded-2xl font-bold text-xs shadow-md transition-colors flex items-center justify-center gap-2"
            >
              <Send className="w-4 h-4 text-[#22C55E]" />
              <span>Submit Detailed Draft for Verification</span>
            </button>
          </div>
        </form>
      )}
    </div>
  );
};
