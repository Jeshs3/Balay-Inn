import React, { useState, useEffect } from 'react';
import { 
  Building, Plus, Bed, ShieldCheck, Clock, CheckCircle2, 
  AlertCircle, MessageSquare, ChevronRight, X, Sparkles, Send, Eye,
  Wifi, Droplets, Zap, Navigation, Shield, CheckSquare, Square, Home, MapPin,
  Upload, Image, Camera, Loader2, Compass, Trash2, Edit3, ArrowLeft,
  Bell, AlertTriangle, Check, Users, Coins, RefreshCw,
  Calendar, Phone, Mail, Smartphone
} from 'lucide-react';
import { InquiryMessageModal } from './InquiryMessageModal';
import { HostMessagesPanel } from './HostMessagesPanel';
import { BoardingHouseListing, UserProfile, RoomType, Inquiry, PropertyType } from '../types';
import { storageService } from '../services/storage';
import { PROPERTY_TYPES, normalizePropertyType } from '../utils/propertyTypes';
import { uploadListingPhoto } from '../services/storageService';
import { findNearestLandmarkRealtime } from '../services/landmarkService';
import { verifyPropertyImageWithAi } from '../services/aiImageDetectionService';
import { 
  getVisayasProvinces, 
  getCitiesForProvince, 
  getBarangaysForCity, 
  getCoordinatesForCity 
} from '../utils/visayasLocations';
import { formatCapitalizedName } from '../utils/nameFormatter';
import { toFriendlyErrorMessage } from '../utils/friendlyError';
import { createNotification } from '../services/notificationService';
import { getMessagesForUser } from '../services/messageService';

interface Props {
  currentUser: UserProfile;
  hostListings: BoardingHouseListing[];
  initialSubTab?: 'listings' | 'inquiries' | 'messages' | 'create';
  editingListing?: BoardingHouseListing | null;
  onClearEditingListing?: () => void;
  onRefresh: () => void;
  onSelectListing: (listing: BoardingHouseListing) => void;
}

const ROOM_CATEGORY_OPTIONS = [
  'Single Private Room (1 Bed)',
  'Double Sharing Room (2 Beds)',
  'Triple Sharing Room (3 Beds)',
  'Quad Sharing / 4-Bed Dormitory',
  '6-Bed Bedspace Room',
  '8-Bed Bedspace Room',
  'Air-Conditioned Room',
  'Standard Fan Room',
  'Studio Type Unit',
  'Master Bedroom with Private CR',
  'Others (Custom Name)',
];

export const HostDashboard: React.FC<Props> = ({
  currentUser,
  hostListings,
  initialSubTab = 'listings',
  editingListing = null,
  onClearEditingListing,
  onRefresh,
  onSelectListing,
}) => {
  const [activeTab, setActiveTab] = useState<'listings' | 'inquiries' | 'messages' | 'create'>(initialSubTab);
  const [unreadMessagesCount, setUnreadMessagesCount] = useState(0);
  const [updatingAvailabilityId, setUpdatingAvailabilityId] = useState<string | null>(null);

  // Sync when initialSubTab changes
  useEffect(() => {
    if (initialSubTab) {
      setActiveTab(initialSubTab);
    }
  }, [initialSubTab]);

  // Fetch initial unread direct message count for the Messages tab badge
  useEffect(() => {
    let cancelled = false;
    getMessagesForUser(currentUser.id)
      .then((rows) => {
        if (!cancelled) {
          setUnreadMessagesCount(rows.filter((m) => m.receiverId === currentUser.id && !m.isRead).length);
        }
      })
      .catch(() => {});
    return () => {
      cancelled = true;
    };
  }, [currentUser.id]);

  const [inquiries, setInquiries] = useState<Inquiry[]>(() => 
    storageService.getInquiriesForUser(currentUser.id, 'host')
  );
  type InquirySegment = 'all' | 'confirmed' | 'scheduled' | 'direct_message' | 'cancel';
  const [inquirySegment, setInquirySegment] = useState<InquirySegment>('all');
  const [activeMessageInquiry, setActiveMessageInquiry] = useState<Inquiry | null>(null);

  // Stay Confirmation Modal State for Host
  const [confirmingInquiry, setConfirmingInquiry] = useState<Inquiry | null>(null);
  const [selectedConfirmRoomId, setSelectedConfirmRoomId] = useState<string>('');
  const [confirmStayNote, setConfirmStayNote] = useState<string>('');

  const reloadInquiries = () => {
    const data = storageService.getInquiriesForUser(currentUser.id, 'host');
    setInquiries(data);
  };

  useEffect(() => {
    reloadInquiries();
  }, [currentUser.id, activeTab]);

  const [replyTextMap, setReplyTextMap] = useState<Record<string, string>>({});
  const [feedbackMsg, setFeedbackMsg] = useState<string | null>(null);
  const [errorMsg, setErrorMsg] = useState<string | null>(null);
  const [showPhotoUrlInput, setShowPhotoUrlInput] = useState(false);
  const [photoUrlInput, setPhotoUrlInput] = useState('');

  const showError = (message: string) => {
    setErrorMsg(message);
    setTimeout(() => setErrorMsg(prev => (prev === message ? null : prev)), 5000);
  };

  // Quick Bed Editor State
  const [editingBedRoomId, setEditingBedRoomId] = useState<string | null>(null);
  const [tempBedValue, setTempBedValue] = useState<number>(0);
  const [isSubmittingDraft, setIsSubmittingDraft] = useState(false);
  const [submitProgress, setSubmitProgress] = useState(0);
  const [submitStatusLabel, setSubmitStatusLabel] = useState('');

  // Editing Property State (Update Details)
  const [editingListingId, setEditingListingId] = useState<string | null>(null);

  // Deleting Property State
  const [listingToDelete, setListingToDelete] = useState<BoardingHouseListing | null>(null);
  const [isDeleting, setIsDeleting] = useState(false);

  // AI Image Detection Status
  const [aiScanStatus, setAiScanStatus] = useState<string | null>(null);
  const [aiScanError, setAiScanError] = useState<string | null>(null);

  // =========================================================
  // REFINED SPECIFIC DRAFT WIZARD FORM STATE
  // =========================================================
  const [draftTitle, setDraftTitle] = useState('');
  const [draftPropertyType, setDraftPropertyType] = useState<PropertyType>('Boarding House');
  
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
  const [draftOwnership, setDraftOwnership] = useState<string>('owner');
  const [draftCustomOwnership, setDraftCustomOwnership] = useState('');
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
  const [specWifiType, setSpecWifiType] = useState<'line_fiber' | 'piso_wifi' | 'no_wifi' | 'others'>('line_fiber');
  const [specWifiCustomType, setSpecWifiCustomType] = useState('');
  const [specWifiCost, setSpecWifiCost] = useState<'included' | 'additional_amount' | 'piso_coin' | 'others'>('included');
  const [specWifiExtraAmount, setSpecWifiExtraAmount] = useState('₱150 / month');
  const [specWifiCustomCost, setSpecWifiCustomCost] = useState('');

  // 3. Water Connection & Supply
  const [specWaterAvailable, setSpecWaterAvailable] = useState<'yes' | 'no'>('yes');
  const [specWaterLossDaily, setSpecWaterLossDaily] = useState<'no' | 'yes' | 'occasional'>('no');
  const [specWaterLossTime, setSpecWaterLossTime] = useState('');
  const [specWaterBilling, setSpecWaterBilling] = useState('Free / Included in Rent');
  const [specCustomWaterBilling, setCustomWaterBilling] = useState('');
  const [specDrinkingWater, setSpecDrinkingWater] = useState('Free Purified Alkaline Water Dispenser provided');
  const [specCustomDrinkingWater, setCustomDrinkingWater] = useState('');
  const [specNearestWaterStation, setSpecNearestWaterStation] = useState('');

  // 4. Electricity & Appliances
  const [specElectricityBilling, setSpecElectricityBilling] = useState('Individual Digital Submeter per room (pay actual kWh used)');
  const [specCustomElectricityBilling, setCustomElectricityBilling] = useState('');
  const [specElectricityRate, setSpecElectricityRate] = useState('₱16 / kWh');
  const [specCustomElectricityRate, setCustomElectricityRate] = useState('');
  const [specAllowedAppliances, setSpecAllowedAppliances] = useState<string[]>([
    'Laptop & Phone Chargers',
    'Rice Cooker',
    'Electric Kettle',
    'Mini Refrigerator'
  ]);
  const [specCustomApplianceInput, setSpecCustomApplianceInput] = useState('');

  // 5. Road Proximity, Highway Access & Transport
  const [specRoadProximity, setSpecRoadProximity] = useState('1-2 minutes walk from National Highway (approx 120m)');
  const [specCustomRoadProximity, setCustomRoadProximity] = useState('');
  const [specPublicTransport, setSpecPublicTransport] = useState<string[]>([
    'Jeepney & Modern PUJ route passing nearby',
    'Tricycle terminal at corner',
    'Habal-habal stand nearby'
  ]);
  const [specNearbyHubs, setSpecNearbyHubs] = useState<string[]>([
    'Near IT Park / Business / Industrial Hub',
    'Near 24/7 Convenience Store (7-Eleven / Uncle John\'s)',
    'Near Public Market & Mall'
  ]);
  const [specCustomNearbyHub, setSpecCustomNearbyHub] = useState('');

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

  // Advance Rent, Security Deposit & Refundability (Questions for Host)
  const [draftAdvanceMonths, setDraftAdvanceMonths] = useState<number>(1);
  const [draftHasSecurityDeposit, setDraftHasSecurityDeposit] = useState<'yes' | 'no'>('yes');
  const [draftSecurityDepositAmount, setDraftSecurityDepositAmount] = useState<number>(3000);
  const [draftDepositRefundable, setDraftDepositRefundable] = useState<'refundable' | 'non_refundable' | 'conditional'>('refundable');
  const [draftDepositTerms, setDraftDepositTerms] = useState<string>('Refundable within 7-15 days after move-out clearance and room inspection');

  // Gender Policy & Simple Detail for Renters (Question for Host)
  const [draftGenderPolicy, setDraftGenderPolicy] = useState<'all' | 'female_only' | 'male_only' | 'coed_separate_rooms'>('female_only');
  const [draftGenderPolicyDetail, setDraftGenderPolicyDetail] = useState<string>('Female only boarding house. Exclusively for women students and working professionals. Strictly no male visitors inside bedrooms.');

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
  const [isUploadingPhotos, setIsUploadingPhotos] = useState(false);

  // Sync with editingListing prop if provided
  useEffect(() => {
    if (editingListing) {
      handleStartEditListing(editingListing);
    }
  }, [editingListing]);

  const handleStartEditListing = (listing: BoardingHouseListing) => {
    setEditingListingId(listing.id);
    setDraftTitle(listing.title);
    setDraftPropertyType(normalizePropertyType(listing.propertyType));
    setDraftProvince(listing.province || 'Cebu');
    setDraftCity(listing.city || 'Lapu-Lapu City');
    setDraftBarangay(listing.barangay || 'Pajo');
    setDraftLandmark(listing.nearbyLandmark || '');
    setDraftExactAddress(listing.privateVerification?.exactAddress || '');
    setDraftPhone(listing.hostPhone || currentUser.phone || '+63 919 720 8831');
    if (listing.photos && listing.photos.length > 0) {
      setDraftPhotos(listing.photos);
    }
    if (listing.rooms && listing.rooms.length > 0) {
      setDraftRooms(listing.rooms);
    }
    if (listing.specifications) {
      if (listing.specifications.curfewRule) setRuleCurfew(listing.specifications.curfewRule);
      if (listing.specifications.visitorsRule) setRuleVisitors(listing.specifications.visitorsRule);
      if (listing.specifications.cookingRule) setRuleCooking(listing.specifications.cookingRule);
      if (listing.specifications.laundryRule) setRuleLaundry(listing.specifications.laundryRule);
      if (listing.specifications.smokingRule) setRuleSmoking(listing.specifications.smokingRule);
      if (listing.specifications.petsRule) setRulePets(listing.specifications.petsRule);
      if (listing.specifications.quietHoursRule) setRuleQuietHours(listing.specifications.quietHoursRule);
      if (listing.specifications.roadProximity) setSpecRoadProximity(listing.specifications.roadProximity);
      if (listing.specifications.wifiDetails) {
        if (listing.specifications.wifiDetails.toLowerCase().includes('piso')) {
          setSpecWifiType('piso_wifi');
        } else if (listing.specifications.wifiDetails.toLowerCase().includes('no')) {
          setSpecWifiType('no_wifi');
        } else {
          setSpecWifiType('line_fiber');
        }
      }
    }
    // Financial Terms & Policies
    setDraftAdvanceMonths(listing.advanceRentMonths !== undefined ? listing.advanceRentMonths : 1);
    setDraftHasSecurityDeposit(listing.securityDepositAmount === 0 ? 'no' : 'yes');
    setDraftSecurityDepositAmount(listing.securityDepositAmount !== undefined ? listing.securityDepositAmount : 3000);
    setDraftDepositRefundable(listing.isSecurityDepositRefundable === false ? 'non_refundable' : 'refundable');
    setDraftDepositTerms(listing.securityDepositTerms || 'Refundable within 7-15 days after move-out clearance and room inspection');

    // Gender Policy & Renter Simple Detail
    const policy = (listing.genderPolicy as any) || listing.rooms?.[0]?.genderRule || 'female_only';
    setDraftGenderPolicy(policy === 'all' ? 'all' : policy === 'male_only' ? 'male_only' : policy === 'coed_separate_rooms' ? 'coed_separate_rooms' : 'female_only');
    setDraftGenderPolicyDetail(listing.genderPolicyDetail || (policy === 'male_only' ? 'Exclusively for male boarders, students, and workers.' : policy === 'female_only' ? 'Female only boarding house. Exclusively for women students and working professionals. Strictly no male visitors inside bedrooms.' : 'Open to all genders (students, interns, and workers welcome).'));

    setActiveTab('create');
    setFeedbackMsg(`Editing property details for "${listing.title}". Make any changes and click "Save & Update Property Details".`);
  };

  const handleCancelEdit = () => {
    setEditingListingId(null);
    onClearEditingListing?.();
    setActiveTab('listings');
  };

  const handleConfirmDelete = async () => {
    if (!listingToDelete) return;
    setIsDeleting(true);
    try {
      await storageService.deleteListing(listingToDelete.id, currentUser);
      setFeedbackMsg(`Successfully deleted "${listingToDelete.title}". All rooms, beds, and records removed.`);
      setListingToDelete(null);
      setTimeout(() => setFeedbackMsg(null), 3500);
      onRefresh();
    } catch (err: any) {
      showError(toFriendlyErrorMessage(err?.message || 'Failed to delete property'));
    } finally {
      setIsDeleting(false);
    }
  };

  const handleImageUpload = async (e: React.ChangeEvent<HTMLInputElement>) => {
    const files = e.target.files;
    if (!files || files.length === 0) return;

    setIsUploadingPhotos(true);
    setAiScanError(null);
    setAiScanStatus('AI Content Scanner: Analyzing photos to verify house and furniture content...');
    const tempListingId = `bh-draft-${Date.now()}`;

    try {
      for (const file of Array.from(files)) {
        setAiScanStatus(`AI Scanner is evaluating "${file.name}"...`);
        // 1. Run Free AI Image Detection to verify house or furniture content
        const aiCheck = await verifyPropertyImageWithAi(file);

        if (!aiCheck.isValidPropertyImage) {
          setAiScanError(
            `Photo Rejected: "${file.name}" was identified as ${aiCheck.detectedCategory} (${aiCheck.reason}). Balay-Inn only accepts photos of the house exterior, rooms, comfort rooms, kitchens, or furniture.`
          );
          // Block unrelated picture from being added!
          continue;
        }

        // 2. Picture passed AI verification! Proceed to upload
        try {
          // Attempt direct upload to Supabase Storage bucket 'listing-photos'
          const result = await uploadListingPhoto(file, tempListingId);
          if (result && result.photoUrl) {
            setDraftPhotos((prev) => [...prev, result.photoUrl]);
            setFeedbackMsg(`✓ AI Verified Photo: "${file.name}" added as ${aiCheck.detectedCategory}!`);
            continue;
          }
        } catch (storageErr: any) {
          console.error('Supabase storage upload failed:', storageErr);
          setAiScanError(
            toFriendlyErrorMessage(
              storageErr?.message || `Failed to upload "${file.name}". Please check your connection and try again.`
            )
          );
        }
      }
    } finally {
      setIsUploadingPhotos(false);
      setAiScanStatus(null);
      e.target.value = '';
    }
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

  const handleSubmitPhotoUrl = async () => {
    const trimmed = photoUrlInput.trim();
    if (!trimmed) return;
    if (!/^https?:\/\//i.test(trimmed)) {
      setAiScanError('Please enter a valid http:// or https:// image URL.');
      return;
    }

    setIsUploadingPhotos(true);
    setAiScanError(null);
    setAiScanStatus('AI Scanner is verifying image URL...');

    try {
      const aiCheck = await verifyPropertyImageWithAi(trimmed, 'image_url.jpg');
      if (!aiCheck.isValidPropertyImage) {
        setAiScanError(`Photo Rejected: Image URL was identified as ${aiCheck.detectedCategory} (${aiCheck.reason}). Please provide an image of the boarding house or room.`);
        return;
      }
      setDraftPhotos((prev) => [...prev, trimmed]);
      setPhotoUrlInput('');
      setShowPhotoUrlInput(false);
      setFeedbackMsg(`✓ AI Verified: Image URL accepted as ${aiCheck.detectedCategory}!`);
    } catch (err: any) {
      setAiScanError(toFriendlyErrorMessage(err?.message || 'Could not verify the image URL.'));
    } finally {
      setIsUploadingPhotos(false);
      setAiScanStatus(null);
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
      showError(toFriendlyErrorMessage(err?.message || 'Failed to update beds'));
    }
  };

  const handleTogglePropertyFull = async (listing: BoardingHouseListing) => {
    const isCurrentlyFull = (listing.totalAvailableBeds || 0) <= 0;
    const markAsFull = !isCurrentlyFull;
    setUpdatingAvailabilityId(listing.id);
    try {
      const updated = await storageService.setPropertyAvailability(listing.id, markAsFull, currentUser);
      setFeedbackMsg(
        markAsFull
          ? `"${updated.title}" is now marked as Already Filled (no available rooms). You can reopen availability anytime.`
          : `"${updated.title}" is now marked as Available again (${updated.totalAvailableBeds} ${updated.totalAvailableBeds === 1 ? 'bed' : 'beds'} open).`
      );
      setTimeout(() => setFeedbackMsg(null), 4500);
      onRefresh();
    } catch (err: any) {
      showError(toFriendlyErrorMessage(err?.message || 'Could not update property availability.'));
    } finally {
      setUpdatingAvailabilityId(null);
    }
  };

  const handleReplyInquiry = async (inquiryId: string, customText?: string, rethrow = false) => {
    const text = customText !== undefined ? customText : replyTextMap[inquiryId];
    if (!text?.trim()) return;

    try {
      const updated = await storageService.replyToInquiry(inquiryId, text.trim(), currentUser);
      const updatedList = storageService.getInquiriesForUser(currentUser.id, 'host');
      setInquiries(updatedList);
      setActiveMessageInquiry(prev => (prev && prev.id === inquiryId ? updated : prev));
      setReplyTextMap(prev => ({ ...prev, [inquiryId]: '' }));
      setFeedbackMsg('Replied to renter successfully!');
      setTimeout(() => setFeedbackMsg(null), 3000);
    } catch (err: any) {
      const friendly = toFriendlyErrorMessage(err?.message || 'Failed to reply');
      showError(friendly);
      if (rethrow) {
        throw new Error(friendly);
      }
    }
  };

  const handleOpenConfirmStay = (inq: Inquiry) => {
    const listing = hostListings.find(l => l.id === inq.listingId) || 
      storageService.getListings('host').find(l => l.id === inq.listingId);
    
    // Pick first room with available beds > 0, or first room
    const targetRoom = listing?.rooms.find(r => r.availableBeds > 0) || listing?.rooms[0];
    setSelectedConfirmRoomId(targetRoom?.id || inq.roomId || '');
    setConfirmStayNote('');
    setConfirmingInquiry(inq);
  };

  const handleExecuteConfirmStay = async () => {
    if (!confirmingInquiry) return;

    try {
      storageService.confirmStay(confirmingInquiry.id, currentUser, selectedConfirmRoomId || undefined);
      if (confirmStayNote.trim()) {
        await storageService.replyToInquiry(confirmingInquiry.id, confirmStayNote.trim(), currentUser);
      }
      reloadInquiries();
      onRefresh();
      setFeedbackMsg(`Stay confirmed for ${confirmingInquiry.renterName}! 1 bed deducted and renter notified.`);
      setTimeout(() => setFeedbackMsg(null), 5000);
      setConfirmingInquiry(null);
    } catch (err: any) {
      showError(toFriendlyErrorMessage(err?.message || 'Failed to confirm stay'));
    }
  };

  const handleDismissHostNotification = (inquiryId: string) => {
    try {
      storageService.dismissInquiryNotification(inquiryId, 'host');
      reloadInquiries();
    } catch (err: any) {
      console.warn('Error dismissing host notification:', err);
    }
  };

  const handleFillSampleData = () => {
    setDraftTitle('Sunrise Mactan Bedspace & Dorm');
    setDraftPropertyType('Boarding House');
    setDraftProvince('Cebu');
    setDraftCity('Lapu-Lapu City');
    setDraftBarangay('Pajo');
    setDraftLandmark('Near Gaisano Island Mall Mactan');
    setDraftExactAddress('124 Sangi Road, Pajo, Lapu-Lapu City, Cebu');
    setDraftOwnership('owner');
    setDraftPhone(currentUser.phone || '+63 919 720 8831');
    setSpecRoomType('Air-Conditioned Room');
    setSpecBathroomType('Private en-suite CR');
    setSpecWifiType('line_fiber');
    setSpecWifiCost('included');
    setSpecWaterAvailable('yes');
    setSpecWaterLossDaily('no');
    setSpecWaterBilling('Free / Included in Rent');
    setSpecDrinkingWater('Purified Water Dispenser Provided (Free for all tenants)');
    setSpecNearestWaterStation('AquaPure Refilling Station, 50m away');
    setSpecElectricityBilling('Individual Digital Submeter per Room');
    setSpecElectricityRate('Official VECO/MECO rate (₱12 - ₱14 / kWh)');
    setSpecAllowedAppliances(['Electric fan (Desk/Stand)', 'Laptop & Phone chargers', 'Study lamp', 'Small rice cooker (1.0L)']);
    setSpecRoadProximity('Along Highway / Main Road');
    setSpecPublicTransport(['Jeepney Route directly in front', 'Tricycle terminal within 1-minute walk', 'Habal-habal / Angkas / MoveIt stand']);
    setSpecNearbyHubs(['Walking distance to public market', 'Near 7-Eleven / convenience store', 'Near Laundry shop']);
    setDraftAdvanceMonths(1);
    setDraftHasSecurityDeposit('yes');
    setDraftSecurityDepositAmount(3000);
    setDraftDepositRefundable('refundable');
    setDraftDepositTerms('Refundable within 7 days after move-out inspection and utility bills clearance');
    setDraftGenderPolicy('female_only');
    setDraftGenderPolicyDetail('Female only boarding house. Exclusively for women students and working professionals. Strictly no male visitors inside bedrooms.');
    setDraftPhotos([
      'https://images.unsplash.com/photo-1555854877-bab0e564b8d5?auto=format&fit=crop&w=1000&q=80',
      'https://images.unsplash.com/photo-1595526114035-0d45ed16cfbf?auto=format&fit=crop&w=1000&q=80',
      'https://images.unsplash.com/photo-1522771739844-6a9f6d5f14af?auto=format&fit=crop&w=1000&q=80',
    ]);
  };

  const handleSubmitDraft = async (e: React.FormEvent) => {
    e.preventDefault();
    const finalBarangay = isCustomBarangay ? customBarangayInput.trim() : draftBarangay;

    if (!draftTitle.trim() || !finalBarangay || !draftExactAddress.trim()) {
      showError('Please fill out the property name, barangay, and exact address for verification.');
      return;
    }

    // Synthesize structured descriptions from the updated specific answers
    let finalWifiDescription = '';
    if (specWifiType === 'line_fiber') finalWifiDescription = 'Yes (Line Fiber)';
    else if (specWifiType === 'piso_wifi') finalWifiDescription = 'Yes (Piso WiFi)';
    else if (specWifiType === 'no_wifi') finalWifiDescription = 'No Internet Connection';
    else finalWifiDescription = specWifiCustomType.trim() ? `Others: ${specWifiCustomType.trim()}` : 'Custom WiFi';

    let finalWifiBilling = '';
    if (specWifiCost === 'included') finalWifiBilling = 'Part of Rent (Included)';
    else if (specWifiCost === 'additional_amount') finalWifiBilling = `Add Amount: ${specWifiExtraAmount.trim() || 'Extra monthly fee'}`;
    else if (specWifiCost === 'piso_coin') finalWifiBilling = 'Piso WiFi (Coin slot / Voucher)';
    else finalWifiBilling = specWifiCustomCost.trim() ? `Others: ${specWifiCustomCost.trim()}` : 'Custom billing';

    const finalWaterSupply = specWaterAvailable === 'yes' ? 'Yes (Active connection)' : 'No (Limited / No direct supply)';
    let finalWaterLoss = '';
    if (specWaterLossDaily === 'no') finalWaterLoss = 'No daily water loss (24/7 continuous)';
    else if (specWaterLossDaily === 'yes') finalWaterLoss = `Daily scheduled interruption${specWaterLossTime.trim() ? ` at ${specWaterLossTime.trim()}` : ''}`;
    else finalWaterLoss = `Occasional / Unscheduled only${specWaterLossTime.trim() ? ` (${specWaterLossTime.trim()})` : ''}`;

    const finalWaterBilling = specWaterBilling === 'Others' && specCustomWaterBilling.trim() ? specCustomWaterBilling.trim() : specWaterBilling;
    const finalDrinkingWater = specDrinkingWater === 'Others' && specCustomDrinkingWater.trim() ? specCustomDrinkingWater.trim() : specDrinkingWater;

    const finalElectricityBilling = specElectricityBilling === 'Others' && specCustomElectricityBilling.trim() ? specCustomElectricityBilling.trim() : specElectricityBilling;
    const finalElectricityRate = specElectricityRate === 'Others' && specCustomElectricityRate.trim() ? specCustomElectricityRate.trim() : specElectricityRate;
    const combinedAppliances = [...specAllowedAppliances];
    if (specCustomApplianceInput.trim()) {
      combinedAppliances.push(specCustomApplianceInput.trim());
    }

    const finalRoadProximity = specRoadProximity === 'Others' && specCustomRoadProximity.trim() ? specCustomRoadProximity.trim() : specRoadProximity;

    let finalOwnershipLabel = draftOwnership;
    if (draftOwnership === 'owner') finalOwnershipLabel = 'Direct Property Owner (Title Deed / Tax Dec)';
    else if (draftOwnership === 'authorized_manager') finalOwnershipLabel = 'Authorized Property Manager (Notarized SPA)';
    else if (draftOwnership === 'caretaker') finalOwnershipLabel = 'Authorized Caretaker / Relative';
    else if (draftOwnership === 'master_tenant') finalOwnershipLabel = 'Master Tenant / Sublessor with Consent';
    else if (draftOwnership === 'others') finalOwnershipLabel = draftCustomOwnership.trim() ? `Other Authority: ${draftCustomOwnership.trim()}` : 'Other Legal Authority';

    const generatedShortDesc = `${specRoomType} · ${finalRoadProximity}. Features ${finalWifiDescription} (${finalWifiBilling}) & Water Supply: ${finalWaterSupply}.`;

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
      `• Internet: ${finalWifiDescription}`,
      `• Billing: ${finalWifiBilling}`,
      ``,
      `💧 WATER SUPPLY & DRINKING WATER:`,
      `• Water Supply Available: ${finalWaterSupply}`,
      `• Daily Water Interruption: ${finalWaterLoss}`,
      `• Water Billing: ${finalWaterBilling}`,
      `• Drinking Water Station: ${finalDrinkingWater}`,
      specNearestWaterStation.trim() ? `• Nearest Refilling Station: ${specNearestWaterStation.trim()}` : null,
      ``,
      `⚡ ELECTRICITY & UTILITIES:`,
      `• Metering: ${finalElectricityBilling}`,
      `• Rate per kWh: ${finalElectricityRate}`,
      `• Permitted Appliances: ${combinedAppliances.length > 0 ? combinedAppliances.join(', ') : 'None specified'}`,
      ``,
      `📍 LOCATION & ACCESSIBILITY:`,
      `• Proximity to Highway: ${finalRoadProximity}`,
      `• Public Transport: ${specPublicTransport.join(', ')}`,
      `• Nearby Hubs: ${specNearbyHubs.join(', ')}${specCustomNearbyHub.trim() ? `, ${specCustomNearbyHub.trim()}` : ''}`,
      draftLandmark ? `• Landmarks: ${draftLandmark}` : null,
      ``,
      `🛡️ HOST LEGAL AUTHORITY:`,
      `• Authority: ${finalOwnershipLabel}`,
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
      specWifiType !== 'no_wifi' ? (specWifiType === 'piso_wifi' ? 'Piso WiFi Access' : 'Fiber WiFi Internet') : null,
      specRoomType.includes('Aircon') ? 'Air Conditioning' : 'Wall/Ceiling Fan',
      specBathroomType.includes('Private') ? 'Private Bathroom' : 'Shared Clean CR',
      finalDrinkingWater.toLowerCase().includes('dispenser') ? 'Purified Drinking Water Dispenser' : null,
      finalElectricityBilling.toLowerCase().includes('submeter') ? 'Submetered Electricity' : null,
      'Shared Kitchen',
      !specFurnishings.includes('Not Applicable / Bare Room (No Furnishings)') && specFurnishings.includes('Bed frame with URATEX foam') ? 'Bed & Mattress Included' : null,
      !specFurnishings.includes('Not Applicable / Bare Room (No Furnishings)') && specFurnishings.includes('Study desk & chair') ? 'Study Desk & Chair' : null,
      !specFurnishings.includes('Not Applicable / Bare Room (No Furnishings)') && specFurnishings.includes('Clothes cabinet / locker with padlock hasp') ? 'Locker / Closet' : null,
      specWaterAvailable === 'yes' ? 'Reliable Water Supply' : null,
      '24/7 CCTV Security',
    ])).filter(Boolean) as string[];

    const coords = getCoordinatesForCity(draftProvince, draftCity);

    setIsSubmittingDraft(true);
    setSubmitProgress(20);
    setSubmitStatusLabel('Preparing property details...');
    try {
      if (editingListingId) {
        setSubmitProgress(50);
        setSubmitStatusLabel('Saving your property changes...');
        // Update existing listing details
        const { listing: updatedListing, supabaseSuccess, error: supabaseError } = await storageService.updateListingDetails(
          editingListingId,
          {
            title: draftTitle.trim(),
            propertyType: draftPropertyType,
            shortDescription: generatedShortDesc,
            fullDescription: generatedFullDesc,
            hostPhone: draftPhone,
            barangay: finalBarangay,
            city: draftCity,
            province: draftProvince,
            nearbyLandmark: draftLandmark.trim() || `${finalRoadProximity}`,
            latitude: (typeof coords?.lat === 'number' && !isNaN(coords.lat) ? coords.lat : 10.3157),
            longitude: (typeof coords?.lng === 'number' && !isNaN(coords.lng) ? coords.lng : 123.8854),
            amenities: generatedAmenities,
            houseRules: generatedHouseRules,
            specifications: {
              roomDescription: `${specRoomType} · ${specBathroomType}`,
              wifiDetails: `${finalWifiDescription} · ${finalWifiBilling}`,
              waterDetails: `Supply: ${finalWaterSupply} (${finalWaterLoss}) · Billing: ${finalWaterBilling}`,
              electricityDetails: `${finalElectricityBilling} (${finalElectricityRate})`,
              roadProximity: finalRoadProximity,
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
            ],
            genderPolicy: draftGenderPolicy,
            genderPolicyDetail: draftGenderPolicyDetail.trim(),
            advanceRentMonths: draftAdvanceMonths,
            securityDepositAmount: draftHasSecurityDeposit === 'yes' ? draftSecurityDepositAmount : 0,
            isSecurityDepositRefundable: draftDepositRefundable !== 'non_refundable',
            securityDepositTerms: draftDepositRefundable === 'non_refundable' ? 'Non-refundable' : draftDepositTerms.trim(),
            rooms: draftRooms.map(r => ({
              ...r,
              genderRule: draftGenderPolicy === 'female_only' ? 'female_only' : draftGenderPolicy === 'male_only' ? 'male_only' : 'all',
              advanceRentMonths: draftAdvanceMonths,
              securityDeposit: draftHasSecurityDeposit === 'yes' ? draftSecurityDepositAmount : 0,
            })),
          },
          currentUser
        );

        setSubmitProgress(85);
        setSubmitStatusLabel('Refreshing your listings...');
        await storageService.refreshListingsFromSupabase();
        setSubmitProgress(100);
        setSubmitStatusLabel('All changes saved!');

        if (supabaseSuccess) {
          setFeedbackMsg(`✓ Successfully updated all property details for "${updatedListing.title}"! Changes are live across all roles.`);
        } else {
          setFeedbackMsg(`✓ Updated "${updatedListing.title}"! Changes saved successfully.`);
        }

        setEditingListingId(null);
        onClearEditingListing?.();
        setActiveTab('listings');
        onRefresh();
        return;
      }

      setSubmitProgress(50);
      setSubmitStatusLabel('Submitting property for review...');
      const { listing: newListing, supabaseSuccess, error: supabaseError } = await storageService.createListingDraft(
        {
          title: draftTitle.trim(),
          propertyType: draftPropertyType,
          shortDescription: generatedShortDesc,
          fullDescription: generatedFullDesc,
          isIllustrativeDemo: false,
          hostId: currentUser.id,
          hostName: formatCapitalizedName(currentUser.name),
          hostPhone: draftPhone,
          hostJoinedDate: new Date().toISOString(),
          hostResponseTime: 'Within 1 hour',
          barangay: finalBarangay,
          city: draftCity,
          province: draftProvince,
          nearbyLandmark: draftLandmark.trim() || `${finalRoadProximity}`,
          latitude: (typeof coords?.lat === 'number' && !isNaN(coords.lat) ? coords.lat : 10.3157) + (Math.random() - 0.5) * 0.005,
          longitude: (typeof coords?.lng === 'number' && !isNaN(coords.lng) ? coords.lng : 123.8854) + (Math.random() - 0.5) * 0.005,
          privateVerification: {
            exactAddress: draftExactAddress.trim(),
            hostFullName: formatCapitalizedName(currentUser.name),
            hostPhone: draftPhone,
            idDocumentName: `${draftIdType.toLowerCase().replace(/\s+/g, '_')}_${currentUser.name.toLowerCase().replace(/\s+/g, '_')}.pdf`,
            idDocumentType: draftIdType,
            authorizationDocName: draftOwnership === 'owner' ? 'land_title_deed.pdf' : 'notarized_management_spa.pdf',
            isOwner: draftOwnership === 'owner',
            managerAuthorizationProof: draftOwnership === 'authorized_manager'
              ? 'Notarized Management Agreement'
              : (draftOwnership !== 'owner' ? finalOwnershipLabel : undefined),
            recentPropertyPhotoName: 'facade_recent_photo.jpg',
            notesToAdmin: `Draft verified in ${finalBarangay}, ${draftCity}, ${draftProvince}. Authority: ${finalOwnershipLabel}.`,
          },
          minMonthlyRent: draftRooms.length > 0 ? Math.min(...draftRooms.map(r => r.monthlyRent)) : 3000,
          maxMonthlyRent: draftRooms.length > 0 ? Math.max(...draftRooms.map(r => r.monthlyRent)) : 3000,
          amenities: generatedAmenities,
          houseRules: generatedHouseRules,
          specifications: {
            roomDescription: `${specRoomType} · ${specBathroomType}`,
            wifiDetails: `${finalWifiDescription} · ${finalWifiBilling}`,
            waterDetails: `Supply: ${finalWaterSupply} (${finalWaterLoss}) · Billing: ${finalWaterBilling}`,
            electricityDetails: `${finalElectricityBilling} (${finalElectricityRate})`,
            roadProximity: finalRoadProximity,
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
          genderPolicy: draftGenderPolicy,
          genderPolicyDetail: draftGenderPolicyDetail.trim(),
          advanceRentMonths: draftAdvanceMonths,
          securityDepositAmount: draftHasSecurityDeposit === 'yes' ? draftSecurityDepositAmount : 0,
          isSecurityDepositRefundable: draftDepositRefundable !== 'non_refundable',
          securityDepositTerms: draftDepositRefundable === 'non_refundable' ? 'Non-refundable' : draftDepositTerms.trim(),
          rooms: draftRooms.map(r => ({
            ...r,
            genderRule: draftGenderPolicy === 'female_only' ? 'female_only' : draftGenderPolicy === 'male_only' ? 'male_only' : 'all',
            advanceRentMonths: draftAdvanceMonths,
            securityDeposit: draftHasSecurityDeposit === 'yes' ? draftSecurityDepositAmount : 0,
          })),
          verifications: {
            hostIdentity: true,
            hostIdentityType: draftIdType,
            authorizationToList: false,
            propertyLocation: false,
            listingDetails: false,
          },
        },
        currentUser,
        'unverified'
      );

      setSubmitProgress(80);
      setSubmitStatusLabel('Finalizing submission and syncing listings...');
      // Re-fetch latest listings
      await storageService.refreshListingsFromSupabase();

      // Record an in-app notification confirming submission
      void createNotification({
        userId: currentUser.id,
        propertyId: newListing.id,
        recipientRole: 'host',
        title: 'Property Submitted for Review',
        message: `"${newListing.title}" has been submitted. A notification will be sent in the app when your property is live.`,
        category: 'SYSTEM',
        metadata: { listingTitle: newListing.title, status: 'pending_verification' },
      });

      setSubmitProgress(100);
      setSubmitStatusLabel('Submitted!');

      setFeedbackMsg(
        supabaseSuccess
          ? `Property "${newListing.title}" submitted! A notification will be sent in the app when your property is live.`
          : `Property "${newListing.title}" saved! A notification will be sent in the app when your property is live.`
      );
      setActiveTab('listings');
      onRefresh();
    } catch (err: any) {
      showError(toFriendlyErrorMessage(err?.message || 'Error publishing property. Please try again.'));
    } finally {
      setIsSubmittingDraft(false);
      setSubmitProgress(0);
      setSubmitStatusLabel('');
    }
  };

  // Pipeline counts
  const pendingCount = hostListings.filter(l => l.status === 'pending_verification' || l.status === 'unverified').length;
  const approvedCount = hostListings.filter(l => l.status === 'approved').length;

  return (
    <div className="space-y-6">
      {/* Header */}
      <div className="flex flex-col sm:flex-row sm:items-end justify-between gap-4 pb-1">
        <div>
          <h2 className="font-bold text-2xl text-[#1B365D] tracking-tight">Host Dashboard</h2>
          <p className="text-sm text-[#4A6B82] mt-1">
            Manage your listings, open beds, viewing requests, and messages.
          </p>
        </div>

        <button
          type="button"
          onClick={() => setActiveTab('create')}
          className="h-10 px-4 bg-[#1B365D] hover:bg-[#132846] text-white rounded-xl font-semibold text-xs flex items-center justify-center gap-1.5 transition-colors shrink-0 cursor-pointer whitespace-nowrap self-start sm:self-auto"
        >
          <Plus className="w-4 h-4 text-sky-200" />
          <span>Add property</span>
        </button>
      </div>

      {feedbackMsg && (
        <div className="px-4 py-3 bg-[#EAF2F8] border border-[#CFDEEA] rounded-xl text-xs text-[#1B365D] font-medium flex items-center gap-2.5">
          <CheckCircle2 className="w-4 h-4 text-[#4682B4] shrink-0" />
          <span>{feedbackMsg}</span>
        </div>
      )}

      {errorMsg && (
        <div className="px-4 py-3 bg-rose-50 border border-rose-200 rounded-xl text-xs text-rose-800 font-medium flex items-center justify-between gap-2.5">
          <div className="flex items-center gap-2">
            <AlertCircle className="w-4 h-4 text-rose-600 shrink-0" />
            <span>{errorMsg}</span>
          </div>
          <button
            type="button"
            onClick={() => setErrorMsg(null)}
            className="p-1 rounded-lg hover:bg-rose-100 text-rose-600 cursor-pointer"
            aria-label="Dismiss error"
          >
            <X className="w-3.5 h-3.5" />
          </button>
        </div>
      )}

      {/* Clean Underline Navigation Tabs */}
      <nav className="flex items-center gap-1 border-b border-[#CFDEEA] overflow-x-auto" aria-label="Host dashboard sections">
        <button
          type="button"
          onClick={() => setActiveTab('listings')}
          className={`px-3.5 py-2.5 text-xs font-semibold flex items-center gap-2 border-b-2 transition-colors whitespace-nowrap shrink-0 cursor-pointer ${
            activeTab === 'listings'
              ? 'border-[#1B365D] text-[#1B365D]'
              : 'border-transparent text-[#6F8796] hover:text-[#1B365D]'
          }`}
        >
          <Building className="w-3.5 h-3.5" />
          <span>Properties</span>
          <span className="text-[11px] font-normal text-[#6F8796] tabular-nums">({hostListings.length})</span>
        </button>

        <button
          type="button"
          onClick={() => setActiveTab('inquiries')}
          className={`px-3.5 py-2.5 text-xs font-semibold flex items-center gap-2 border-b-2 transition-colors whitespace-nowrap shrink-0 cursor-pointer ${
            activeTab === 'inquiries'
              ? 'border-[#1B365D] text-[#1B365D]'
              : 'border-transparent text-[#6F8796] hover:text-[#1B365D]'
          }`}
        >
          <Calendar className="w-3.5 h-3.5" />
          <span>Viewing requests</span>
          {inquiries.length > 0 && (
            <span className="text-[11px] font-normal text-[#6F8796] tabular-nums">({inquiries.length})</span>
          )}
        </button>

        <button
          type="button"
          onClick={() => setActiveTab('messages')}
          className={`px-3.5 py-2.5 text-xs font-semibold flex items-center gap-2 border-b-2 transition-colors whitespace-nowrap shrink-0 cursor-pointer ${
            activeTab === 'messages'
              ? 'border-[#1B365D] text-[#1B365D]'
              : 'border-transparent text-[#6F8796] hover:text-[#1B365D]'
          }`}
        >
          <MessageSquare className="w-3.5 h-3.5" />
          <span>Messages</span>
          {unreadMessagesCount > 0 && (
            <span className="min-w-[18px] h-[18px] px-1 rounded-full bg-rose-600 text-white text-[10px] font-bold flex items-center justify-center tabular-nums">
              {unreadMessagesCount}
            </span>
          )}
        </button>

        <button
          type="button"
          onClick={() => setActiveTab('create')}
          className={`px-3.5 py-2.5 text-xs font-semibold flex items-center gap-2 border-b-2 transition-colors whitespace-nowrap shrink-0 cursor-pointer ${
            activeTab === 'create'
              ? 'border-[#1B365D] text-[#1B365D]'
              : 'border-transparent text-[#6F8796] hover:text-[#1B365D]'
          }`}
        >
          <Plus className="w-3.5 h-3.5" />
          <span>{editingListingId ? 'Edit property' : 'Add property'}</span>
        </button>
      </nav>

      {/* Tab 1: Listings Overview & Live Bed Manager */}
      {activeTab === 'listings' && (
        <div className="space-y-5">
          {/* Unified Summary Strip */}
          <div className="bg-white rounded-2xl border border-[#CFDEEA] grid grid-cols-2 sm:grid-cols-4 divide-y sm:divide-y-0 sm:divide-x divide-[#EAF2F8]">
            <div className="p-4">
              <span className="text-xs text-[#6F8796] block">Total properties</span>
              <span className="text-2xl font-bold text-[#1B365D] tabular-nums mt-0.5 block">{hostListings.length}</span>
            </div>
            <div className="p-4">
              <span className="text-xs text-[#6F8796] block">Live &amp; verified</span>
              <span className="text-2xl font-bold text-[#4682B4] tabular-nums mt-0.5 block">{approvedCount}</span>
            </div>
            <div className="p-4">
              <span className="text-xs text-[#6F8796] block">Under review</span>
              <span className="text-2xl font-bold text-amber-700 tabular-nums mt-0.5 block">{pendingCount}</span>
            </div>
            <div className="p-4">
              <span className="text-xs text-[#6F8796] block">Open beds</span>
              <span className="text-2xl font-bold text-[#1B365D] tabular-nums mt-0.5 block">
                {hostListings.reduce((sum, l) => sum + (l.totalAvailableBeds || 0), 0)}
              </span>
            </div>
          </div>

          {hostListings.length === 0 ? (
            <div className="p-10 bg-white rounded-2xl border border-[#CFDEEA] text-center space-y-3">
              <Building className="w-9 h-9 text-[#8C9E92] mx-auto" />
              <div className="space-y-1">
                <h3 className="font-bold text-base text-[#1B365D]">No properties added yet</h3>
                <p className="text-xs text-[#4A6B82] max-w-sm mx-auto">
                  Add your first boarding house or apartment to start receiving viewing requests and messages.
                </p>
              </div>
              <button
                type="button"
                onClick={() => setActiveTab('create')}
                className="h-10 px-5 bg-[#1B365D] hover:bg-[#132846] text-white rounded-xl font-semibold text-xs inline-flex items-center gap-1.5 cursor-pointer"
              >
                <Plus className="w-3.5 h-3.5 text-sky-200" />
                <span>Add your first property</span>
              </button>
            </div>
          ) : (
            <div className="space-y-4">
              {hostListings.map(listing => {
                const isFull = (listing.totalAvailableBeds || 0) <= 0;
                const statusLabel =
                  listing.status === 'approved'
                    ? 'Verified & live'
                    : (listing.status === 'unverified' || listing.status === 'pending_verification')
                    ? 'Pending review'
                    : listing.status.replace('_', ' ');

                return (
                  <div
                    key={listing.id}
                    className="p-5 bg-white rounded-2xl border border-[#CFDEEA] space-y-4"
                  >
                    <div className="flex flex-col lg:flex-row lg:items-center justify-between gap-4">
                      <div className="flex items-start gap-3.5 min-w-0">
                        <img
                          src={listing.photos[0]}
                          alt={listing.title}
                          referrerPolicy="no-referrer"
                          className="w-16 h-16 rounded-xl object-cover border border-[#EAF2F8] bg-[#EAF2F8] shrink-0"
                        />
                        <div className="min-w-0 space-y-1">
                          <h4 className="font-bold text-base text-[#1B365D] truncate">{listing.title}</h4>
                          <p className="text-xs text-[#4A6B82]">
                            {listing.barangay}, {listing.city}, {listing.province}
                          </p>
                          <div className="flex flex-wrap items-center gap-x-2 gap-y-0.5 text-xs">
                            <span className="font-semibold text-[#1B365D] tabular-nums">
                              ₱{listing.minMonthlyRent.toLocaleString()}–₱{listing.maxMonthlyRent.toLocaleString()}/mo
                            </span>
                            <span className="text-[#CFDEEA]" aria-hidden="true">·</span>
                            <span className={listing.status === 'approved' ? 'text-[#4682B4] font-medium' : 'text-amber-700 font-medium'}>
                              {statusLabel}
                            </span>
                            <span className="text-[#CFDEEA]" aria-hidden="true">·</span>
                            <span className={isFull ? 'text-rose-700 font-semibold' : 'text-emerald-700 font-medium'}>
                              {isFull ? 'Already filled' : `${listing.totalAvailableBeds} open ${listing.totalAvailableBeds === 1 ? 'bed' : 'beds'}`}
                            </span>
                          </div>
                        </div>
                      </div>

                      <div className="flex items-center gap-2 flex-wrap shrink-0">
                        <button
                          type="button"
                          onClick={() => handleTogglePropertyFull(listing)}
                          disabled={updatingAvailabilityId === listing.id}
                          className={`h-9 px-3.5 rounded-xl text-xs font-semibold flex items-center gap-1.5 transition-colors cursor-pointer disabled:opacity-60 whitespace-nowrap ${
                            isFull
                              ? 'bg-[#1B365D] hover:bg-[#132846] text-white'
                              : 'bg-[#EAF2F8] hover:bg-[#D5E5F2] text-[#1B365D]'
                          }`}
                          title={isFull ? 'Reopen availability for renters' : 'Mark this property as fully occupied'}
                        >
                          {updatingAvailabilityId === listing.id ? (
                            <Loader2 className="w-3.5 h-3.5 animate-spin" />
                          ) : isFull ? (
                            <CheckCircle2 className="w-3.5 h-3.5 text-sky-200" />
                          ) : (
                            <Bed className="w-3.5 h-3.5 text-[#4682B4]" />
                          )}
                          <span>{isFull ? 'Mark available' : 'Mark as filled'}</span>
                        </button>

                        <button
                          type="button"
                          onClick={() => handleStartEditListing(listing)}
                          className="h-9 px-3 bg-white hover:bg-[#F6F9FB] text-[#1B365D] border border-[#CFDEEA] rounded-xl text-xs font-medium flex items-center gap-1.5 transition-colors cursor-pointer whitespace-nowrap"
                        >
                          <Edit3 className="w-3.5 h-3.5 text-[#4682B4]" />
                          <span>Edit</span>
                        </button>

                        <button
                          type="button"
                          onClick={() => onSelectListing(listing)}
                          className="h-9 px-3 bg-white hover:bg-[#F6F9FB] text-[#1B365D] border border-[#CFDEEA] rounded-xl text-xs font-medium flex items-center gap-1.5 transition-colors cursor-pointer whitespace-nowrap"
                        >
                          <Eye className="w-3.5 h-3.5 text-[#4682B4]" />
                          <span>Preview</span>
                        </button>

                        <button
                          type="button"
                          onClick={() => setListingToDelete(listing)}
                          className="h-9 px-2.5 bg-white hover:bg-rose-50 text-rose-700 border border-[#CFDEEA] hover:border-rose-200 rounded-xl text-xs font-medium flex items-center gap-1 transition-colors cursor-pointer"
                          title="Delete property"
                          aria-label="Delete property"
                        >
                          <Trash2 className="w-3.5 h-3.5" />
                        </button>
                      </div>
                    </div>

                    {/* Clean Hairline-Divided Room Availability List */}
                    <div className="pt-3 border-t border-[#EAF2F8]">
                      <p className="text-xs font-semibold text-[#6F8796] mb-1">Rooms &amp; available beds</p>
                      <div className="divide-y divide-[#EAF2F8]">
                        {listing.rooms.map(room => (
                          <div
                            key={room.id}
                            className="py-2.5 flex items-center justify-between gap-3"
                          >
                            <div className="min-w-0">
                              <span className="font-medium text-xs text-[#1B365D] block truncate">{room.name}</span>
                              <span className={`text-xs tabular-nums ${
                                room.availableBeds > 0 ? 'text-[#4682B4]' : 'text-rose-700'
                              }`}>
                                {room.availableBeds} of {room.totalBeds} beds open
                              </span>
                            </div>

                            {editingBedRoomId === room.id ? (
                              <div className="flex items-center gap-1.5 shrink-0">
                                <input
                                  type="number"
                                  min={0}
                                  max={room.totalBeds}
                                  value={tempBedValue}
                                  onChange={(e) => setTempBedValue(Math.min(room.totalBeds, Math.max(0, parseInt(e.target.value, 10) || 0)))}
                                  className="w-14 h-8 text-xs bg-white border border-[#4682B4] rounded-lg font-semibold text-center tabular-nums"
                                />
                                <button
                                  type="button"
                                  onClick={() => handleUpdateBedCount(listing, room.id)}
                                  className="h-8 px-3 bg-[#1B365D] text-white text-xs font-semibold rounded-lg cursor-pointer"
                                >
                                  Save
                                </button>
                                <button
                                  type="button"
                                  onClick={() => setEditingBedRoomId(null)}
                                  className="h-8 px-2 text-[#6F8796] hover:text-[#1B365D] text-xs cursor-pointer"
                                  aria-label="Cancel bed update"
                                >
                                  Cancel
                                </button>
                              </div>
                            ) : (
                              <button
                                type="button"
                                onClick={() => {
                                  setEditingBedRoomId(room.id);
                                  setTempBedValue(room.availableBeds);
                                }}
                                className="h-8 px-3 text-[#4682B4] hover:text-[#1B365D] hover:bg-[#EAF2F8] text-xs font-semibold rounded-lg transition-colors cursor-pointer shrink-0 whitespace-nowrap"
                              >
                                Update beds
                              </button>
                            )}
                          </div>
                        ))}
                      </div>
                    </div>
                  </div>
                );
              })}
            </div>
          )}
        </div>
      )}

      {/* Tab 2: Viewing Requests */}
      {activeTab === 'inquiries' && (
        <div className="space-y-4">
          {/* Header & Refresh */}
          <div className="pb-2 border-b border-[#EAF2F8] flex flex-col sm:flex-row sm:items-center justify-between gap-3">
            <div>
              <h3 className="font-bold text-base text-[#1B365D]">Viewing requests</h3>
              <p className="text-xs text-[#4A6B82] mt-0.5">
                Review room visit appointments and confirm move-in schedules.
              </p>
            </div>

            <button
              type="button"
              onClick={reloadInquiries}
              className="h-9 px-3.5 bg-white hover:bg-[#EAF2F8] text-[#1B365D] border border-[#CFDEEA] rounded-xl text-xs font-medium transition flex items-center justify-center gap-1.5 cursor-pointer self-start sm:self-auto"
              title="Refresh viewing requests"
            >
              <RefreshCw className="w-3.5 h-3.5 text-[#4682B4]" />
              <span>Refresh</span>
            </button>
          </div>

          {/* Recent Renter Updates Banner */}
          {inquiries.some(i => i.hostNotified) && (
            <div className="p-4 bg-[#EAF2F8] border border-[#CFDEEA] rounded-2xl space-y-2.5">
              <div className="flex items-center gap-2">
                <Bell className="w-4 h-4 text-[#4682B4]" />
                <h4 className="font-semibold text-xs text-[#1B365D]">
                  Recent updates from renters
                </h4>
              </div>
              <div className="divide-y divide-[#CFDEEA]">
                {inquiries.filter(i => i.hostNotified).map(notifInq => (
                  <div
                    key={notifInq.id}
                    className="py-2.5 first:pt-0 last:pb-0 flex flex-col sm:flex-row items-start sm:items-center justify-between gap-2.5 text-xs"
                  >
                    <div>
                      <span className="font-semibold text-[#1B365D] block">{notifInq.listingTitle}</span>
                      <p className="text-[#4A6B82] leading-snug">{notifInq.hostNotificationMessage}</p>
                    </div>
                    <button
                      type="button"
                      onClick={() => handleDismissHostNotification(notifInq.id)}
                      className="h-8 px-3 bg-white hover:bg-[#F6F9FB] text-[#1B365D] border border-[#CFDEEA] rounded-lg font-medium text-xs transition cursor-pointer shrink-0"
                    >
                      Mark read
                    </button>
                  </div>
                ))}
              </div>
            </div>
          )}

          {/* Organized Segments: Confirmed, Scheduled Viewing, Direct Message, Cancel */}
          {(() => {
            const confirmedInquiries = inquiries.filter(i => i.status === 'stay_confirmed');
            const scheduledInquiries = inquiries.filter(i => i.type === 'schedule_viewing' && i.status !== 'stay_confirmed' && i.status !== 'cancelled_by_renter' && i.status !== 'declined');
            const directMessageInquiries = inquiries.filter(i => i.type !== 'schedule_viewing' && i.status !== 'stay_confirmed' && i.status !== 'cancelled_by_renter' && i.status !== 'declined');
            const cancelledInquiries = inquiries.filter(i => i.status === 'cancelled_by_renter' || i.status === 'declined');

            return (
              <div className="bg-white p-1.5 rounded-2xl border border-[#CFDEEA] shadow-2xs">
                <div className="grid grid-cols-2 sm:grid-cols-5 gap-1.5">
                  {/* All Segment */}
                  <button
                    type="button"
                    onClick={() => setInquirySegment('all')}
                    className={`py-2 px-3 rounded-xl text-xs font-bold transition flex items-center justify-center gap-1.5 cursor-pointer ${
                      inquirySegment === 'all'
                        ? 'bg-[#1B365D] text-white shadow-xs'
                        : 'text-[#4A6B82] hover:bg-[#F6F9FB]'
                    }`}
                  >
                    <span>All</span>
                    <span className={`px-1.5 py-0.2 rounded-full text-[10px] font-extrabold ${
                      inquirySegment === 'all' ? 'bg-white/20 text-white' : 'bg-slate-100 text-slate-700'
                    }`}>
                      {inquiries.length}
                    </span>
                  </button>

                  {/* Confirmed Segment */}
                  <button
                    type="button"
                    onClick={() => setInquirySegment('confirmed')}
                    className={`py-2 px-3 rounded-xl text-xs font-bold transition flex items-center justify-center gap-1.5 cursor-pointer ${
                      inquirySegment === 'confirmed'
                        ? 'bg-emerald-600 text-white shadow-xs'
                        : 'text-[#4A6B82] hover:bg-emerald-50/50 hover:text-emerald-800'
                    }`}
                  >
                    <CheckCircle2 className="w-3.5 h-3.5 text-emerald-500" />
                    <span>Confirmed</span>
                    <span className={`px-1.5 py-0.2 rounded-full text-[10px] font-extrabold ${
                      inquirySegment === 'confirmed' ? 'bg-white/20 text-white' : 'bg-emerald-100 text-emerald-800'
                    }`}>
                      {confirmedInquiries.length}
                    </span>
                  </button>

                  {/* Scheduled Viewing Segment */}
                  <button
                    type="button"
                    onClick={() => setInquirySegment('scheduled')}
                    className={`py-2 px-3 rounded-xl text-xs font-bold transition flex items-center justify-center gap-1.5 cursor-pointer ${
                      inquirySegment === 'scheduled'
                        ? 'bg-[#4682B4] text-white shadow-xs'
                        : 'text-[#4A6B82] hover:bg-sky-50/50 hover:text-sky-800'
                    }`}
                  >
                    <Calendar className="w-3.5 h-3.5 text-sky-500" />
                    <span className="truncate">Scheduled Viewing</span>
                    <span className={`px-1.5 py-0.2 rounded-full text-[10px] font-extrabold ${
                      inquirySegment === 'scheduled' ? 'bg-white/20 text-white' : 'bg-sky-100 text-sky-800'
                    }`}>
                      {scheduledInquiries.length}
                    </span>
                  </button>

                  {/* Direct Message Segment */}
                  <button
                    type="button"
                    onClick={() => setInquirySegment('direct_message')}
                    className={`py-2 px-3 rounded-xl text-xs font-bold transition flex items-center justify-center gap-1.5 cursor-pointer ${
                      inquirySegment === 'direct_message'
                        ? 'bg-indigo-600 text-white shadow-xs'
                        : 'text-[#4A6B82] hover:bg-indigo-50/50 hover:text-indigo-800'
                    }`}
                  >
                    <MessageSquare className="w-3.5 h-3.5 text-indigo-500" />
                    <span className="truncate">Direct Message</span>
                    <span className={`px-1.5 py-0.2 rounded-full text-[10px] font-extrabold ${
                      inquirySegment === 'direct_message' ? 'bg-white/20 text-white' : 'bg-indigo-100 text-indigo-800'
                    }`}>
                      {directMessageInquiries.length}
                    </span>
                  </button>

                  {/* Cancel Segment */}
                  <button
                    type="button"
                    onClick={() => setInquirySegment('cancel')}
                    className={`py-2 px-3 rounded-xl text-xs font-bold transition flex items-center justify-center gap-1.5 cursor-pointer ${
                      inquirySegment === 'cancel'
                        ? 'bg-rose-600 text-white shadow-xs'
                        : 'text-[#4A6B82] hover:bg-rose-50/50 hover:text-rose-800'
                    }`}
                  >
                    <AlertCircle className="w-3.5 h-3.5 text-rose-500" />
                    <span>Cancel</span>
                    <span className={`px-1.5 py-0.2 rounded-full text-[10px] font-extrabold ${
                      inquirySegment === 'cancel' ? 'bg-white/20 text-white' : 'bg-rose-100 text-rose-800'
                    }`}>
                      {cancelledInquiries.length}
                    </span>
                  </button>
                </div>
              </div>
            );
          })()}

          {/* Inquiries & Viewings List */}
          {inquiries.length === 0 ? (
            <div className="p-10 bg-white rounded-3xl border border-[#CFDEEA] text-center space-y-3 shadow-2xs">
              <div className="w-12 h-12 rounded-2xl bg-[#EAF2F8] text-[#4682B4] flex items-center justify-center mx-auto">
                <MessageSquare className="w-6 h-6" />
              </div>
              <h3 className="font-bold text-base text-[#1B365D]">No Renter Inquiries or Viewings Yet</h3>
              <p className="text-xs text-[#4A6B82] max-w-md mx-auto leading-relaxed">
                When prospective tenants schedule an in-person room viewing or send inquiries regarding rules, wifi, or vacancies, their messages appear right here.
              </p>
            </div>
          ) : (
            (() => {
              const displayed = inquiries.filter(inq => {
                if (inquirySegment === 'confirmed') return inq.status === 'stay_confirmed';
                if (inquirySegment === 'scheduled') return inq.type === 'schedule_viewing' && inq.status !== 'stay_confirmed' && inq.status !== 'cancelled_by_renter' && inq.status !== 'declined';
                if (inquirySegment === 'direct_message') return inq.type !== 'schedule_viewing' && inq.status !== 'stay_confirmed' && inq.status !== 'cancelled_by_renter' && inq.status !== 'declined';
                if (inquirySegment === 'cancel') return inq.status === 'cancelled_by_renter' || inq.status === 'declined';
                return true;
              });

              if (displayed.length === 0) {
                return (
                  <div className="p-8 bg-white rounded-3xl border border-[#CFDEEA] text-center text-xs text-[#4A6B82] space-y-1">
                    <p className="font-semibold">No requests found in this segment ({inquirySegment.replace('_', ' ')}).</p>
                    <p className="text-[11px] text-slate-400">Select "All" to view all incoming tenant messages and scheduled viewings.</p>
                  </div>
                );
              }

              return (
                <div className="space-y-3">
                  {displayed.map(inq => {
                    const isViewing = inq.type === 'schedule_viewing';
                    const isConfirmed = inq.status === 'stay_confirmed';
                    const isDeclined = inq.status === 'declined';
                    const isCancelled = inq.status === 'cancelled_by_renter';

                    return (
                      <div
                        key={inq.id}
                        className={`p-4 sm:p-5 rounded-3xl border bg-white shadow-2xs hover:shadow-xs transition-all space-y-3.5 ${
                          isConfirmed
                            ? 'border-emerald-300 border-l-4 border-l-emerald-500'
                            : isCancelled || isDeclined
                            ? 'border-rose-200 border-l-4 border-l-rose-400'
                            : isViewing
                            ? 'border-sky-300 border-l-4 border-l-[#4682B4]'
                            : 'border-[#CFDEEA] border-l-4 border-l-indigo-500'
                        }`}
                      >
                        {/* Top Metadata Row: Status Badge, Reply State & Timestamp */}
                        <div className="flex items-center justify-between gap-2 flex-wrap">
                          <div className="flex items-center gap-1.5 flex-wrap">
                            {isConfirmed ? (
                              <span className="text-[11px] font-extrabold px-2.5 py-0.5 rounded-full bg-emerald-100 text-emerald-900 border border-emerald-300 flex items-center gap-1">
                                <CheckCircle2 className="w-3 h-3 text-emerald-600" />
                                <span>Confirmed Stay</span>
                              </span>
                            ) : isCancelled || isDeclined ? (
                              <span className="text-[11px] font-extrabold px-2.5 py-0.5 rounded-full bg-rose-100 text-rose-900 border border-rose-300 flex items-center gap-1">
                                <AlertCircle className="w-3 h-3 text-rose-600" />
                                <span>{isDeclined ? 'Declined by Renter' : 'Cancelled'}</span>
                              </span>
                            ) : isViewing ? (
                              <span className="text-[11px] font-bold px-2.5 py-0.5 rounded-full bg-sky-100 text-[#1B365D] border border-sky-300 flex items-center gap-1">
                                <Calendar className="w-3 h-3 text-[#4682B4]" />
                                <span>Scheduled Viewing</span>
                              </span>
                            ) : (
                              <span className="text-[11px] font-bold px-2.5 py-0.5 rounded-full bg-indigo-50 text-indigo-900 border border-indigo-200 flex items-center gap-1">
                                <MessageSquare className="w-3 h-3 text-indigo-600" />
                                <span>Direct Message</span>
                              </span>
                            )}

                            {inq.status === 'replied' ? (
                              <span className="text-[10px] font-bold px-2 py-0.5 rounded-full bg-emerald-50 text-emerald-800 border border-emerald-200">
                                ✓ Replied
                              </span>
                            ) : !isConfirmed && !isDeclined && !isCancelled ? (
                              <span className="text-[10px] font-semibold px-2 py-0.5 rounded-full bg-amber-50 text-amber-800 border border-amber-200">
                                ⏳ Pending Reply
                              </span>
                            ) : null}
                          </div>

                          <span className="text-[11px] text-[#8C9E92]">
                            {new Date(inq.createdAt).toLocaleDateString(undefined, { 
                              month: 'short', 
                              day: 'numeric', 
                              hour: '2-digit', 
                              minute: '2-digit' 
                            })}
                          </span>
                        </div>

                        {/* Main Info Row: Tenant & Property Details */}
                        <div className="flex flex-col sm:flex-row sm:items-center justify-between gap-3 pt-0.5">
                          {/* Tenant Info */}
                          <div className="flex items-center gap-3">
                            <div className="w-9 h-9 rounded-2xl bg-[#1B365D] text-white font-extrabold text-xs flex items-center justify-center shrink-0 shadow-2xs">
                              {inq.renterName.charAt(0).toUpperCase()}
                            </div>
                            <div>
                              <h4 className="font-extrabold text-sm text-[#1B365D]">{inq.renterName}</h4>
                              <p className="text-[11px] text-[#4A6B82]">
                                {[inq.renterPhone, inq.renterEmail]
                                  .filter(v => v && v.trim())
                                  .join(' · ') || 'No contact details provided'}
                              </p>
                            </div>
                          </div>

                          {/* Property Context & Relevant Badge */}
                          <div className="text-left sm:text-right space-y-1">
                            <div className="flex items-center sm:justify-end gap-1.5 text-xs font-bold text-[#1B365D]">
                              <MapPin className="w-3.5 h-3.5 text-[#4682B4] shrink-0" />
                              <span>{inq.listingTitle}</span>
                            </div>

                            {/* Contextual Chips */}
                            <div className="flex items-center sm:justify-end gap-1.5 flex-wrap">
                              {inq.preferredViewingDate && (
                                <span className="text-[10px] font-semibold text-[#4682B4] bg-[#EAF2F8] px-2 py-0.5 rounded-lg border border-[#CFDEEA] flex items-center gap-1">
                                  <Calendar className="w-3 h-3" />
                                  <span>{inq.preferredViewingDate} {inq.preferredViewingTime ? `at ${inq.preferredViewingTime}` : ''}</span>
                                </span>
                              )}
                              {inq.roomName && isConfirmed && (
                                <span className="text-[10px] font-bold text-emerald-800 bg-emerald-50 px-2 py-0.5 rounded-lg border border-emerald-200 flex items-center gap-1">
                                  <Bed className="w-3 h-3" />
                                  <span>{inq.roomName}</span>
                                </span>
                              )}
                              {inq.renterStatusNote && (isCancelled || isDeclined) && (
                                <span className="text-[10px] text-rose-800 bg-rose-50 px-2 py-0.5 rounded-lg border border-rose-200 truncate max-w-[200px]" title={inq.renterStatusNote}>
                                  "{inq.renterStatusNote}"
                                </span>
                              )}
                            </div>
                          </div>
                        </div>

                        {/* Action Row: Clickable Message Icon & Quick Actions */}
                        <div className="pt-2 border-t border-slate-100 flex items-center justify-between gap-2 flex-wrap">
                          {/* Left: Clickable Message Icon Button (Requirement 2) */}
                          <div className="flex items-center gap-2">
                            <button
                              type="button"
                              onClick={() => setActiveMessageInquiry(inq)}
                              className="inline-flex items-center gap-2 py-1.5 px-3 rounded-xl bg-[#F6F9FB] hover:bg-[#EAF2F8] text-[#1B365D] border border-[#CFDEEA] hover:border-[#4682B4] font-bold text-xs transition cursor-pointer group shadow-2xs"
                              title="Click to view and reply to message"
                              aria-label={`View message from ${inq.renterName}`}
                            >
                              <MessageSquare className="w-4 h-4 text-[#4682B4] group-hover:scale-110 transition-transform" />
                              <span>View Message</span>
                              {inq.hostReply ? (
                                <span className="w-2 h-2 rounded-full bg-emerald-500" title="Replied" />
                              ) : (
                                <span className="w-2 h-2 rounded-full bg-amber-400 animate-pulse" title="Pending Reply" />
                              )}
                            </button>

                            {/* Quick Call Button */}
                            {inq.renterPhone && inq.renterPhone.trim() && (
                              <a
                                href={`tel:${inq.renterPhone}`}
                                className="p-2 rounded-xl bg-[#F6F9FB] hover:bg-[#EAF2F8] text-[#4A6B82] hover:text-[#1B365D] border border-[#CFDEEA] transition cursor-pointer"
                                title={`Call ${inq.renterName} (${inq.renterPhone})`}
                              >
                                <Phone className="w-3.5 h-3.5" />
                              </a>
                            )}
                          </div>

                          {/* Right: Primary Action (Confirm Stay or Status Tag) */}
                          <div>
                            {!isConfirmed && !isDeclined && !isCancelled ? (
                              <button
                                type="button"
                                onClick={() => handleOpenConfirmStay(inq)}
                                className="py-1.5 px-3.5 bg-emerald-600 hover:bg-emerald-700 text-white rounded-xl font-bold text-xs transition shadow-2xs flex items-center gap-1.5 cursor-pointer"
                              >
                                <Check className="w-3.5 h-3.5" />
                                <span>Confirm Stay &amp; Reserve Bed</span>
                              </button>
                            ) : isConfirmed ? (
                              <span className="text-[11px] font-bold text-emerald-800 bg-emerald-50 px-2.5 py-1 rounded-xl border border-emerald-200 inline-flex items-center gap-1">
                                <CheckCircle2 className="w-3.5 h-3.5 text-emerald-600" />
                                <span>Bed Reserved</span>
                              </span>
                            ) : (
                              <span className="text-[11px] font-medium text-slate-500 bg-slate-50 px-2.5 py-1 rounded-xl border border-slate-200">
                                Bed Restored
                              </span>
                            )}
                          </div>
                        </div>
                      </div>
                    );
                  })}
                </div>
              );
            })()
          )}

          {/* Dedicated Message Viewer Modal (Opens when message icon is clicked) */}
          <InquiryMessageModal
            isOpen={!!activeMessageInquiry}
            inquiry={activeMessageInquiry}
            isHost={true}
            currentUserId={currentUser.id}
            onClose={() => setActiveMessageInquiry(null)}
            onReply={(inqId, text) => handleReplyInquiry(inqId, text, true)}
            onConfirmStay={(inq) => handleOpenConfirmStay(inq)}
          />
        </div>
      )}

      {/* ========================================================= */}
      {/* Tab: Host Direct Messages (Live from Supabase public.messages) */}
      {activeTab === 'messages' && (
        <HostMessagesPanel
          currentUser={currentUser}
          hostListings={hostListings}
          inquiries={inquiries}
          onUnreadChange={setUnreadMessagesCount}
          onOpenInquiries={() => setActiveTab('inquiries')}
        />
      )}

      {/* Tab 3: Add / Edit Property Form with Quick-Jump Step Guide */}
      {activeTab === 'create' && (
        <form onSubmit={handleSubmitDraft} className="p-5 sm:p-7 bg-white rounded-2xl border border-[#CFDEEA] space-y-6">
          <div className="border-b border-[#EAF2F8] pb-4 flex flex-col sm:flex-row sm:items-start justify-between gap-3">
            <div>
              <div className="flex items-center gap-2">
                {editingListingId && (
                  <button
                    type="button"
                    onClick={handleCancelEdit}
                    className="p-1.5 hover:bg-[#EAF2F8] text-[#1B365D] rounded-lg transition-colors cursor-pointer"
                    title="Back to properties"
                    aria-label="Back to properties"
                  >
                    <ArrowLeft className="w-4 h-4" />
                  </button>
                )}
                <h3 className="font-bold text-xl text-[#1B365D]">
                  {editingListingId ? `Edit ${draftTitle || 'Property'}` : 'Add a property'}
                </h3>
              </div>
              <p className="text-xs text-[#4A6B82] mt-1">
                {editingListingId
                  ? 'Update your rooms, pricing, photos, utilities, or house rules below.'
                  : 'Start with room capacity and rates, then complete the remaining details to submit for review.'}
              </p>
            </div>

            <div className="flex items-center gap-2 self-start sm:self-auto shrink-0">
              {editingListingId ? (
                <button
                  type="button"
                  onClick={handleCancelEdit}
                  className="h-9 px-3.5 bg-[#F6F9FB] hover:bg-[#EAF2F8] text-[#1B365D] border border-[#CFDEEA] rounded-xl text-xs font-semibold transition flex items-center gap-1.5 cursor-pointer"
                >
                  <X className="w-3.5 h-3.5" />
                  <span>Cancel</span>
                </button>
              ) : (
                <button
                  type="button"
                  onClick={handleFillSampleData}
                  className="h-9 px-3.5 bg-[#EAF2F8] hover:bg-[#D5E5F2] text-[#1B365D] rounded-xl text-xs font-semibold transition flex items-center gap-1.5 cursor-pointer whitespace-nowrap"
                >
                  <Sparkles size={13} className="text-[#4682B4]" />
                  <span>Fill sample</span>
                </button>
              )}
            </div>
          </div>

          {/* Quick-Jump Step Guide */}
          <div className="flex flex-wrap items-center gap-x-2 gap-y-1.5 pb-4 border-b border-[#EAF2F8] text-xs">
            <span className="text-[#6F8796] font-medium mr-1">Jump to:</span>
            {[
              { id: 'wizard-rooms', label: '1. Rooms' },
              { id: 'wizard-location', label: '2. Location' },
              { id: 'wizard-photos', label: '3. Photos' },
              { id: 'wizard-details', label: '4. Room details' },
              { id: 'wizard-wifi', label: '5. WiFi' },
              { id: 'wizard-water', label: '6. Water' },
              { id: 'wizard-electric', label: '7. Electricity' },
              { id: 'wizard-access', label: '8. Access' },
              { id: 'wizard-rules', label: '9. Rules' },
              { id: 'wizard-verify', label: '10. Verification' },
            ].map((step) => (
              <button
                key={step.id}
                type="button"
                onClick={() => document.getElementById(step.id)?.scrollIntoView({ behavior: 'smooth', block: 'start' })}
                className="px-2.5 py-1 rounded-lg bg-[#F6F9FB] hover:bg-[#EAF2F8] text-[#1B365D] font-medium transition-colors cursor-pointer whitespace-nowrap"
              >
                {step.label}
              </button>
            ))}
          </div>

          <div className="space-y-6">
            
            {/* SECTION 1: ROOM CAPACITY, RATES & BEDS (TOPMOST) */}
            <div id="wizard-rooms" className="scroll-mt-24 p-4 sm:p-5 bg-[#F6F9FB] rounded-2xl border border-[#CFDEEA] space-y-4">
              <div className="flex flex-wrap items-center justify-between gap-2">
                <div className="flex items-center gap-2">
                  <Bed className="w-4 h-4 text-[#4682B4]" />
                  <h4 className="text-xs font-black text-[#1B365D] uppercase tracking-wider">
                    1. Room Capacity, Rates &amp; Beds
                  </h4>
                </div>
                <div className="flex items-center gap-2">
                  <span className="text-[10px] font-bold text-[#1B365D] bg-[#EAF2F8] px-2.5 py-1 rounded-full border border-[#CFDEEA]">
                    {draftRooms.reduce((sum, r) => sum + (r.availableBeds || 0), 0)} of{' '}
                    {draftRooms.reduce((sum, r) => sum + (r.totalBeds || 0), 0)} beds available
                  </span>
                  <button
                    type="button"
                    onClick={() =>
                      setDraftRooms((prev) => [
                        ...prev,
                        {
                          id: `room-${Date.now()}-${prev.length + 1}`,
                          name: 'Single Private Room (1 Bed)',
                          genderRule: 'all',
                          totalBeds: 1,
                          occupiedBeds: 0,
                          availableBeds: 1,
                          monthlyRent: 3000,
                          securityDeposit: 3000,
                          advanceRentMonths: draftAdvanceMonths,
                          utilityDetails: 'Submetered electric. Water & WiFi included.',
                          hasAircon: false,
                          hasPrivateBathroom: false,
                        },
                      ])
                    }
                    className="h-7 px-2.5 bg-[#1B365D] hover:bg-[#132846] text-white rounded-xl text-[11px] font-bold flex items-center gap-1 transition cursor-pointer"
                  >
                    <Plus className="w-3 h-3" />
                    <span>Add Room</span>
                  </button>
                </div>
              </div>

              {draftRooms.map((room, idx) => (
                <div key={room.id} className="p-4 bg-white rounded-2xl border border-[#CFDEEA] space-y-3">
                  <div className="flex items-center justify-between gap-2">
                    <span className="text-[11px] font-bold text-[#4682B4] uppercase tracking-wider">
                      Room {idx + 1}
                    </span>
                    {draftRooms.length > 1 && (
                      <button
                        type="button"
                        onClick={() => setDraftRooms((prev) => prev.filter((r) => r.id !== room.id))}
                        className="text-[11px] font-semibold text-rose-600 hover:text-rose-800 flex items-center gap-1 cursor-pointer"
                      >
                        <Trash2 className="w-3 h-3" />
                        <span>Remove</span>
                      </button>
                    )}
                  </div>

                  <div className="grid grid-cols-1 sm:grid-cols-2 gap-3">
                    <div>
                      <label className="block text-[11px] font-bold text-[#1B365D] mb-1">Room Category Name</label>
                      <select
                        value={ROOM_CATEGORY_OPTIONS.includes(room.name) ? room.name : 'Others (Custom Name)'}
                        onChange={(e) => {
                          const val = e.target.value;
                          const updated = [...draftRooms];
                          if (val === 'Others (Custom Name)') {
                            if (ROOM_CATEGORY_OPTIONS.includes(updated[idx].name)) {
                              updated[idx].name = '';
                            }
                          } else {
                            updated[idx].name = val;
                          }
                          setDraftRooms(updated);
                        }}
                        className="w-full text-xs p-2.5 bg-[#F6F9FB] border border-[#CFDEEA] rounded-xl font-semibold focus:outline-hidden"
                      >
                        {ROOM_CATEGORY_OPTIONS.map((cat) => (
                          <option key={cat} value={cat}>{cat}</option>
                        ))}
                      </select>
                      {(!ROOM_CATEGORY_OPTIONS.includes(room.name) || room.name === '' || room.name === 'Others (Custom Name)') && (
                        <input
                          type="text"
                          placeholder="Type custom room category name (e.g. Deluxe Balcony Suite)"
                          value={room.name === 'Others (Custom Name)' ? '' : room.name}
                          onChange={(e) => {
                            const updated = [...draftRooms];
                            updated[idx].name = e.target.value;
                            setDraftRooms(updated);
                          }}
                          className="mt-2 w-full text-xs p-2 bg-white border border-[#4682B4] rounded-xl font-semibold focus:outline-hidden"
                        />
                      )}
                    </div>
                    <div>
                      <label className="block text-[11px] font-bold text-[#1B365D] mb-1">Monthly Rent per Bed (₱)</label>
                      <input
                        type="number"
                        value={room.monthlyRent}
                        onChange={(e) => {
                          const updated = [...draftRooms];
                          updated[idx].monthlyRent = parseInt(e.target.value, 10) || 0;
                          updated[idx].securityDeposit = parseInt(e.target.value, 10) || 0;
                          setDraftRooms(updated);
                        }}
                        className="w-full text-xs p-2.5 bg-[#F6F9FB] border border-[#CFDEEA] rounded-xl font-semibold"
                      />
                    </div>
                  </div>

                  <div className="grid grid-cols-3 gap-3">
                    <div>
                      <label className="block text-[11px] font-bold text-[#1B365D] mb-1">Total Beds</label>
                      <input
                        type="number"
                        min={1}
                        value={room.totalBeds}
                        onChange={(e) => {
                          const val = Math.max(1, parseInt(e.target.value, 10) || 1);
                          const updated = [...draftRooms];
                          updated[idx].totalBeds = val;
                          updated[idx].availableBeds = Math.max(0, val - updated[idx].occupiedBeds);
                          setDraftRooms(updated);
                        }}
                        className="w-full text-xs p-2 bg-[#F6F9FB] border border-[#CFDEEA] rounded-xl text-center font-bold"
                      />
                    </div>
                    <div>
                      <label className="block text-[11px] font-bold text-[#1B365D] mb-1">Occupied Beds</label>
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
                        className="w-full text-xs p-2 bg-[#F6F9FB] border border-[#CFDEEA] rounded-xl text-center font-bold"
                      />
                    </div>
                    <div>
                      <label className="block text-[11px] font-bold text-[#1B365D] mb-1">Available Beds</label>
                      <input
                        type="number"
                        disabled
                        value={room.availableBeds}
                        className="w-full text-xs p-2 bg-sky-50 border border-sky-300 rounded-xl font-bold text-center text-[#4682B4]"
                      />
                    </div>
                  </div>
                </div>
              ))}
            </div>

            {/* SECTION 2: VISAYAS REGIONAL CASCADING LOCATION */}
            <div id="wizard-location" className="scroll-mt-24 p-4 sm:p-5 bg-[#F6F9FB] rounded-2xl border border-[#CFDEEA] space-y-4">
              <div className="flex items-center justify-between">
                <div className="flex items-center gap-2">
                  <MapPin className="w-4 h-4 text-[#4682B4]" />
                  <h4 className="text-xs font-black text-[#1B365D] uppercase tracking-wider">
                    2. Property Identity &amp; Visayas Location
                  </h4>
                </div>
                <span className="text-[10px] font-bold text-[#4682B4] bg-[#EAF2F8] px-2.5 py-0.5 rounded-full border border-[#CFDEEA]">
                  Real-Time Visayas Filter
                </span>
              </div>

              <div className="grid grid-cols-1 sm:grid-cols-3 gap-3">
                <div className="sm:col-span-2">
                  <label className="block text-xs font-bold text-[#1B365D] mb-1">Property Name *</label>
                  <input
                    type="text"
                    required
                    placeholder="e.g. Mactan Haven Boarding House or IT Park Studio"
                    value={draftTitle}
                    onChange={(e) => setDraftTitle(e.target.value)}
                    className="w-full text-xs p-2.5 bg-white border border-[#CFDEEA] rounded-xl focus:outline-hidden focus:border-[#4682B4]"
                  />
                </div>

                <div>
                  <label className="block text-xs font-bold text-[#1B365D] mb-1">Property Type *</label>
                  <select
                    value={draftPropertyType}
                    onChange={(e) => setDraftPropertyType(e.target.value as PropertyType)}
                    className="w-full text-xs p-2.5 bg-white border border-[#CFDEEA] rounded-xl font-semibold text-[#1B365D] focus:outline-hidden focus:border-[#4682B4]"
                  >
                    {PROPERTY_TYPES.map((type) => (
                      <option key={type} value={type}>{type}</option>
                    ))}
                  </select>
                </div>
              </div>

              {/* 3-Tier Visayas Cascading Dropdown: Province -> City/Municipality -> Barangay */}
              <div className="grid grid-cols-1 sm:grid-cols-3 gap-3">
                {/* 1. Province Dropdown */}
                <div>
                  <label className="block text-[11px] font-bold text-[#1B365D] mb-1">
                    Province (Visayas) *
                  </label>
                  <select
                    value={draftProvince}
                    onChange={(e) => handleProvinceChange(e.target.value)}
                    className="w-full text-xs p-2.5 bg-white border border-[#CFDEEA] rounded-xl font-semibold text-[#1B365D] focus:outline-hidden focus:border-[#4682B4]"
                  >
                    {visayasProvinces.map(prov => (
                      <option key={prov} value={prov}>{prov}</option>
                    ))}
                  </select>
                </div>

                {/* 2. City / Municipality Dropdown */}
                <div>
                  <label className="block text-[11px] font-bold text-[#1B365D] mb-1">
                    City / Municipality *
                  </label>
                  <select
                    value={draftCity}
                    onChange={(e) => handleCityChange(e.target.value)}
                    className="w-full text-xs p-2.5 bg-white border border-[#CFDEEA] rounded-xl font-semibold text-[#1B365D] focus:outline-hidden focus:border-[#4682B4]"
                  >
                    {currentCities.map(city => (
                      <option key={city.name} value={city.name}>{city.name}</option>
                    ))}
                  </select>
                </div>

                {/* 3. Barangay Dropdown (Filtered automatically by Province & City) */}
                <div>
                  <div className="flex items-center justify-between mb-1">
                    <label className="text-[11px] font-bold text-[#1B365D]">
                      Barangay ({filteredBarangays.length}) *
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
                    <div className="space-y-1.5">
                      <input
                        type="text"
                        placeholder="Search barangay..."
                        value={barangaySearchQuery}
                        onChange={(e) => setBarangaySearchQuery(e.target.value)}
                        className="w-full text-[11px] px-2 py-1 bg-white border border-[#CFDEEA] rounded-lg focus:outline-hidden"
                      />
                      <select
                        value={draftBarangay}
                        onChange={(e) => setDraftBarangay(e.target.value)}
                        className="w-full text-xs p-2 bg-white border border-[#CFDEEA] rounded-xl font-semibold text-[#1B365D] focus:outline-hidden focus:border-[#4682B4]"
                      >
                        {filteredBarangays.length > 0 ? (
                          filteredBarangays.map(b => (
                            <option key={b} value={b}>{b}</option>
                          ))
                        ) : (
                          <option value="">No matching barangay found</option>
                        )}
                      </select>
                    </div>
                  )}
                </div>
              </div>

              {/* Exact Private Address (for admin compliance check only) */}
              <div className="p-3.5 bg-white rounded-2xl border border-[#CFDEEA] space-y-1">
                <label className="block text-xs font-bold text-[#1B365D]">
                  Exact Street &amp; Lot Address <span className="text-[#4682B4] font-normal">(Private for Verification Only)</span> *
                </label>
                <input
                  type="text"
                  required
                  placeholder="e.g. Door 4, Lot 18, S. Osmeña St., Sitio Sangi, Pajo"
                  value={draftExactAddress}
                  onChange={(e) => setDraftExactAddress(e.target.value)}
                  className="w-full text-xs p-2.5 bg-[#F6F9FB] border border-[#CFDEEA] rounded-xl focus:outline-hidden focus:border-[#4682B4]"
                />
                <p className="text-[11px] text-[#4A6B82]">
                  🔒 Strict Privacy Guarantee: Exact street number is never shown on the public map.
                </p>
              </div>
            </div>

            {/* SECTION 2: UPLOAD BOARDING HOUSE IMAGES */}
            <div id="wizard-photos" className="scroll-mt-24 p-4 sm:p-5 bg-[#F6F9FB] rounded-2xl border border-[#CFDEEA] space-y-4">
              <div className="flex items-center justify-between">
                <div className="flex items-center gap-2">
                  <Image className="w-4 h-4 text-blue-700" />
                  <h4 className="text-xs font-black text-[#1B365D] uppercase tracking-wider">
                    3. Upload BH Images
                  </h4>
                </div>
                <div className="flex items-center gap-2">
                  <button
                    type="button"
                    onClick={handleUsePresetPhotos}
                    className="text-[10px] text-blue-700 hover:text-blue-900 font-bold bg-blue-50 border border-blue-200 px-2 py-0.5 rounded-lg transition-colors"
                  >
                    + Use Sample BH Photos
                  </button>
                  <span className="text-[11px] font-bold text-[#4682B4]">
                    {draftPhotos.length} {draftPhotos.length === 1 ? 'photo' : 'photos'}
                  </span>
                </div>
              </div>

              {/* AI Image Detection Banner */}
              <div className="p-3 bg-white border border-[#4682B4]/40 rounded-2xl flex items-start gap-2.5 text-xs shadow-2xs">
                <Sparkles className="w-4 h-4 text-[#4682B4] shrink-0 mt-0.5" />
                <div className="flex-1">
                  <span className="font-bold text-[#1B365D] block">Free AI Image Safety &amp; Relevance Detection Active</span>
                  <span className="text-[11px] text-[#4A6B82] leading-relaxed block mt-0.5">
                    Uploaded photos are automatically checked by AI to verify house facade, rental rooms, comfort rooms, kitchens, or furniture. Unrelated photos (such as selfies, pets, memes, food, or documents) are blocked to maintain authentic property listings.
                  </span>
                </div>
              </div>

              {aiScanStatus && (
                <div className="p-3 bg-blue-50 border border-blue-200 rounded-2xl text-xs font-semibold text-blue-900 flex items-center gap-2 animate-in fade-in">
                  <Loader2 className="w-4 h-4 text-[#4682B4] animate-spin shrink-0" />
                  <span>{aiScanStatus}</span>
                </div>
              )}

              {aiScanError && (
                <div className="p-3 bg-red-50 border border-red-300 rounded-2xl text-xs font-semibold text-red-800 flex items-start justify-between gap-2 animate-in fade-in">
                  <div className="flex items-start gap-2 flex-1">
                    <AlertCircle className="w-4 h-4 text-red-600 shrink-0 mt-0.5" />
                    <div>
                      <span className="font-bold block text-red-900">Photo Blocked by AI Moderator</span>
                      <span className="text-[11px] text-red-700 block mt-0.5">{aiScanError}</span>
                    </div>
                  </div>
                  <button
                    type="button"
                    onClick={() => setAiScanError(null)}
                    className="p-1 text-red-500 hover:text-red-700 cursor-pointer"
                  >
                    <X className="w-3.5 h-3.5" />
                  </button>
                </div>
              )}

              <p className="text-xs text-[#4A6B82]">
                Upload clear photos of the property facade, bedrooms, comfort room, and shared areas.
              </p>

              {/* Upload Dropzone & Actions */}
              <div className="flex flex-col sm:flex-row items-center gap-3">
                <label className="flex-1 w-full border-2 border-dashed border-[#4682B4]/40 hover:border-[#4682B4] bg-white rounded-2xl p-4 flex flex-col items-center justify-center gap-2 cursor-pointer transition-colors group">
                  <input
                    type="file"
                    multiple
                    accept="image/*"
                    onChange={handleImageUpload}
                    disabled={isUploadingPhotos}
                    className="hidden"
                  />
                  <div className="w-10 h-10 rounded-xl bg-[#EAF2F8] text-[#4682B4] flex items-center justify-center group-hover:scale-110 transition-transform">
                    {isUploadingPhotos ? <Loader2 className="w-5 h-5 animate-spin" /> : <Upload className="w-5 h-5" />}
                  </div>
                  <div className="text-center">
                    <span className="text-xs font-bold text-[#1B365D] block">
                      {isUploadingPhotos ? 'Uploading photos to secure storage...' : 'Click to upload photos from device'}
                    </span>
                    <span className="text-[10px] text-[#8C9E92]">
                      {isUploadingPhotos ? 'Verifying with AI and saving...' : 'Supports multiple JPG, PNG, WEBP files'}
                    </span>
                  </div>
                </label>

                <button
                  type="button"
                  onClick={() => setShowPhotoUrlInput(prev => !prev)}
                  className="w-full sm:w-auto py-3 px-4 bg-white hover:bg-[#F6F9FB] border border-[#CFDEEA] rounded-2xl text-xs font-semibold text-[#1B365D] flex items-center justify-center gap-2 shrink-0 transition-colors cursor-pointer"
                >
                  <Plus className="w-4 h-4 text-[#4682B4]" />
                  <span>Add by Image URL</span>
                </button>
              </div>

              {showPhotoUrlInput && (
                <div className="flex flex-col sm:flex-row items-stretch sm:items-center gap-2 p-3 bg-[#F6F9FB] border border-[#CFDEEA] rounded-2xl animate-in fade-in">
                  <input
                    type="url"
                    value={photoUrlInput}
                    onChange={(e) => setPhotoUrlInput(e.target.value)}
                    onKeyDown={(e) => {
                      if (e.key === 'Enter') {
                        e.preventDefault();
                        handleSubmitPhotoUrl();
                      }
                    }}
                    placeholder="https://example.com/room-photo.jpg"
                    className="flex-1 px-3 py-2 bg-white border border-[#CFDEEA] rounded-xl text-xs text-[#1B365D] focus:outline-hidden focus:ring-2 focus:ring-[#4682B4]/40"
                    disabled={isUploadingPhotos}
                  />
                  <div className="flex items-center gap-2">
                    <button
                      type="button"
                      onClick={handleSubmitPhotoUrl}
                      disabled={isUploadingPhotos || !photoUrlInput.trim()}
                      className="py-2 px-3.5 bg-[#1B365D] hover:bg-[#132846] disabled:opacity-50 text-white rounded-xl text-xs font-bold transition-colors cursor-pointer"
                    >
                      {isUploadingPhotos ? 'Verifying...' : 'Add Photo'}
                    </button>
                    <button
                      type="button"
                      onClick={() => {
                        setShowPhotoUrlInput(false);
                        setPhotoUrlInput('');
                      }}
                      className="py-2 px-3 bg-white hover:bg-slate-100 border border-[#CFDEEA] text-[#4A6B82] rounded-xl text-xs font-semibold cursor-pointer"
                    >
                      Cancel
                    </button>
                  </div>
                </div>
              )}

              {/* Uploaded Photos Preview Grid */}
              {draftPhotos.length > 0 && (
                <div className="grid grid-cols-2 sm:grid-cols-4 gap-3 pt-1">
                  {draftPhotos.map((photo, idx) => (
                    <div key={idx} className="relative aspect-4/3 rounded-2xl overflow-hidden border border-[#CFDEEA] bg-white shadow-2xs group">
                      <img src={photo} alt={`BH photo ${idx + 1}`} className="w-full h-full object-cover" />
                      {idx === 0 ? (
                        <span className="absolute top-2 left-2 text-[9px] font-black uppercase bg-[#1B365D] text-white px-2 py-0.5 rounded-md shadow-xs">
                          Cover Photo
                        </span>
                      ) : (
                        <button
                          type="button"
                          onClick={() => handleMakeCoverPhoto(idx)}
                          className="absolute top-2 left-2 text-[9px] font-bold bg-black/60 hover:bg-black text-white px-1.5 py-0.5 rounded opacity-0 group-hover:opacity-100 transition-opacity"
                        >
                          Set Cover
                        </button>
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
            <div id="wizard-details" className="scroll-mt-24 p-4 sm:p-5 bg-[#F6F9FB] rounded-2xl border border-[#CFDEEA] space-y-4">
              <div className="flex items-center gap-2">
                <Home className="w-4 h-4 text-[#4682B4]" />
                <h4 className="text-xs font-black text-[#1B365D] uppercase tracking-wider">
                  4. Room Description &amp; Inclusions
                </h4>
              </div>

              <div className="grid grid-cols-1 sm:grid-cols-2 gap-3">
                <div>
                  <label className="block text-[11px] font-bold text-[#1B365D] mb-1">Room Cooling &amp; Ventilation</label>
                  <select
                    value={specRoomType}
                    onChange={(e) => setSpecRoomType(e.target.value)}
                    className="w-full text-xs p-2.5 bg-white border border-[#CFDEEA] rounded-xl focus:outline-hidden"
                  >
                    <option value="Air-Conditioned Room">Air-Conditioned Room (Split / Window Type)</option>
                    <option value="Ceiling / Wall Fan Room">Ceiling / Wall Electric Fan Room</option>
                    <option value="Screened Window Cross-Ventilation">Natural Screened Window Cross-Ventilation</option>
                  </select>
                </div>

                <div>
                  <label className="block text-[11px] font-bold text-[#1B365D] mb-1">Comfort Room (CR) Setup</label>
                  <select
                    value={specBathroomType}
                    onChange={(e) => setSpecBathroomType(e.target.value)}
                    className="w-full text-xs p-2.5 bg-white border border-[#CFDEEA] rounded-xl focus:outline-hidden"
                  >
                    <option value="Private en-suite CR">Private en-suite CR inside room</option>
                    <option value="Dedicated outside CR">Dedicated outside CR (Exclusive to room)</option>
                    <option value="Shared common CR with bidet">Shared common CR with bidet &amp; regular cleaning</option>
                  </select>
                </div>
              </div>

              {/* Furnishings Checkboxes */}
              <div>
                <label className="block text-[11px] font-bold text-[#1B365D] mb-1.5">Furnishings &amp; Inclusions Provided</label>

                {/* Not Applicable Checkbox Option */}
                <div className="mb-2.5">
                  <label className={`flex items-center gap-2.5 p-3 rounded-2xl border cursor-pointer transition-all ${
                    isNotApplicableFurnishings
                      ? 'bg-amber-50 border-amber-400 text-amber-950 font-bold shadow-2xs'
                      : 'bg-white border-[#CFDEEA] hover:border-amber-400 text-[#4A6B82]'
                  }`}>
                    <input
                      type="checkbox"
                      checked={isNotApplicableFurnishings}
                      onChange={(e) => handleToggleNotApplicableFurnishing(e.target.checked)}
                      className="w-4 h-4 text-amber-600 rounded border-gray-300 focus:ring-amber-500 cursor-pointer"
                    />
                    <div>
                      <span className="text-xs font-bold block">
                        Not Applicable (Bare unit / No furnishings provided)
                      </span>
                      <span className="text-[10px] text-[#6B7280] font-normal block">
                        Check this if tenants must bring their own foam, bedframe, desk, or wardrobe
                      </span>
                    </div>
                  </label>
                </div>

                {isNotApplicableFurnishings && (
                  <div className="mb-2 p-2 bg-amber-100/60 rounded-xl text-[11px] text-amber-900 font-semibold flex items-center gap-1.5">
                    <CheckCircle2 className="w-3.5 h-3.5 text-amber-700 shrink-0" />
                    <span>"Not Applicable" is active. Unit will be listed as an unfurnished bare room.</span>
                  </div>
                )}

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
                      className={`flex items-center gap-2 p-2 bg-white rounded-xl border transition-all ${
                        specFurnishings.includes(item)
                          ? 'border-[#4682B4] bg-[#F4F9F6]'
                          : 'border-[#CFDEEA] hover:border-[#4682B4]'
                      } ${isNotApplicableFurnishings ? 'opacity-40 pointer-events-none' : 'cursor-pointer'}`}
                    >
                      <input
                        type="checkbox"
                        disabled={isNotApplicableFurnishings}
                        checked={specFurnishings.includes(item)}
                        onChange={() => handleToggleFurnishingItem(item)}
                        className="w-4 h-4 text-[#4682B4] rounded border-gray-300 focus:ring-[#4682B4] cursor-pointer"
                      />
                      <span className="text-[#1B365D]">{item}</span>
                    </label>
                  ))}
                </div>
              </div>

              <div>
                <label className="block text-[11px] font-bold text-[#1B365D] mb-1">Additional Room Specifics (Optional)</label>
                <input
                  type="text"
                  placeholder="e.g. Spacious 14 sqm corner room with high ceiling and ceramic tile flooring."
                  value={specRoomNotes}
                  onChange={(e) => setSpecRoomNotes(e.target.value)}
                  className="w-full text-xs p-2.5 bg-white border border-[#CFDEEA] rounded-xl focus:outline-hidden"
                />
              </div>
            </div>

            {/* SECTION 4: WIFI & INTERNET SPECIFICS */}
            <div id="wizard-wifi" className="scroll-mt-24 p-4 sm:p-5 bg-[#F6F9FB] rounded-2xl border border-[#CFDEEA] space-y-4">
              <div className="flex items-center gap-2">
                <Wifi className="w-4 h-4 text-blue-700" />
                <h4 className="text-xs font-black text-[#1B365D] uppercase tracking-wider">
                  5. WiFi &amp; Internet Connection
                </h4>
              </div>

              <div className="grid grid-cols-1 sm:grid-cols-2 gap-3">
                <div>
                  <label className="block text-[11px] font-bold text-[#1B365D] mb-1">
                    Internet Connection Available?
                  </label>
                  <select
                    value={specWifiType}
                    onChange={(e) => setSpecWifiType(e.target.value as any)}
                    className="w-full text-xs p-2.5 bg-white border border-[#CFDEEA] rounded-xl focus:outline-hidden"
                  >
                    <option value="line_fiber">Yes - Line Fiber (High Speed)</option>
                    <option value="piso_wifi">Yes - Piso WiFi</option>
                    <option value="no_wifi">No Internet Connection</option>
                    <option value="others">Others (Specify connection)</option>
                  </select>
                  {specWifiType === 'others' && (
                    <input
                      type="text"
                      placeholder="Specify connection type (e.g. 5G Pocket WiFi, Starlink)"
                      value={specWifiCustomType}
                      onChange={(e) => setSpecWifiCustomType(e.target.value)}
                      className="mt-2 w-full text-xs p-2 bg-white border border-[#4682B4] rounded-xl focus:outline-hidden"
                    />
                  )}
                </div>

                <div>
                  <label className="block text-[11px] font-bold text-[#1B365D] mb-1">
                    Is WiFi part of the rent or added amount?
                  </label>
                  <select
                    value={specWifiCost}
                    onChange={(e) => setSpecWifiCost(e.target.value as any)}
                    className="w-full text-xs p-2.5 bg-white border border-[#CFDEEA] rounded-xl focus:outline-hidden"
                  >
                    <option value="included">Part of the Rent (Free / Included in Rent)</option>
                    <option value="additional_amount">Add Amount / Extra Monthly Fee</option>
                    <option value="piso_coin">Piso WiFi (Coin Slot / Voucher Vendo)</option>
                    <option value="others">Others (Specify billing)</option>
                  </select>
                  {specWifiCost === 'additional_amount' && (
                    <input
                      type="text"
                      placeholder="Additional amount (e.g. ₱150 / person / month)"
                      value={specWifiExtraAmount}
                      onChange={(e) => setSpecWifiExtraAmount(e.target.value)}
                      className="mt-2 w-full text-xs p-2 bg-white border border-[#4682B4] rounded-xl focus:outline-hidden"
                    />
                  )}
                  {specWifiCost === 'others' && (
                    <input
                      type="text"
                      placeholder="Specify billing arrangement"
                      value={specWifiCustomCost}
                      onChange={(e) => setSpecWifiCustomCost(e.target.value)}
                      className="mt-2 w-full text-xs p-2 bg-white border border-[#4682B4] rounded-xl focus:outline-hidden"
                    />
                  )}
                </div>
              </div>
            </div>

            {/* SECTION 5: WATER SUPPLY & DRINKING WATER */}
            <div id="wizard-water" className="scroll-mt-24 p-4 sm:p-5 bg-[#F6F9FB] rounded-2xl border border-[#CFDEEA] space-y-4">
              <div className="flex items-center gap-2">
                <Droplets className="w-4 h-4 text-cyan-600" />
                <h4 className="text-xs font-black text-[#1B365D] uppercase tracking-wider">
                  6. Water Supply &amp; Drinking Water
                </h4>
              </div>

              <div className="grid grid-cols-1 sm:grid-cols-3 gap-3">
                <div>
                  <label className="block text-[11px] font-bold text-[#1B365D] mb-1">Water Supply Available?</label>
                  <select
                    value={specWaterAvailable}
                    onChange={(e) => setSpecWaterAvailable(e.target.value as any)}
                    className="w-full text-xs p-2.5 bg-white border border-[#CFDEEA] rounded-xl focus:outline-hidden"
                  >
                    <option value="yes">Yes - Water supply available</option>
                    <option value="no">No - Limited / No direct supply</option>
                  </select>
                </div>

                <div>
                  <label className="block text-[11px] font-bold text-[#1B365D] mb-1">Daily Water Loss / Outage?</label>
                  <select
                    value={specWaterLossDaily}
                    onChange={(e) => setSpecWaterLossDaily(e.target.value as any)}
                    className="w-full text-xs p-2.5 bg-white border border-[#CFDEEA] rounded-xl focus:outline-hidden"
                  >
                    <option value="no">No daily water loss (24/7 continuous)</option>
                    <option value="yes">Yes - Daily scheduled interruption</option>
                    <option value="occasional">Occasional / Unscheduled only</option>
                  </select>
                </div>

                <div>
                  <label className="block text-[11px] font-bold text-[#1B365D] mb-1">
                    What time is water loss? (if applicable)
                  </label>
                  <input
                    type="text"
                    placeholder="e.g. 10:00 PM – 4:00 AM daily, or None"
                    value={specWaterLossTime}
                    disabled={specWaterLossDaily === 'no'}
                    onChange={(e) => setSpecWaterLossTime(e.target.value)}
                    className={`w-full text-xs p-2.5 bg-white border border-[#CFDEEA] rounded-xl focus:outline-hidden ${
                      specWaterLossDaily === 'no' ? 'opacity-50 cursor-not-allowed bg-gray-50' : ''
                    }`}
                  />
                </div>
              </div>

              <div className="grid grid-cols-1 sm:grid-cols-2 gap-3 pt-2 border-t border-[#EAF2F8]">
                <div>
                  <label className="block text-[11px] font-bold text-[#1B365D] mb-1">Water Billing</label>
                  <select
                    value={specWaterBilling}
                    onChange={(e) => setSpecWaterBilling(e.target.value)}
                    className="w-full text-xs p-2.5 bg-white border border-[#CFDEEA] rounded-xl focus:outline-hidden"
                  >
                    <option value="Free / Included in Rent">Free / Included in Rent</option>
                    <option value="Submetered per room (actual cu.m)">Submetered per room</option>
                    <option value="Fixed ₱150 / person / month">Fixed ₱150 / person / month</option>
                    <option value="Others">Others (Specify water billing)</option>
                  </select>
                  {specWaterBilling === 'Others' && (
                    <input
                      type="text"
                      placeholder="Specify water billing arrangement..."
                      value={specCustomWaterBilling}
                      onChange={(e) => setCustomWaterBilling(e.target.value)}
                      className="mt-2 w-full text-xs p-2 bg-white border border-[#4682B4] rounded-xl focus:outline-hidden"
                    />
                  )}
                </div>

                <div>
                  <label className="block text-[11px] font-bold text-[#1B365D] mb-1">Drinking Water Station</label>
                  <select
                    value={specDrinkingWater}
                    onChange={(e) => setSpecDrinkingWater(e.target.value)}
                    className="w-full text-xs p-2.5 bg-white border border-[#CFDEEA] rounded-xl focus:outline-hidden"
                  >
                    <option value="Free Purified Alkaline Water Dispenser provided">
                      Free Purified Water Dispenser Provided (Hot &amp; Cold)
                    </option>
                    <option value="Tenants bring own drinking water container">
                      Tenants bring own water container
                    </option>
                    <option value="Mineral water gallon delivered upon order">
                      Mineral water gallon delivered upon order
                    </option>
                    <option value="Others">Others (Specify)</option>
                  </select>
                  {specDrinkingWater === 'Others' && (
                    <input
                      type="text"
                      placeholder="Specify drinking water setup..."
                      value={specCustomDrinkingWater}
                      onChange={(e) => setCustomDrinkingWater(e.target.value)}
                      className="mt-2 w-full text-xs p-2 bg-white border border-[#4682B4] rounded-xl focus:outline-hidden"
                    />
                  )}
                </div>
              </div>

              <div>
                <label className="block text-[11px] font-bold text-[#1B365D] mb-1">
                  Address / Location of Nearest Refilling Station (if applicable)
                </label>
                <input
                  type="text"
                  placeholder="e.g. AquaPure Station, 30 meters down the street, right across the bakery"
                  value={specNearestWaterStation}
                  onChange={(e) => setSpecNearestWaterStation(e.target.value)}
                  className="w-full text-xs p-2.5 bg-white border border-[#CFDEEA] rounded-xl focus:outline-hidden"
                />
              </div>
            </div>

            {/* SECTION 6: ELECTRICITY & APPLIANCE POLICIES */}
            <div id="wizard-electric" className="scroll-mt-24 p-4 sm:p-5 bg-[#F6F9FB] rounded-2xl border border-[#CFDEEA] space-y-4">
              <div className="flex items-center gap-2">
                <Zap className="w-4 h-4 text-amber-500" />
                <h4 className="text-xs font-black text-[#1B365D] uppercase tracking-wider">
                  7. Electricity &amp; Appliance Policy
                </h4>
              </div>

              <div className="grid grid-cols-1 sm:grid-cols-2 gap-3">
                <div>
                  <label className="block text-[11px] font-bold text-[#1B365D] mb-1">Electric Metering</label>
                  <select
                    value={specElectricityBilling}
                    onChange={(e) => setSpecElectricityBilling(e.target.value)}
                    className="w-full text-xs p-2.5 bg-white border border-[#CFDEEA] rounded-xl focus:outline-hidden"
                  >
                    <option value="Electricity: Sub-metered (Individual digital submeter per room)">
                      Electricity: Sub-metered (Pay actual kWh used)
                    </option>
                    <option value="Electricity: Part of Rent (Electricity included in monthly rent)">
                      Electricity: Part of Rent (Included in monthly rent)
                    </option>
                    <option value="Electricity: Flat Rate Fee (Fixed monthly allowance)">
                      Electricity: Flat Rate Fee (Fixed monthly fee)
                    </option>
                    <option value="Others">Electricity: Others (Specify custom arrangement)</option>
                  </select>
                  {specElectricityBilling === 'Others' && (
                    <input
                      type="text"
                      placeholder="Specify electric metering arrangement..."
                      value={specCustomElectricityBilling}
                      onChange={(e) => setCustomElectricityBilling(e.target.value)}
                      className="mt-2 w-full text-xs p-2 bg-white border border-[#4682B4] rounded-xl focus:outline-hidden"
                    />
                  )}
                </div>

                <div>
                  <label className="block text-[11px] font-bold text-[#1B365D] mb-1">Rate per kWh (if submetered)</label>
                  <select
                    value={specElectricityRate}
                    onChange={(e) => setSpecElectricityRate(e.target.value)}
                    className="w-full text-xs p-2.5 bg-white border border-[#CFDEEA] rounded-xl focus:outline-hidden"
                  >
                    <option value="₱15 / kWh">₱15 / kWh</option>
                    <option value="₱16 / kWh">₱16 / kWh (Standard MECO/VECO rate)</option>
                    <option value="₱18 / kWh">₱18 / kWh</option>
                    <option value="₱20 / kWh">₱20 / kWh</option>
                    <option value="Actual VECO/MECO utility bill split">Actual utility bill split</option>
                    <option value="Others">Others (Specify rate per kWh)</option>
                  </select>
                  {specElectricityRate === 'Others' && (
                    <input
                      type="text"
                      placeholder="Specify custom rate (e.g. ₱17 / kWh or Commercial rate)"
                      value={specCustomElectricityRate}
                      onChange={(e) => setCustomElectricityRate(e.target.value)}
                      className="mt-2 w-full text-xs p-2 bg-white border border-[#4682B4] rounded-xl focus:outline-hidden"
                    />
                  )}
                </div>
              </div>

              <div>
                <label className="block text-[11px] font-bold text-[#1B365D] mb-1.5">Permitted Appliances in Room</label>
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
                      className="flex items-center gap-2 p-2 bg-white rounded-xl border border-[#CFDEEA] cursor-pointer hover:border-[#4682B4]"
                    >
                      {specAllowedAppliances.includes(appliance) ? (
                        <CheckSquare className="w-4 h-4 text-[#4682B4] shrink-0" />
                      ) : (
                        <Square className="w-4 h-4 text-gray-400 shrink-0" />
                      )}
                      <span className="text-[#1B365D]">{appliance}</span>
                    </label>
                  ))}
                </div>

                <div className="mt-3">
                  <label className="block text-[11px] font-bold text-[#1B365D] mb-1">
                    Other Permitted Appliances (Optional)
                  </label>
                  <input
                    type="text"
                    placeholder="e.g. Electric Fan, Air Fryer, Desktop Computer, Microwave"
                    value={specCustomApplianceInput}
                    onChange={(e) => setSpecCustomApplianceInput(e.target.value)}
                    className="w-full text-xs p-2.5 bg-white border border-[#CFDEEA] rounded-xl focus:outline-hidden"
                  />
                </div>
              </div>
            </div>

            {/* SECTION 7: HIGHWAY ACCESS & TRANSPORTATION PROXIMITY */}
            <div id="wizard-access" className="scroll-mt-24 p-4 sm:p-5 bg-[#F6F9FB] rounded-2xl border border-[#CFDEEA] space-y-4">
              <div className="flex items-center gap-2">
                <Navigation className="w-4 h-4 text-[#36648B]" />
                <h4 className="text-xs font-black text-[#1B365D] uppercase tracking-wider">
                  8. Highway Access &amp; Transport Proximity
                </h4>
              </div>

              <div>
                <label className="block text-[11px] font-bold text-[#1B365D] mb-1">
                  Proximity to Highway / Main Road *
                </label>
                <select
                  value={specRoadProximity}
                  onChange={(e) => setSpecRoadProximity(e.target.value)}
                  className="w-full text-xs p-2.5 bg-white border border-[#CFDEEA] rounded-xl focus:outline-hidden"
                >
                  <option value="Along National Highway / Main Road">Along National Highway / Main Thoroughfare</option>
                  <option value="1-2 minutes walk from Highway (approx 100m)">1-2 minutes walk from Highway (approx 100m)</option>
                  <option value="3-5 minutes walk from Highway (peaceful inner residential street)">3-5 minutes walk from Highway (Quiet inner street)</option>
                  <option value="Inside gated subdivision (peaceful & secure)">Inside gated subdivision with 24/7 guard</option>
                  <option value="Others">Others (Specify proximity)</option>
                </select>
                {specRoadProximity === 'Others' && (
                  <input
                    type="text"
                    placeholder="Specify highway proximity (e.g. 500m from bypass road, 5 minutes via tricycle)"
                    value={specCustomRoadProximity}
                    onChange={(e) => setCustomRoadProximity(e.target.value)}
                    className="mt-2 w-full text-xs p-2 bg-white border border-[#4682B4] rounded-xl focus:outline-hidden"
                  />
                )}
              </div>

              <div className="grid grid-cols-1 sm:grid-cols-2 gap-4">
                {/* Public Transport */}
                <div>
                  <label className="block text-[11px] font-bold text-[#1B365D] mb-1.5">Public Transport Access</label>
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
                        className="flex items-center gap-2 p-2 bg-white rounded-xl border border-[#CFDEEA] cursor-pointer hover:border-[#4682B4]"
                      >
                        {specPublicTransport.includes(transport) ? (
                          <CheckSquare className="w-4 h-4 text-[#4682B4] shrink-0" />
                        ) : (
                          <Square className="w-4 h-4 text-gray-400 shrink-0" />
                        )}
                        <span className="text-[#1B365D]">{transport}</span>
                      </label>
                    ))}
                  </div>
                </div>

                {/* Nearby Hubs */}
                <div>
                  <label className="block text-[11px] font-bold text-[#1B365D] mb-1.5">Nearby Key Landmarks</label>
                  <div className="space-y-1.5 text-xs">
                    {[
                      'Near IT Park / Business / Industrial Hub',
                      'Near 24/7 Convenience Store (7-Eleven / Uncle John\'s)',
                      'Near Public Market & Mall',
                      'Near University / College Campus',
                      'Near Hospital / Medical Clinic'
                    ].map(hub => (
                      <label
                        key={hub}
                        onClick={() => toggleArrayItem(specNearbyHubs, hub, setSpecNearbyHubs)}
                        className="flex items-center gap-2 p-2 bg-white rounded-xl border border-[#CFDEEA] cursor-pointer hover:border-[#4682B4]"
                      >
                        {specNearbyHubs.includes(hub) ? (
                          <CheckSquare className="w-4 h-4 text-[#4682B4] shrink-0" />
                        ) : (
                          <Square className="w-4 h-4 text-gray-400 shrink-0" />
                        )}
                        <span className="text-[#1B365D]">{hub}</span>
                      </label>
                    ))}
                  </div>

                  <div className="mt-2.5">
                    <label className="block text-[11px] font-bold text-[#1B365D] mb-1">
                      Other Nearby Landmark (Optional)
                    </label>
                    <input
                      type="text"
                      placeholder="e.g. Near Parish Church, Barangay Hall, Sports Complex"
                      value={specCustomNearbyHub}
                      onChange={(e) => setSpecCustomNearbyHub(e.target.value)}
                      className="w-full text-xs p-2 bg-white border border-[#CFDEEA] rounded-xl focus:outline-hidden"
                    />
                  </div>
                </div>
              </div>

              <div>
                <div className="flex items-center justify-between mb-1">
                  <label className="text-[11px] font-bold text-[#1B365D]">Specific Landmark Description</label>
                  <button
                    type="button"
                    onClick={async () => {
                      const coords = getCoordinatesForCity(draftProvince, draftCity);
                      const result = await findNearestLandmarkRealtime(coords.lat, coords.lng);
                      if (result) {
                        setDraftLandmark(`${result.distanceFormatted} from ${result.name} (${result.categoryLabel})`);
                      }
                    }}
                    className="text-[11px] text-[#4682B4] hover:underline font-bold flex items-center gap-1 cursor-pointer"
                  >
                    <Compass className="w-3.5 h-3.5" /> Auto-Check Nearest Landmark
                  </button>
                </div>
                <input
                  type="text"
                  placeholder="e.g. 150m from Pajo Barangay Hall, right behind 7-Eleven"
                  value={draftLandmark}
                  onChange={(e) => setDraftLandmark(e.target.value)}
                  className="w-full text-xs p-2.5 bg-white border border-[#CFDEEA] rounded-xl focus:outline-hidden"
                />
              </div>
            </div>

            {/* SECTION 8: SPECIFIC HOUSE RULES */}
            <div id="wizard-rules" className="scroll-mt-24 p-4 sm:p-5 bg-[#F6F9FB] rounded-2xl border border-[#CFDEEA] space-y-4">
              <div className="flex items-center gap-2">
                <Shield className="w-4 h-4 text-purple-700" />
                <h4 className="text-xs font-black text-[#1B365D] uppercase tracking-wider">
                  9. Specific House Rules
                </h4>
              </div>

              <div className="grid grid-cols-1 sm:grid-cols-2 gap-3">
                <div>
                  <label className="block text-[11px] font-bold text-[#1B365D] mb-1">Curfew &amp; Gate Policy</label>
                  <select
                    value={ruleCurfew}
                    onChange={(e) => setRuleCurfew(e.target.value)}
                    className="w-full text-xs p-2.5 bg-white border border-[#CFDEEA] rounded-xl focus:outline-hidden"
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
                  <label className="block text-[11px] font-bold text-[#1B365D] mb-1">Visitors Policy</label>
                  <select
                    value={ruleVisitors}
                    onChange={(e) => setRuleVisitors(e.target.value)}
                    className="w-full text-xs p-2.5 bg-white border border-[#CFDEEA] rounded-xl focus:outline-hidden"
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
                  <label className="block text-[11px] font-bold text-[#1B365D] mb-1">Cooking Policy</label>
                  <select
                    value={ruleCooking}
                    onChange={(e) => setRuleCooking(e.target.value)}
                    className="w-full text-xs p-2.5 bg-white border border-[#CFDEEA] rounded-xl focus:outline-hidden"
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
                  <label className="block text-[11px] font-bold text-[#1B365D] mb-1">Laundry &amp; Drying Policy</label>
                  <select
                    value={ruleLaundry}
                    onChange={(e) => setRuleLaundry(e.target.value)}
                    className="w-full text-xs p-2.5 bg-white border border-[#CFDEEA] rounded-xl focus:outline-hidden"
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
                  <label className="block text-[11px] font-bold text-[#1B365D] mb-1">Smoking &amp; Vaping</label>
                  <select
                    value={ruleSmoking}
                    onChange={(e) => setRuleSmoking(e.target.value)}
                    className="w-full text-xs p-2.5 bg-white border border-[#CFDEEA] rounded-xl focus:outline-hidden"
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
                  <label className="block text-[11px] font-bold text-[#1B365D] mb-1">Pets &amp; Quiet Hours</label>
                  <select
                    value={rulePets}
                    onChange={(e) => setRulePets(e.target.value)}
                    className="w-full text-xs p-2.5 bg-white border border-[#CFDEEA] rounded-xl focus:outline-hidden"
                  >
                    <option value="Strictly no pets allowed">Strictly no pets allowed</option>
                    <option value="Small caged pets allowed (hamster/fish/bird)">Small caged pets allowed</option>
                    <option value="Cats allowed with pet deposit">Cats allowed with deposit</option>
                  </select>
                </div>
              </div>

              <div>
                <label className="block text-[11px] font-bold text-[#1B365D] mb-1">Extra House Rules (Optional)</label>
                <input
                  type="text"
                  placeholder="e.g. Please turn off aircon when leaving room. No footwear on polished floors."
                  value={customRulesText}
                  onChange={(e) => setCustomRulesText(e.target.value)}
                  className="w-full text-xs p-2.5 bg-white border border-[#CFDEEA] rounded-xl focus:outline-hidden"
                />
              </div>
            </div>

            {/* SECTION: GENDER POLICY FOR RENTERS */}
            <div className="p-4 sm:p-5 bg-[#F6F9FB] rounded-3xl border border-[#CFDEEA] space-y-4">
              <div className="flex items-center justify-between">
                <div className="flex items-center gap-2">
                  <Users className="w-4 h-4 text-[#4682B4]" />
                  <h4 className="text-xs font-black text-[#1B365D] uppercase tracking-wider">
                    Gender Policy &amp; Accepted Tenants
                  </h4>
                </div>
                <span className="text-[10px] font-bold text-[#4682B4] bg-[#EAF2F8] px-2.5 py-0.5 rounded-full border border-[#CFDEEA]">
                  Shown Below Price
                </span>
              </div>

              <div className="space-y-3">
                <div>
                  <label className="block text-[11px] font-bold text-[#1B365D] mb-1.5">
                    What is the gender policy for this property? *
                  </label>
                  <div className="grid grid-cols-1 sm:grid-cols-2 gap-2 text-xs">
                    {[
                      { id: 'female_only', label: 'Female Only', desc: 'Women & female students only', sample: 'Female only boarding house. Exclusively for women students and working professionals. Strictly no male visitors inside bedrooms.' },
                      { id: 'male_only', label: 'Male Only', desc: 'Men & male students only', sample: 'Male only boarding house. Exclusively for men, students, and working professionals. Quiet study atmosphere.' },
                      { id: 'coed_separate_rooms', label: 'Co-ed (Separate Rooms / Wings)', desc: 'Separate floors/wings for men & women', sample: 'Co-ed property with separate designated floors/rooms and separate comfort rooms for male and female tenants.' },
                      { id: 'all', label: 'All Welcome / Co-ed', desc: 'Open to all genders', sample: 'Open to all genders (students, interns, and employees welcome).' },
                    ].map(policy => (
                      <label
                        key={policy.id}
                        onClick={() => {
                          setDraftGenderPolicy(policy.id as any);
                          setDraftGenderPolicyDetail(policy.sample);
                        }}
                        className={`p-3 rounded-2xl border cursor-pointer transition-all flex flex-col justify-between gap-1 ${
                          draftGenderPolicy === policy.id
                            ? 'bg-sky-50/70 border-[#4682B4] ring-1 ring-[#4682B4]'
                            : 'bg-white border-[#CFDEEA] hover:border-[#4682B4]'
                        }`}
                      >
                        <div className="flex items-center justify-between">
                          <span className="font-bold text-xs text-[#1B365D]">{policy.label}</span>
                          <input
                            type="radio"
                            name="genderPolicy"
                            checked={draftGenderPolicy === policy.id}
                            onChange={() => {
                              setDraftGenderPolicy(policy.id as any);
                              setDraftGenderPolicyDetail(policy.sample);
                            }}
                            className="text-[#4682B4]"
                          />
                        </div>
                        <span className="text-[11px] text-[#4A6B82]">{policy.desc}</span>
                      </label>
                    ))}
                  </div>
                </div>

                <div>
                  <label className="block text-[11px] font-bold text-[#1B365D] mb-1">
                    Simple Policy Detail for Renters *
                  </label>
                  <input
                    type="text"
                    required
                    placeholder="e.g. Female only boarding house. Exclusively for women students and working professionals. Strictly no male visitors inside bedrooms."
                    value={draftGenderPolicyDetail}
                    onChange={(e) => setDraftGenderPolicyDetail(e.target.value)}
                    className="w-full text-xs p-2.5 bg-white border border-[#CFDEEA] rounded-xl focus:outline-hidden focus:border-[#4682B4]"
                  />
                  <p className="text-[10px] text-[#4A6B82] mt-1">
                    💡 This simple detail is displayed prominently directly below the main price on the property details for renters.
                  </p>
                </div>
              </div>
            </div>

            {/* SECTION: ADVANCE RENT, SECURITY DEPOSIT & REFUNDABILITY */}
            <div className="p-4 sm:p-5 bg-[#F6F9FB] rounded-3xl border border-[#CFDEEA] space-y-4">
              <div className="flex items-center justify-between">
                <div className="flex items-center gap-2">
                  <Coins className="w-4 h-4 text-emerald-600" />
                  <h4 className="text-xs font-black text-[#1B365D] uppercase tracking-wider">
                    Advance Rent, Security Deposit &amp; Refund Policy
                  </h4>
                </div>
                <span className="text-[10px] font-bold text-emerald-700 bg-emerald-50 px-2.5 py-0.5 rounded-full border border-emerald-200">
                  Move-In Terms
                </span>
              </div>

              <div className="space-y-4">
                {/* Advance Rent Question */}
                <div>
                  <label className="block text-[11px] font-bold text-[#1B365D] mb-1.5">
                    How many months advance rent is required upon move-in? *
                  </label>
                  <div className="grid grid-cols-1 sm:grid-cols-3 gap-2 text-xs">
                    {[
                      { val: 1, label: '1 Month Advance', desc: 'Standard requirement' },
                      { val: 2, label: '2 Months Advance', desc: 'For long-term contracts' },
                      { val: 0, label: 'No Advance Required', desc: 'Pay 1st month on move-in day' },
                    ].map(item => (
                      <button
                        key={item.val}
                        type="button"
                        onClick={() => setDraftAdvanceMonths(item.val)}
                        className={`p-3 rounded-2xl border text-left transition-all cursor-pointer ${
                          draftAdvanceMonths === item.val
                            ? 'bg-emerald-50 border-emerald-500 ring-1 ring-emerald-500'
                            : 'bg-white border-[#CFDEEA] hover:border-emerald-400'
                        }`}
                      >
                        <span className="font-bold text-xs text-[#1B365D] block">{item.label}</span>
                        <span className="text-[10px] text-[#4A6B82] block mt-0.5">{item.desc}</span>
                      </button>
                    ))}
                  </div>
                </div>

                {/* Security Deposit Question */}
                <div className="p-3.5 bg-white rounded-2xl border border-[#CFDEEA] space-y-3">
                  <div className="flex flex-col sm:flex-row sm:items-center justify-between gap-2">
                    <div>
                      <label className="block text-[11px] font-bold text-[#1B365D]">
                        Is a security deposit required upon move-in? *
                      </label>
                      <span className="text-[10px] text-[#4A6B82]">
                        Held during tenancy for room damages or unpaid utility bills.
                      </span>
                    </div>
                    <div className="flex items-center gap-2">
                      <button
                        type="button"
                        onClick={() => setDraftHasSecurityDeposit('yes')}
                        className={`px-3 py-1.5 rounded-xl text-xs font-bold transition cursor-pointer border ${
                          draftHasSecurityDeposit === 'yes'
                            ? 'bg-emerald-600 text-white border-emerald-600'
                            : 'bg-[#F6F9FB] text-[#4A6B82] border-[#CFDEEA]'
                        }`}
                      >
                        Yes, Deposit Required
                      </button>
                      <button
                        type="button"
                        onClick={() => setDraftHasSecurityDeposit('no')}
                        className={`px-3 py-1.5 rounded-xl text-xs font-bold transition cursor-pointer border ${
                          draftHasSecurityDeposit === 'no'
                            ? 'bg-stone-700 text-white border-stone-700'
                            : 'bg-[#F6F9FB] text-[#4A6B82] border-[#CFDEEA]'
                        }`}
                      >
                        No Deposit
                      </button>
                    </div>
                  </div>

                  {draftHasSecurityDeposit === 'yes' && (
                    <div className="pt-2 border-t border-[#F6F9FB] grid grid-cols-1 sm:grid-cols-2 gap-3">
                      <div>
                        <label className="block text-[11px] font-bold text-[#1B365D] mb-1">
                          Security Deposit Amount (₱) *
                        </label>
                        <input
                          type="number"
                          min={0}
                          value={draftSecurityDepositAmount}
                          onChange={(e) => setDraftSecurityDepositAmount(parseInt(e.target.value, 10) || 0)}
                          className="w-full text-xs p-2.5 bg-[#F6F9FB] border border-[#CFDEEA] rounded-xl font-bold text-[#1B365D] focus:outline-hidden focus:border-[#4682B4]"
                        />
                      </div>

                      <div>
                        <label className="block text-[11px] font-bold text-[#1B365D] mb-1">
                          Is the security deposit refundable upon move-out? *
                        </label>
                        <select
                          value={draftDepositRefundable}
                          onChange={(e) => setDraftDepositRefundable(e.target.value as any)}
                          className="w-full text-xs p-2.5 bg-[#F6F9FB] border border-[#CFDEEA] rounded-xl font-semibold text-[#1B365D] focus:outline-hidden focus:border-[#4682B4]"
                        >
                          <option value="refundable">✓ Yes, 100% Refundable</option>
                          <option value="conditional">⚠️ Conditional (Subject to damage/utility deductions)</option>
                          <option value="non_refundable">✕ Non-Refundable</option>
                        </select>
                      </div>

                      <div className="sm:col-span-2">
                        <label className="block text-[11px] font-bold text-[#1B365D] mb-1">
                          Refund Terms / Timeline for Renters
                        </label>
                        <input
                          type="text"
                          placeholder="e.g. Refundable within 7-15 days after move-out inspection and utility bills clearance"
                          value={draftDepositTerms}
                          onChange={(e) => setDraftDepositTerms(e.target.value)}
                          className="w-full text-xs p-2.5 bg-[#F6F9FB] border border-[#CFDEEA] rounded-xl focus:outline-hidden focus:border-[#4682B4]"
                        />
                      </div>
                    </div>
                  )}
                </div>
              </div>
            </div>



            {/* SECTION 10: HOST LEGAL PROOF FOR VERIFICATION */}
            <div id="wizard-verify" className="scroll-mt-24 p-4 sm:p-5 bg-[#F6F9FB] rounded-2xl border border-[#CFDEEA] space-y-4">
              <div className="flex items-center gap-2">
                <ShieldCheck className="w-4 h-4 text-[#4682B4]" />
                <h4 className="text-xs font-black text-[#1B365D] uppercase tracking-wider">
                  10. Host Authorization &amp; Government ID
                </h4>
              </div>

              <div className="grid grid-cols-1 sm:grid-cols-2 gap-3">
                <div>
                  <label className="block text-[11px] font-bold text-[#1B365D] mb-1">Your Legal Authority</label>
                  <select
                    value={draftOwnership}
                    onChange={(e) => setDraftOwnership(e.target.value)}
                    className="w-full text-xs p-2.5 bg-white border border-[#CFDEEA] rounded-xl focus:outline-hidden"
                  >
                    <option value="owner">Direct Property Owner (Title Deed / Tax Dec)</option>
                    <option value="authorized_manager">Authorized Property Manager (Notarized SPA)</option>
                    <option value="caretaker">Authorized Caretaker / Relative</option>
                    <option value="master_tenant">Master Tenant / Sublessor with Landlord Consent</option>
                    <option value="others">Others (Specify Legal Authority)</option>
                  </select>
                  {draftOwnership === 'others' && (
                    <input
                      type="text"
                      placeholder="Specify your legal authority (e.g. Administrator of Estate, Power of Attorney)"
                      value={draftCustomOwnership}
                      onChange={(e) => setDraftCustomOwnership(e.target.value)}
                      className="mt-2 w-full text-xs p-2 bg-white border border-[#4682B4] rounded-xl font-semibold focus:outline-hidden"
                    />
                  )}
                </div>

                <div className="space-y-1.5">
                  <label className="block text-[11px] font-bold text-[#1B365D]">Government ID Verification</label>
                  <div className="p-3 bg-[#EAF2F8]/80 border border-[#CFDEEA] rounded-xl flex items-start gap-2.5">
                    <Smartphone className="w-4 h-4 text-[#1B365D] shrink-0 mt-0.5" />
                    <div className="text-[11px] text-[#1B365D] leading-relaxed">
                      <span className="font-bold block">Scan your ID in the Balay-Inn mobile app</span>
                      <span className="text-[#4A6B82]">
                        To add identity documents or scan a government ID, please log in to the Balay-Inn mobile app using this same account.
                      </span>
                    </div>
                  </div>
                </div>
              </div>
            </div>

          </div>

          {/* Form Actions & Submission Progress Bar */}
          <div className="pt-4 border-t border-[#EAF2F8] space-y-3">
            {isSubmittingDraft && (
              <div className="p-3.5 bg-[#EAF2F8] border border-[#CFDEEA] rounded-2xl space-y-2 animate-in fade-in" role="status" aria-live="polite">
                <div className="flex items-center justify-between text-xs font-semibold text-[#1B365D]">
                  <span className="flex items-center gap-2">
                    <Loader2 className="w-3.5 h-3.5 animate-spin text-[#4682B4]" />
                    <span>{submitStatusLabel || (editingListingId ? 'Saving changes...' : 'Submitting property...')}</span>
                  </span>
                  <span className="text-[#4682B4] tabular-nums">{submitProgress}%</span>
                </div>
                <div className="w-full h-2.5 bg-white rounded-full overflow-hidden border border-[#CFDEEA]">
                  <div
                    className="h-full bg-[#1B365D] rounded-full transition-all duration-300 ease-out"
                    style={{ width: `${Math.max(8, submitProgress)}%` }}
                  />
                </div>
                <p className="text-[11px] text-[#4A6B82]">
                  {editingListingId
                    ? 'Updating your listing details...'
                    : 'Please wait while we save your property. A notification will be sent in the app when it is live.'}
                </p>
              </div>
            )}

            <div className="flex flex-col sm:flex-row items-center gap-3">
              <button
                type="button"
                onClick={handleCancelEdit}
                disabled={isSubmittingDraft}
                className="w-full sm:w-auto py-3 px-6 bg-gray-100 hover:bg-gray-200 disabled:opacity-60 text-[#4A6B82] rounded-2xl font-bold text-xs transition-colors cursor-pointer"
              >
                Cancel
              </button>
              <button
                type="submit"
                disabled={isSubmittingDraft}
                className="w-full sm:flex-1 py-3 px-6 bg-[#1B365D] hover:bg-[#132846] text-white rounded-2xl font-bold text-xs shadow-md transition-colors flex items-center justify-center gap-2 cursor-pointer disabled:opacity-75 disabled:cursor-not-allowed"
              >
                {isSubmittingDraft ? (
                  <>
                    <Loader2 className="w-4 h-4 animate-spin text-[#5B9BD5]" />
                    <span>{editingListingId ? 'Saving Changes...' : 'Submitting Property...'}</span>
                  </>
                ) : (
                  <>
                    <Send className="w-4 h-4 text-[#5B9BD5]" />
                    <span>{editingListingId ? '✓ Save & Update Property Details' : 'Submit Property for Verification'}</span>
                  </>
                )}
              </button>
            </div>
          </div>
        </form>
      )}

      {/* Delete Property Confirmation Modal */}
      {listingToDelete && (
        <div className="fixed inset-0 z-50 flex items-center justify-center p-4 bg-black/60 backdrop-blur-xs overflow-y-auto animate-in fade-in">
          <div className="bg-white rounded-3xl max-w-md w-full max-h-[90dvh] overflow-y-auto p-6 shadow-2xl border border-red-200 space-y-4 my-auto">
            <div className="w-12 h-12 rounded-2xl bg-red-50 text-red-600 flex items-center justify-center mx-auto">
              <Trash2 className="w-6 h-6" />
            </div>

            <div className="text-center space-y-1">
              <h3 className="font-extrabold text-lg text-[#1B365D]">Delete Property?</h3>
              <p className="text-xs text-[#4A6B82]">
                Are you sure you want to permanently delete <strong className="text-[#1B365D]">"{listingToDelete.title}"</strong>?
              </p>
            </div>

            <div className="p-3 bg-[#F6F9FB] rounded-2xl border border-[#CFDEEA] text-xs space-y-1.5 text-[#4A6B82]">
              <div className="flex justify-between">
                <span>Location:</span>
                <span className="font-semibold text-[#1B365D]">{listingToDelete.barangay}, {listingToDelete.city}</span>
              </div>
              <div className="flex justify-between">
                <span>Room Types:</span>
                <span className="font-semibold text-[#1B365D]">{listingToDelete.rooms.length} rooms</span>
              </div>
              <div className="flex justify-between">
                <span>Live Vacant Beds:</span>
                <span className="font-semibold text-[#4682B4]">{listingToDelete.totalAvailableBeds} of {listingToDelete.totalCapacity} beds</span>
              </div>
              <p className="text-[11px] text-red-600 font-medium pt-1 border-t border-[#EAF2F8]">
                ⚠️ Warning: This will permanently remove this boarding house, room types, live bed availability, and photos from the platform.
              </p>
            </div>

            <div className="flex items-center gap-3 pt-2">
              <button
                type="button"
                onClick={() => setListingToDelete(null)}
                disabled={isDeleting}
                className="flex-1 py-2.5 px-4 bg-gray-100 hover:bg-gray-200 text-gray-700 rounded-xl text-xs font-bold transition-colors cursor-pointer"
              >
                Cancel
              </button>
              <button
                type="button"
                onClick={handleConfirmDelete}
                disabled={isDeleting}
                className="flex-1 py-2.5 px-4 bg-red-600 hover:bg-red-700 text-white rounded-xl text-xs font-bold shadow-md transition-colors flex items-center justify-center gap-1.5 cursor-pointer disabled:opacity-50"
              >
                {isDeleting ? (
                  <>
                    <Loader2 className="w-3.5 h-3.5 animate-spin" />
                    <span>Deleting...</span>
                  </>
                ) : (
                  <>
                    <Trash2 className="w-3.5 h-3.5" />
                    <span>Yes, Delete</span>
                  </>
                )}
              </button>
            </div>
          </div>
        </div>
      )}

      {/* Confirm Stay & Deduct Bed Modal for Host */}
      {confirmingInquiry && (() => {
        const listing = hostListings.find(l => l.id === confirmingInquiry.listingId) || 
          storageService.getListings('host').find(l => l.id === confirmingInquiry.listingId);
        const rooms = listing?.rooms || [];

        return (
          <div className="fixed inset-0 z-50 flex items-center justify-center p-4 bg-black/60 backdrop-blur-xs overflow-y-auto animate-in fade-in duration-200">
            <div className="bg-white rounded-3xl max-w-md w-full max-h-[90dvh] overflow-y-auto p-6 space-y-4 shadow-2xl border border-[#CFDEEA] animate-in zoom-in-95 duration-200 my-auto">
              <div className="flex items-center justify-between border-b border-[#EAF2F8] pb-3">
                <div className="flex items-center gap-2">
                  <div className="w-8 h-8 rounded-xl bg-emerald-100 text-emerald-700 flex items-center justify-center">
                    <CheckCircle2 className="w-4 h-4" />
                  </div>
                  <div>
                    <h3 className="text-sm font-extrabold text-[#1B365D]">Confirm Stay &amp; Reserve Bed</h3>
                    <span className="text-[11px] text-[#4A6B82] block">{confirmingInquiry.listingTitle}</span>
                  </div>
                </div>
                <button
                  type="button"
                  onClick={() => setConfirmingInquiry(null)}
                  className="p-1 text-[#8C9E92] hover:text-[#1B365D] rounded-lg transition cursor-pointer"
                >
                  <X className="w-4 h-4" />
                </button>
              </div>

              {/* Tenant Details */}
              <div className="p-3 bg-[#F6F9FB] rounded-2xl border border-[#CFDEEA] text-xs space-y-1">
                <div className="flex justify-between">
                  <span className="text-[#4A6B82]">Tenant Name:</span>
                  <span className="font-extrabold text-[#1B365D]">{confirmingInquiry.renterName}</span>
                </div>
                <div className="flex justify-between">
                  <span className="text-[#4A6B82]">Contact:</span>
                  <span className="font-semibold text-[#1B365D]">{confirmingInquiry.renterPhone}</span>
                </div>
                {confirmingInquiry.targetMoveInDate && (
                  <div className="flex justify-between">
                    <span className="text-[#4A6B82]">Target Move-In:</span>
                    <span className="font-bold text-[#4682B4]">{confirmingInquiry.targetMoveInDate}</span>
                  </div>
                )}
                {confirmingInquiry.preferredViewingDate && (
                  <div className="flex justify-between">
                    <span className="text-[#4A6B82]">Viewing:</span>
                    <span className="font-medium text-[#1B365D]">{confirmingInquiry.preferredViewingDate}</span>
                  </div>
                )}
              </div>

              {/* Room Selection */}
              <div className="space-y-2">
                <label className="block text-xs font-bold text-[#1B365D]">
                  Assign Room (1 Bed will be deducted):
                </label>
                {rooms.length === 0 ? (
                  <div className="p-3 bg-amber-50 rounded-xl border border-amber-200 text-xs text-amber-900">
                    No specific rooms configured. 1 bed will be deducted from property general vacancy.
                  </div>
                ) : (
                  <div className="space-y-1.5 max-h-44 overflow-y-auto">
                    {rooms.map((room) => {
                      const hasBeds = room.availableBeds > 0;
                      return (
                        <label
                          key={room.id}
                          className={`flex items-center justify-between p-2.5 rounded-xl border cursor-pointer text-xs transition ${
                            selectedConfirmRoomId === room.id
                              ? 'border-[#4682B4] bg-sky-50/50'
                              : 'border-[#CFDEEA] hover:bg-[#F6F9FB]'
                          }`}
                        >
                          <div className="flex items-center gap-2">
                            <input
                              type="radio"
                              name="confirm_room_choice"
                              value={room.id}
                              checked={selectedConfirmRoomId === room.id}
                              onChange={() => setSelectedConfirmRoomId(room.id)}
                              className="accent-[#4682B4]"
                            />
                            <div>
                              <span className="font-bold text-[#1B365D] block">{room.name}</span>
                              <span className="text-[10px] text-[#8C9E92]">
                                ₱{room.monthlyRent.toLocaleString()}/mo · {room.genderRule === 'all' ? 'Any Gender' : room.genderRule === 'female_only' ? 'Female Only' : 'Male Only'}
                              </span>
                            </div>
                          </div>
                          <span className={`text-[11px] font-extrabold px-2 py-0.5 rounded-full ${
                            hasBeds ? 'bg-emerald-100 text-emerald-800' : 'bg-rose-100 text-rose-800'
                          }`}>
                            {room.availableBeds} beds left
                          </span>
                        </label>
                      );
                    })}
                  </div>
                )}
              </div>

              {/* Optional welcome instructions */}
              <div className="space-y-1">
                <label className="block text-[11px] font-bold text-[#1B365D]">
                  Optional Welcome Note or Instructions for Renter:
                </label>
                <input
                  type="text"
                  placeholder="e.g. Welcome! Please meet Ate Nena at the front gate upon arrival."
                  value={confirmStayNote}
                  onChange={(e) => setConfirmStayNote(e.target.value)}
                  className="w-full text-xs p-2.5 bg-[#F6F9FB] border border-[#CFDEEA] rounded-xl focus:outline-hidden focus:border-[#4682B4]"
                />
              </div>

              {/* Automated System Notice */}
              <div className="p-3 bg-emerald-50 border border-emerald-200 rounded-2xl text-[11px] text-emerald-900 leading-snug">
                ✓ When confirmed, <strong>1 bed</strong> will be deducted from your vacancy and <strong>{confirmingInquiry.renterName}</strong> will receive an instant notification on their viewing request!
              </div>

              {/* Action buttons */}
              <div className="flex items-center gap-2 pt-2">
                <button
                  type="button"
                  onClick={() => setConfirmingInquiry(null)}
                  className="flex-1 py-2.5 px-4 bg-gray-100 hover:bg-gray-200 text-gray-700 rounded-xl text-xs font-bold transition cursor-pointer"
                >
                  Cancel
                </button>
                <button
                  type="button"
                  onClick={handleExecuteConfirmStay}
                  className="flex-1 py-2.5 px-4 bg-emerald-600 hover:bg-emerald-700 text-white rounded-xl text-xs font-bold transition shadow-xs cursor-pointer flex items-center justify-center gap-1.5"
                >
                  <Check className="w-3.5 h-3.5" />
                  <span>Confirm Stay</span>
                </button>
              </div>
            </div>
          </div>
        );
      })()}
    </div>
  );
};
