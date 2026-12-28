import React, { useState } from 'react';
import { 
  X, Mail, Building, MapPin, Phone, User, 
  Send, ShieldAlert, CheckCircle2, Camera, Upload, AlertCircle, FileText
} from 'lucide-react';
import { UserProfile } from '../types';
import { storageService } from '../services/storage';

interface Props {
  isOpen: boolean;
  onClose: () => void;
  currentUser: UserProfile;
  initialTitle?: string;
  initialAddress?: string;
  initialBarangay?: string;
  initialCity?: string;
  initialProvince?: string;
  initialLandmark?: string;
  initialPhotos?: string[];
  initialLat?: number;
  initialLng?: number;
}

export const HostAdminRequestModal: React.FC<Props> = ({
  isOpen,
  onClose,
  currentUser,
  initialTitle = '',
  initialAddress = '',
  initialBarangay = 'Pajo',
  initialCity = 'Lapu-Lapu City',
  initialProvince = 'Cebu',
  initialLandmark = '',
  initialPhotos = [],
  initialLat = 10.3157,
  initialLng = 123.8854,
}) => {
  const [hostName, setHostName] = useState(currentUser.name || '');
  const [hostPhone, setHostPhone] = useState(currentUser.phone || '');
  const [hostEmail, setHostEmail] = useState(currentUser.email || '');
  const [propertyTitle, setPropertyTitle] = useState(initialTitle || 'My Boarding House');
  const [exactAddress, setExactAddress] = useState(initialAddress || '');
  const [barangay, setBarangay] = useState(initialBarangay || 'Pajo');
  const [city, setCity] = useState(initialCity || 'Lapu-Lapu City');
  const [province, setProvince] = useState(initialProvince || 'Cebu');
  const [landmark, setLandmark] = useState(initialLandmark || '');
  const [photos, setPhotos] = useState<string[]>(initialPhotos.length > 0 ? initialPhotos : []);
  const [newPhotoUrl, setNewPhotoUrl] = useState('');
  const [notes, setNotes] = useState('');
  const [isSubmitted, setIsSubmitted] = useState(false);
  const [submitting, setSubmitting] = useState(false);

  if (!isOpen) return null;

  const adminEmail = 'admin.verify@lapulapucity.gov.ph';

  const handleAddPhoto = () => {
    if (newPhotoUrl.trim()) {
      setPhotos([...photos, newPhotoUrl.trim()]);
      setNewPhotoUrl('');
    }
  };

  const handleFileUpload = (e: React.ChangeEvent<HTMLInputElement>) => {
    const files = e.target.files;
    if (!files || files.length === 0) return;

    for (let i = 0; i < files.length; i++) {
      const file = files[i];
      const reader = new FileReader();
      reader.onload = (loadEvt) => {
        if (loadEvt.target?.result) {
          setPhotos(prev => [...prev, loadEvt.target!.result as string]);
        }
      };
      reader.readAsDataURL(file);
    }
  };

  const handleEmailDirectly = () => {
    const subject = encodeURIComponent(`[Host Verification Request] ${propertyTitle} - ${hostName}`);
    const bodyContent = [
      `MUNICIPAL HOST VERIFICATION & CREDENTIAL REQUEST`,
      `--------------------------------------------------`,
      `Host Full Name: ${hostName}`,
      `Contact Phone: ${hostPhone}`,
      `Account Email: ${hostEmail}`,
      ``,
      `PROPERTY DETAILS:`,
      `Boarding House Title: ${propertyTitle}`,
      `Exact Address: ${exactAddress}`,
      `Barangay & City: ${barangay}, ${city}, ${province}`,
      `Nearby Landmark: ${landmark}`,
      `Coordinates: Lat ${initialLat}, Lng ${initialLng}`,
      ``,
      `EXPLANATION / REASON NO VALID ID ON HAND:`,
      notes || 'Government ID is currently pending renewal / barangay clearance verification.',
      ``,
      `PROPERTY PHOTOS ATTACHED: ${photos.length} photos`,
      photos.slice(0, 3).map((p, idx) => `Photo ${idx + 1}: ${p.startsWith('data:') ? '[Base64 Photo Data Attached]' : p}`).join('\n'),
      ``,
      `Request: Please inspect location and provision verified Host Landlord credentials.`,
    ].join('\n');

    window.location.href = `mailto:${adminEmail}?subject=${subject}&body=${encodeURIComponent(bodyContent)}`;
  };

  const handleSubmitToDesk = (e: React.FormEvent) => {
    e.preventDefault();
    setSubmitting(true);

    try {
      // Record in storage as an official Host Verification Application
      storageService.recordAudit({
        actorId: currentUser.id,
        actorName: hostName,
        actorRole: 'host',
        action: 'VERIFY_HOST_IDENTITY',
        targetId: `host-req-${Date.now()}`,
        targetType: 'user',
        details: `Host Verification Request: ${propertyTitle} in ${barangay}, ${city}. Photos: ${photos.length}. Note: ${notes}`,
      });

      setIsSubmitted(true);
      setTimeout(() => {
        setSubmitting(false);
      }, 1200);
    } catch (err) {
      setSubmitting(false);
    }
  };

  return (
    <div className="fixed inset-0 z-50 flex items-center justify-center p-3 sm:p-4 bg-black/70 backdrop-blur-xs overflow-y-auto animate-in fade-in duration-200">
      <div className="bg-white rounded-3xl max-w-lg w-full max-h-[90dvh] overflow-y-auto shadow-2xl border border-[#CFDEEA] animate-in zoom-in-95 duration-200 my-auto">
        
        {/* Header */}
        <div className="sticky top-0 z-10 px-6 py-4 border-b border-[#EAF2F8] flex items-center justify-between bg-[#F6F9FB]">
          <div className="flex items-center gap-2.5">
            <div className="w-9 h-9 rounded-xl bg-purple-100 text-purple-700 flex items-center justify-center font-bold">
              <Mail className="w-4 h-4" />
            </div>
            <div>
              <h3 className="text-base font-extrabold text-[#1B365D]">
                Email Municipal Admin Request
              </h3>
              <p className="text-[11px] text-[#4A6B82]">
                Fallback verification if you do not have a valid government ID
              </p>
            </div>
          </div>
          <button
            type="button"
            onClick={onClose}
            className="p-1.5 rounded-full hover:bg-gray-200 text-[#4A6B82] transition-colors cursor-pointer"
          >
            <X className="w-5 h-5" />
          </button>
        </div>

        {/* Content */}
        {isSubmitted ? (
          <div className="p-8 text-center space-y-4">
            <div className="w-14 h-14 rounded-2xl bg-emerald-100 text-emerald-700 flex items-center justify-center mx-auto">
              <CheckCircle2 className="w-8 h-8" />
            </div>
            <div>
              <h4 className="text-lg font-black text-[#1B365D]">Request Submitted to Admin Desk</h4>
              <p className="text-xs text-[#4A6B82] mt-1 max-w-sm mx-auto leading-relaxed">
                Your verification request for <strong className="text-[#1B365D]">"{propertyTitle}"</strong> in {barangay}, {city} has been received by municipal administrators. A verification administrator will review your photos and location to provision your host credentials.
              </p>
            </div>

            <div className="pt-2 flex flex-col sm:flex-row gap-2 justify-center">
              <button
                type="button"
                onClick={handleEmailDirectly}
                className="px-4 py-2 bg-purple-600 hover:bg-purple-700 text-white rounded-xl text-xs font-bold transition flex items-center justify-center gap-1.5 cursor-pointer"
              >
                <Mail className="w-3.5 h-3.5" />
                <span>Also Open in My Email Client</span>
              </button>
              <button
                type="button"
                onClick={onClose}
                className="px-4 py-2 bg-gray-100 hover:bg-gray-200 text-[#1B365D] rounded-xl text-xs font-bold transition cursor-pointer"
              >
                Close
              </button>
            </div>
          </div>
        ) : (
          <form onSubmit={handleSubmitToDesk} className="p-6 space-y-4 max-h-[80vh] overflow-y-auto">
            
            {/* Info notice */}
            <div className="p-3 bg-purple-50 rounded-2xl border border-purple-200 flex items-start gap-2.5 text-xs text-purple-900">
              <ShieldAlert className="w-4 h-4 text-purple-600 shrink-0 mt-0.5" />
              <div>
                <span className="font-extrabold block">Municipal Verification Protocol</span>
                <p className="text-[11px] text-purple-800 leading-relaxed mt-0.5">
                  Municipal administrators verify legitimate property operators in Visayas. Send photos of the property facade, rooms, and exact location so an administrator can create your host credentials.
                </p>
              </div>
            </div>

            {/* Host Details */}
            <div className="grid grid-cols-1 sm:grid-cols-2 gap-3">
              <div>
                <label className="block text-[11px] font-bold text-[#1B365D] mb-1">Host Full Name</label>
                <input
                  type="text"
                  required
                  value={hostName}
                  onChange={(e) => setHostName(e.target.value)}
                  className="w-full text-xs p-2 bg-[#F6F9FB] border border-[#CFDEEA] rounded-xl font-medium"
                />
              </div>
              <div>
                <label className="block text-[11px] font-bold text-[#1B365D] mb-1">Contact Mobile Number</label>
                <input
                  type="tel"
                  required
                  value={hostPhone}
                  onChange={(e) => setHostPhone(e.target.value)}
                  className="w-full text-xs p-2 bg-[#F6F9FB] border border-[#CFDEEA] rounded-xl font-medium"
                />
              </div>
            </div>

            {/* Property Title & Address */}
            <div>
              <label className="block text-[11px] font-bold text-[#1B365D] mb-1">Boarding House Title / Name</label>
              <input
                type="text"
                required
                value={propertyTitle}
                onChange={(e) => setPropertyTitle(e.target.value)}
                placeholder="e.g. Mendoza Residence Dormitory"
                className="w-full text-xs p-2 bg-[#F6F9FB] border border-[#CFDEEA] rounded-xl font-medium"
              />
            </div>

            <div>
              <label className="block text-[11px] font-bold text-[#1B365D] mb-1">Exact Address &amp; Barangay</label>
              <input
                type="text"
                required
                value={exactAddress}
                onChange={(e) => setExactAddress(e.target.value)}
                placeholder="e.g. Purok 3, Near Barangay Hall, Pajo, Lapu-Lapu City"
                className="w-full text-xs p-2 bg-[#F6F9FB] border border-[#CFDEEA] rounded-xl font-medium"
              />
            </div>

            <div>
              <label className="block text-[11px] font-bold text-[#1B365D] mb-1">Nearest Landmark / Directions</label>
              <input
                type="text"
                value={landmark}
                onChange={(e) => setLandmark(e.target.value)}
                placeholder="e.g. 50m behind Gaisano Grand Mall, blue two-storey gate"
                className="w-full text-xs p-2 bg-[#F6F9FB] border border-[#CFDEEA] rounded-xl font-medium"
              />
            </div>

            {/* Pictures of the Boarding House */}
            <div className="space-y-2">
              <label className="block text-[11px] font-bold text-[#1B365D] flex items-center justify-between">
                <span>Boarding House Photos (Facade &amp; Rooms) *</span>
                <span className="text-[10px] text-[#4A6B82]">{photos.length} photos selected</span>
              </label>

              {/* Upload input */}
              <div className="flex gap-2">
                <label className="flex-1 p-2 bg-[#F6F9FB] border border-dashed border-[#4682B4] rounded-xl flex items-center justify-center gap-1.5 text-xs text-[#1B365D] font-bold cursor-pointer hover:bg-sky-50 transition">
                  <Camera className="w-4 h-4 text-[#4682B4]" />
                  <span>Upload Photos from Device</span>
                  <input
                    type="file"
                    multiple
                    accept="image/*"
                    onChange={handleFileUpload}
                    className="hidden"
                  />
                </label>
              </div>

              {/* Photos preview thumbnail strip */}
              {photos.length > 0 && (
                <div className="flex gap-2 overflow-x-auto py-1">
                  {photos.map((p, idx) => (
                    <div key={idx} className="relative w-16 h-16 rounded-xl overflow-hidden border border-[#CFDEEA] shrink-0">
                      <img src={p} alt={`Preview ${idx}`} className="w-full h-full object-cover" />
                      <button
                        type="button"
                        onClick={() => setPhotos(photos.filter((_, i) => i !== idx))}
                        className="absolute top-1 right-1 w-4 h-4 bg-red-600 text-white rounded-full flex items-center justify-center text-[10px]"
                      >
                        ×
                      </button>
                    </div>
                  ))}
                </div>
              )}
            </div>

            {/* Explanation Note */}
            <div>
              <label className="block text-[11px] font-bold text-[#1B365D] mb-1">
                Reason Valid ID is Not Available &amp; Notes
              </label>
              <textarea
                rows={2}
                value={notes}
                onChange={(e) => setNotes(e.target.value)}
                placeholder="e.g. My PhilID is still being delivered by PSA PhilSys; I have barangay clearance and utility bills on-site for physical inspection."
                className="w-full text-xs p-2 bg-[#F6F9FB] border border-[#CFDEEA] rounded-xl font-medium focus:outline-hidden"
              />
            </div>

            {/* Admin Contact Information */}
            <div className="p-2.5 bg-gray-50 rounded-xl border border-gray-200 text-[11px] text-[#4A6B82] flex items-center justify-between">
              <div>
                <span className="font-bold text-[#1B365D] block">Admin Contact Destination:</span>
                <span>{adminEmail} · Visayas Verification Desk</span>
              </div>
            </div>

            {/* Actions */}
            <div className="pt-2 flex flex-col sm:flex-row gap-2 border-t border-[#EAF2F8]">
              <button
                type="button"
                onClick={handleEmailDirectly}
                className="py-2.5 px-4 bg-purple-50 hover:bg-purple-100 text-purple-700 border border-purple-300 rounded-xl text-xs font-bold transition flex items-center justify-center gap-1.5 cursor-pointer"
              >
                <Mail className="w-3.5 h-3.5" />
                <span>Open in Email App</span>
              </button>

              <button
                type="submit"
                disabled={submitting}
                className="flex-1 py-2.5 px-4 bg-[#1B365D] hover:bg-[#132846] text-white rounded-xl text-xs font-bold shadow-md transition flex items-center justify-center gap-1.5 cursor-pointer disabled:opacity-75"
              >
                <Send className="w-3.5 h-3.5 text-sky-200" />
                <span>{submitting ? 'Submitting Request...' : 'Submit Request to Admin'}</span>
              </button>
            </div>
          </form>
        )}
      </div>
    </div>
  );
};
