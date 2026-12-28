import React, { useState } from 'react';
import { Phone, ArrowRight, ShieldCheck, Loader2, CheckCircle2, AlertCircle, X } from 'lucide-react';
import { UserProfile } from '../types';
import { updateUserContactNumber } from '../services/userService';
import { storageService } from '../services/storage';

interface Props {
  isOpen: boolean;
  user: UserProfile | null;
  onComplete: (updatedUser: UserProfile) => void;
  onClose?: () => void;
}

export const ContactCompletionModal: React.FC<Props> = ({
  isOpen,
  user,
  onComplete,
  onClose,
}) => {
  const [contactNo, setContactNo] = useState('');
  const [isLoading, setIsLoading] = useState(false);
  const [errorMsg, setErrorMsg] = useState<string | null>(null);
  const [successMsg, setSuccessMsg] = useState<string | null>(null);

  if (!isOpen || !user) return null;

  const handleExit = () => {
    if (onClose) {
      onClose();
    } else {
      onComplete(user);
    }
  };

  const handleSubmit = async (e: React.FormEvent) => {
    e.preventDefault();
    if (!contactNo.trim() || contactNo.trim().length < 7) {
      setErrorMsg('Please enter a valid phone or mobile number (at least 7 digits).');
      return;
    }

    if (!user.email) {
      setErrorMsg('User email is missing.');
      return;
    }

    setIsLoading(true);
    setErrorMsg(null);
    setSuccessMsg(null);

    try {
      const res = await updateUserContactNumber(user.email, contactNo.trim());
      if (!res.success) {
        setIsLoading(false);
        setErrorMsg(res.error || 'Failed to update contact number. Please try again.');
        return;
      }

      const updated: UserProfile = {
        ...user,
        phone: contactNo.trim(),
        isPhoneVerified: false,
      };

      setSuccessMsg('Contact number saved successfully!');
      setIsLoading(false);

      storageService.setCurrentUser(updated);

      setTimeout(() => {
        onComplete(updated);
      }, 700);
    } catch (err: any) {
      setIsLoading(false);
      setErrorMsg('Error updating contact number. Please try again.');
    }
  };

  return (
    <div className="fixed inset-0 z-50 flex items-center justify-center p-4 bg-black/65 backdrop-blur-xs overflow-y-auto animate-in fade-in duration-200">
      <div className="bg-white rounded-3xl max-w-sm w-full max-h-[90dvh] overflow-y-auto p-5 sm:p-6 shadow-2xl border border-[#CFDEEA] animate-in zoom-in-95 duration-200 my-auto">
        
        {/* Header with Exit Button */}
        <div className="flex items-center justify-between mb-3">
          <div className="flex items-center gap-2.5">
            <div className="w-10 h-10 rounded-2xl bg-[#EAF2F8] text-[#4682B4] flex items-center justify-center shrink-0">
              <Phone className="w-5 h-5" />
            </div>
            <div>
              <h3 className="font-extrabold text-base text-[#1B365D]">Complete Your Profile</h3>
              <p className="text-[11px] text-[#4A6B82]">Step: Provide your contact number</p>
            </div>
          </div>
          <button
            type="button"
            onClick={handleExit}
            className="p-1.5 rounded-full hover:bg-[#F3F7F4] text-[#4A6B82] hover:text-[#1B365D] cursor-pointer transition-colors"
            aria-label="Exit profile completion"
            title="Exit and continue later"
          >
            <X className="w-4 h-4" />
          </button>
        </div>

        <p className="text-xs text-[#2A4736] mb-3.5 leading-relaxed bg-[#F6F9FB] p-3 rounded-2xl border border-[#CFDEEA]">
          Welcome, <strong>{user.name}</strong>! Please provide your mobile phone number so verified landlords and fellow boarders can coordinate viewing appointments directly.
        </p>

        {isLoading && (
          <div className="mb-3 p-2.5 bg-blue-50 border border-blue-200 rounded-xl text-xs text-blue-800 flex items-center gap-2">
            <Loader2 className="w-4 h-4 animate-spin text-blue-600 shrink-0" />
            <span className="font-semibold">Saving your contact number...</span>
          </div>
        )}

        {successMsg && (
          <div className="mb-3 p-2.5 bg-sky-50 border border-sky-200 rounded-xl text-xs text-[#1B365D] flex items-center gap-2">
            <CheckCircle2 className="w-4 h-4 text-[#4682B4] shrink-0" />
            <span className="font-bold">{successMsg}</span>
          </div>
        )}

        {errorMsg && (
          <div className="mb-3 p-2.5 bg-red-50 border border-red-200 rounded-xl text-xs text-red-700 flex items-start gap-2">
            <AlertCircle className="w-4 h-4 text-red-600 shrink-0 mt-0.5" />
            <span>{errorMsg}</span>
          </div>
        )}

        <form onSubmit={handleSubmit} className="space-y-3">
          <div>
            <label className="block text-[11px] font-bold text-[#1B365D] mb-1">
              Mobile Contact Number *
            </label>
            <div className="relative">
              <input
                type="tel"
                required
                placeholder="e.g. 0917 123 4567"
                value={contactNo}
                onChange={(e) => setContactNo(e.target.value)}
                className="w-full text-xs p-2.5 pl-8 bg-[#F6F9FB] border border-[#CFDEEA] rounded-xl focus:outline-hidden focus:border-[#4682B4] focus:bg-white"
              />
              <Phone className="w-3.5 h-3.5 text-gray-400 absolute left-2.5 top-3" />
            </div>
          </div>

          <div className="space-y-2 pt-1">
            <button
              type="submit"
              disabled={isLoading}
              className="w-full py-2.5 bg-[#1B365D] hover:bg-[#132846] text-white rounded-xl font-bold text-xs flex items-center justify-center gap-1.5 shadow-md transition-colors cursor-pointer"
            >
              <span>{isLoading ? 'Saving...' : 'Save Contact Number & Continue'}</span>
              <ArrowRight className="w-3.5 h-3.5 text-[#5B9BD5]" />
            </button>

            <button
              type="button"
              onClick={handleExit}
              disabled={isLoading}
              className="w-full py-2 bg-transparent hover:bg-slate-100 text-slate-500 hover:text-slate-800 rounded-xl font-semibold text-xs flex items-center justify-center gap-1.5 transition-colors cursor-pointer"
            >
              <span>Exit &amp; Continue Later</span>
            </button>
          </div>
        </form>

        <div className="mt-3 flex items-center justify-center gap-1.5 text-[10px] text-[#4A6B82]">
          <ShieldCheck className="w-3.5 h-3.5 text-[#4682B4]" />
          <span>Your contact information is protected and stored securely</span>
        </div>
      </div>
    </div>
  );
};
