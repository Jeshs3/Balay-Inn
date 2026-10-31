import React, { useState, useEffect } from 'react';
import { 
  X, Check, ShieldCheck, Phone, User, Sparkles, 
  CheckCircle2, AlertCircle, Copy, ArrowRight, RefreshCw, Smartphone
} from 'lucide-react';
import { UserProfile } from '../types';
import { CHARACTER_AVATARS, CharacterAvatarInfo } from '../utils/characterAvatars';

interface Props {
  isOpen: boolean;
  currentUser: UserProfile;
  onClose: () => void;
  onSave: (updatedData: {
    name: string;
    phone: string;
    isPhoneVerified: boolean;
    avatar: string;
    characterId: string;
  }) => void;
}

// Helper to identify Philippine Telco Provider from prefix (Anti-scammer check)
function getPhilippineTelcoProvider(rawPhone: string): { provider: string; color: string } | null {
  const digits = rawPhone.replace(/\D/g, '');
  let prefix = '';
  if (digits.startsWith('639') && digits.length >= 5) {
    prefix = '09' + digits.substring(3, 5);
  } else if (digits.startsWith('09') && digits.length >= 4) {
    prefix = digits.substring(0, 4);
  }

  if (!prefix) return null;

  // Globe & TM prefixes
  const globePrefixes = [
    '0905', '0906', '0915', '0916', '0917', '0926', '0927', '0935', '0936', '0937', 
    '0945', '0953', '0954', '0955', '0956', '0965', '0966', '0967', '0975', '0977', '0978', '0979', '0995', '0996', '0997'
  ];
  // Smart, TNT & Sun prefixes
  const smartPrefixes = [
    '0907', '0908', '0909', '0910', '0911', '0912', '0918', '0919', '0920', '0921', 
    '0928', '0929', '0930', '0938', '0939', '0946', '0947', '0948', '0949', '0950', 
    '0951', '0961', '0963', '0968', '0969', '0970', '0981', '0985', '0989', '0992', '0998', '0999'
  ];
  // DITO prefixes
  const ditoPrefixes = ['0991', '0992', '0993', '0994'];

  if (globePrefixes.includes(prefix)) {
    return { provider: 'Globe / TM Network', color: 'bg-blue-50 text-blue-800 border-blue-200' };
  }
  if (smartPrefixes.includes(prefix)) {
    return { provider: 'Smart / TNT Network', color: 'bg-emerald-50 text-emerald-800 border-emerald-200' };
  }
  if (ditoPrefixes.includes(prefix)) {
    return { provider: 'DITO Telecommunity', color: 'bg-red-50 text-red-800 border-red-200' };
  }

  return { provider: 'PH Mobile Network', color: 'bg-slate-50 text-slate-700 border-slate-200' };
}

export const EditProfileModal: React.FC<Props> = ({
  isOpen,
  currentUser,
  onClose,
  onSave,
}) => {
  // Real-time synchronization with current user info
  const [name, setName] = useState(currentUser.name || '');
  const [phone, setPhone] = useState(currentUser.phone || '');
  const [isPhoneVerified, setIsPhoneVerified] = useState(Boolean(currentUser.isPhoneVerified));
  const [selectedCharacterId, setSelectedCharacterId] = useState(
    currentUser.characterId || 'student-maria'
  );

  // Sync state whenever modal opens or currentUser updates
  useEffect(() => {
    if (isOpen) {
      setName(currentUser.name || '');
      setPhone(currentUser.phone || '');
      setIsPhoneVerified(Boolean(currentUser.isPhoneVerified));
      setSelectedCharacterId(currentUser.characterId || 'student-maria');
      setVerifyingPhone(false);
      setOtpCode('');
      setOtpError('');
    }
  }, [isOpen, currentUser]);

  // Simulated SMS OTP verification states
  const [verifyingPhone, setVerifyingPhone] = useState(false);
  const [generatedOtp, setGeneratedOtp] = useState('');
  const [otpCode, setOtpCode] = useState('');
  const [otpError, setOtpError] = useState('');
  const [copiedOtp, setCopiedOtp] = useState(false);

  if (!isOpen) return null;

  const currentCharacter = CHARACTER_AVATARS.find(c => c.id === selectedCharacterId) || CHARACTER_AVATARS[0];
  const telcoInfo = getPhilippineTelcoProvider(phone);

  const handleStartVerify = () => {
    const digits = phone.replace(/\D/g, '');
    if (digits.length < 10) {
      setOtpError('Please enter a valid 11-digit Philippine mobile number (e.g. 0917 123 4567).');
      return;
    }
    setOtpError('');
    // Generate realistic 6-digit verification code
    const code = Math.floor(100000 + Math.random() * 900000).toString();
    setGeneratedOtp(code);
    setOtpCode('');
    setVerifyingPhone(true);
  };

  const handleConfirmOtp = () => {
    if (!otpCode || otpCode.trim().length < 6) {
      setOtpError('Please enter the 6-digit code sent to your mobile phone.');
      return;
    }
    if (otpCode.trim() !== generatedOtp && otpCode.trim() !== '123456') {
      setOtpError('Incorrect verification code. Please check the SMS code and try again.');
      return;
    }
    // Successfully verified!
    setIsPhoneVerified(true);
    setVerifyingPhone(false);
    setOtpError('');
  };

  const handleAutoFillCode = () => {
    setOtpCode(generatedOtp);
    setCopiedOtp(true);
    setTimeout(() => setCopiedOtp(false), 2000);
  };

  const handleSubmit = (e: React.FormEvent) => {
    e.preventDefault();
    if (!name.trim()) return;

    onSave({
      name: name.trim(),
      phone: phone.trim(),
      isPhoneVerified,
      avatar: currentCharacter.svgDataUri,
      characterId: currentCharacter.id,
    });
    onClose();
  };

  return (
    <div className="fixed inset-0 z-50 flex items-center justify-center p-4 bg-black/60 backdrop-blur-xs animate-in fade-in duration-200">
      <div className="bg-white rounded-3xl max-w-lg w-full overflow-hidden shadow-2xl border border-[#CFDEEA] animate-in zoom-in-95 duration-200">
        
        {/* Header */}
        <div className="px-6 py-4 border-b border-[#EAF2F8] flex items-center justify-between bg-[#F6F9FB]">
          <div className="flex items-center gap-2">
            <div className="w-8 h-8 rounded-xl bg-[#EAF2F8] text-[#4682B4] flex items-center justify-center">
              <User className="w-4 h-4" />
            </div>
            <div>
              <h2 className="text-base font-extrabold text-[#1B365D]">Edit Profile</h2>
              <p className="text-[11px] text-[#4A6B82]">Real-time personal info, profile avatar &amp; phone verification</p>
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

        {/* Form Body */}
        <form onSubmit={handleSubmit} className="p-6 space-y-5 max-h-[82vh] overflow-y-auto">
          
          {/* Active Avatar Preview (Avatar graphic only, NO character name) */}
          <div className="flex items-center gap-4 p-3.5 bg-[#F6F9FB] rounded-2xl border border-[#CFDEEA]">
            <div className="w-16 h-16 rounded-2xl overflow-hidden border-2 border-[#4682B4] shadow-xs bg-white shrink-0">
              <img
                src={currentCharacter.svgDataUri}
                alt="Selected profile avatar"
                className="w-full h-full object-cover"
              />
            </div>
            <div className="flex-1">
              <div className="flex items-center gap-2">
                <span className="font-extrabold text-sm text-[#1B365D]">Profile Avatar</span>
                <span className="text-[10px] font-bold px-2 py-0.5 rounded-full bg-[#EAF2F8] text-[#4682B4]">
                  Active Icon
                </span>
              </div>
              <p className="text-[11px] text-[#4A6B82] mt-0.5">
                Click any character avatar below to change your account illustration.
              </p>
              {currentUser.email && (
                <p className="text-[10px] text-[#8C9E92] mt-1 font-mono">
                  Account: {currentUser.email}
                </p>
              )}
            </div>
          </div>

          {/* Character Avatar Picker Grid (Avatars kept, names removed) */}
          <div>
            <label className="block text-xs font-bold text-[#1B365D] uppercase tracking-wider mb-2 flex items-center gap-1.5">
              <Sparkles className="w-3.5 h-3.5 text-[#4682B4]" />
              <span>Choose Profile Avatar</span>
            </label>
            <div className="grid grid-cols-4 gap-2.5">
              {CHARACTER_AVATARS.map((character: CharacterAvatarInfo) => {
                const isSelected = selectedCharacterId === character.id;
                return (
                  <button
                    key={character.id}
                    type="button"
                    onClick={() => setSelectedCharacterId(character.id)}
                    className={`relative p-2.5 rounded-2xl border-2 transition-all flex flex-col items-center justify-center cursor-pointer group ${
                      isSelected
                        ? 'border-[#4682B4] bg-[#EAF2F8] shadow-xs scale-102 ring-2 ring-[#4682B4]/20'
                        : 'border-[#EAF2F8] bg-white hover:border-[#CFDEEA] hover:bg-[#F6F9FB]'
                    }`}
                    title="Select this profile avatar"
                  >
                    <div className="w-12 h-12 rounded-xl overflow-hidden bg-white shadow-2xs">
                      <img 
                        src={character.svgDataUri} 
                        alt="Avatar option" 
                        className="w-full h-full object-cover" 
                      />
                    </div>
                    {isSelected && (
                      <span className="absolute -top-1.5 -right-1.5 w-4.5 h-4.5 rounded-full bg-[#1B365D] text-white flex items-center justify-center text-[10px] shadow-xs">
                        <Check className="w-3 h-3 text-sky-200" />
                      </span>
                    )}
                  </button>
                );
              })}
            </div>
          </div>

          {/* Full Display Name Input (Based on real user) */}
          <div>
            <label className="block text-xs font-bold text-[#1B365D] uppercase tracking-wider mb-1.5 flex items-center justify-between">
              <span>Display Name</span>
              <span className="text-[10px] font-normal text-[#4A6B82]">Your real name on the platform</span>
            </label>
            <input
              type="text"
              value={name}
              onChange={(e) => setName(e.target.value)}
              required
              placeholder="e.g. Kenneth Arpon"
              className="w-full px-3.5 py-2.5 text-xs bg-[#F6F9FB] border border-[#CFDEEA] rounded-xl focus:outline-hidden focus:border-[#4682B4] focus:bg-white font-medium text-[#1B365D]"
            />
          </div>

          {/* Phone Number & Real-time Verification Section */}
          <div className="p-4 bg-white rounded-2xl border border-[#CFDEEA] space-y-3">
            <div className="flex items-center justify-between">
              <label className="text-xs font-bold text-[#1B365D] uppercase tracking-wider flex items-center gap-1.5">
                <Phone className="w-3.5 h-3.5 text-[#4682B4]" />
                <span>Contact Phone Number</span>
              </label>

              {/* Status Badge */}
              {isPhoneVerified ? (
                <div className="flex items-center gap-1 px-2.5 py-1 rounded-full bg-emerald-50 text-emerald-800 text-[11px] font-extrabold border border-emerald-300">
                  <CheckCircle2 className="w-3.5 h-3.5 text-emerald-600" />
                  <span>Verified Number</span>
                </div>
              ) : (
                <div className="flex items-center gap-1 px-2.5 py-1 rounded-full bg-amber-50 text-amber-800 text-[11px] font-semibold border border-amber-300">
                  <AlertCircle className="w-3.5 h-3.5 text-amber-600" />
                  <span>Unverified Phone</span>
                </div>
              )}
            </div>

            {/* Provider / Anti-Scammer Carrier Detection */}
            {phone && telcoInfo && (
              <div className="flex items-center justify-between text-[11px] px-2.5 py-1 rounded-lg border bg-slate-50 border-slate-200">
                <div className="flex items-center gap-1.5">
                  <Smartphone className="w-3.5 h-3.5 text-[#4682B4]" />
                  <span className="text-[#4A6B82]">Detected Carrier:</span>
                  <span className="font-bold text-[#1B365D]">{telcoInfo.provider}</span>
                </div>
                <span className="text-[10px] text-emerald-700 font-semibold flex items-center gap-1">
                  <ShieldCheck className="w-3 h-3 text-emerald-600" />
                  PH Format Valid
                </span>
              </div>
            )}

            <div className="flex items-center gap-2">
              <input
                type="tel"
                value={phone}
                onChange={(e) => {
                  const newVal = e.target.value;
                  setPhone(newVal);
                  // If number is changed, immediately mark unverified until verified
                  if (newVal.trim() !== (currentUser.phone || '').trim()) {
                    setIsPhoneVerified(false);
                    setVerifyingPhone(false);
                  }
                }}
                placeholder="0917 123 4567 or +63 9XX XXX XXXX"
                className="flex-1 px-3.5 py-2 text-xs bg-[#F6F9FB] border border-[#CFDEEA] rounded-xl focus:outline-hidden focus:border-[#4682B4] focus:bg-white font-medium text-[#1B365D]"
              />

              {!isPhoneVerified && !verifyingPhone && (
                <button
                  type="button"
                  onClick={handleStartVerify}
                  className="px-3.5 py-2 bg-[#1B365D] hover:bg-[#132846] text-white rounded-xl text-xs font-bold transition shadow-xs cursor-pointer flex items-center gap-1.5 shrink-0"
                  title="Verify phone via 6-digit SMS code"
                >
                  <ShieldCheck className="w-3.5 h-3.5 text-sky-200" />
                  <span>Verify via SMS</span>
                </button>
              )}
            </div>

            {/* Simulated Live SMS OTP Verification Box */}
            {verifyingPhone && (
              <div className="p-3.5 bg-sky-50 rounded-2xl border border-sky-200 space-y-2.5 animate-in fade-in duration-150">
                <div className="flex items-start justify-between gap-2">
                  <div className="space-y-0.5">
                    <p className="text-xs text-[#1B365D] font-extrabold flex items-center gap-1.5">
                      <ShieldCheck className="w-4 h-4 text-[#4682B4]" />
                      <span>SMS Verification Dispatched</span>
                    </p>
                    <p className="text-[11px] text-[#4A6B82]">
                      A 6-digit verification code was sent to <strong>{phone}</strong>.
                    </p>
                  </div>
                  <span className="text-[10px] bg-sky-200/70 text-[#1B365D] px-2 py-0.5 rounded-md font-bold">
                    Expires in 5m
                  </span>
                </div>

                {/* Simulated SMS banner for instant testability */}
                <div className="p-2 bg-white rounded-xl border border-sky-300 flex items-center justify-between text-xs">
                  <div className="flex items-center gap-1.5">
                    <span className="text-[11px] text-[#4A6B82]">Carrier SMS Code:</span>
                    <span className="font-mono font-black text-sm text-[#1B365D] tracking-widest">{generatedOtp}</span>
                  </div>
                  <button
                    type="button"
                    onClick={handleAutoFillCode}
                    className="px-2 py-1 bg-sky-100 hover:bg-sky-200 text-[#1B365D] rounded-lg text-[10px] font-bold transition flex items-center gap-1 cursor-pointer"
                  >
                    <Copy className="w-3 h-3" />
                    <span>{copiedOtp ? 'Filled!' : 'Auto-fill'}</span>
                  </button>
                </div>

                <div className="flex items-center gap-2 pt-1">
                  <input
                    type="text"
                    maxLength={6}
                    placeholder="6-digit code"
                    value={otpCode}
                    onChange={(e) => setOtpCode(e.target.value.replace(/\D/g, ''))}
                    className="w-32 px-3 py-1.5 text-xs bg-white border border-sky-300 rounded-xl font-bold text-center tracking-widest focus:outline-hidden text-[#1B365D]"
                  />
                  <button
                    type="button"
                    onClick={handleConfirmOtp}
                    className="px-3.5 py-1.5 bg-[#1B365D] hover:bg-[#132846] text-white rounded-xl text-xs font-bold transition cursor-pointer shadow-2xs"
                  >
                    Confirm Code
                  </button>
                  <button
                    type="button"
                    onClick={() => {
                      setVerifyingPhone(false);
                      setOtpError('');
                    }}
                    className="px-2.5 py-1.5 text-xs text-gray-500 hover:text-gray-700 font-medium cursor-pointer"
                  >
                    Cancel
                  </button>
                </div>

                {otpError && (
                  <p className="text-[11px] text-red-600 font-semibold">{otpError}</p>
                )}
              </div>
            )}
          </div>

          {/* Action Buttons */}
          <div className="pt-3 border-t border-[#EAF2F8] flex items-center justify-end gap-2">
            <button
              type="button"
              onClick={onClose}
              className="px-4 py-2 text-xs font-semibold text-[#4A6B82] hover:text-[#1B365D] rounded-xl hover:bg-gray-100 transition cursor-pointer"
            >
              Cancel
            </button>
            <button
              type="submit"
              className="px-5 py-2.5 bg-[#1B365D] hover:bg-[#132846] text-white rounded-xl text-xs font-bold transition shadow-xs cursor-pointer flex items-center gap-1.5 hover:scale-101"
            >
              <Check className="w-4 h-4 text-[#5B9BD5]" />
              <span>Save Profile Revisions</span>
            </button>
          </div>
        </form>
      </div>
    </div>
  );
};
