import React, { useState } from 'react';
import { X, CheckCircle, ShieldCheck } from 'lucide-react';
import { storageService } from '../services/storage';
import { UserProfile } from '../types';

interface Props {
  isOpen: boolean;
  onClose: () => void;
  onSuccess: (user: UserProfile) => void;
  actionContextText?: string;
}

export const AuthModal: React.FC<Props> = ({
  isOpen,
  onClose,
  onSuccess,
  actionContextText = 'Sign in to contact host and sync your saved listings',
}) => {
  const [name, setName] = useState('Maria Santos');
  const [email, setEmail] = useState('maria.santos@cebudemo.ph');
  const [phone, setPhone] = useState('+63 917 234 5678');
  const [isLoading, setIsLoading] = useState(false);

  if (!isOpen) return null;

  const handleQuickGoogleSignIn = () => {
    setIsLoading(true);
    setTimeout(() => {
      const user = storageService.signInAsRenter('Maria Santos', 'maria.santos@gmail.com', '+63 917 234 5678');
      setIsLoading(false);
      onSuccess(user);
      onClose();
    }, 400);
  };

  const handleCustomSubmit = (e: React.FormEvent) => {
    e.preventDefault();
    setIsLoading(true);
    setTimeout(() => {
      const user = storageService.signInAsRenter(name, email, phone);
      setIsLoading(false);
      onSuccess(user);
      onClose();
    }, 300);
  };

  const guestSavesCount = storageService.getGuestSavedIds().length;

  return (
    <div className="fixed inset-0 z-50 flex items-center justify-center p-4 bg-black/60 backdrop-blur-xs">
      <div className="bg-white rounded-3xl max-w-sm w-full p-6 shadow-2xl border border-[#D2E3D8] animate-in fade-in zoom-in-95 duration-200">
        <div className="flex items-center justify-between mb-4">
          <div className="flex items-center gap-2">
            <div className="w-9 h-9 rounded-2xl bg-[#E8F0EC] text-[#15803D] flex items-center justify-center font-bold">
              BH
            </div>
            <div>
              <h3 className="font-bold text-base text-[#143823]">Sign In to Continue</h3>
              <p className="text-[11px] text-[#4D6655]">Renter Account (No Gov ID required)</p>
            </div>
          </div>
          <button
            onClick={onClose}
            className="p-1.5 rounded-full hover:bg-[#F3F7F4] text-[#4D6655]"
          >
            <X className="w-5 h-5" />
          </button>
        </div>

        <p className="text-xs text-[#2A4736] mb-3 leading-relaxed">
          {actionContextText}
        </p>

        {guestSavesCount > 0 && (
          <div className="mb-4 p-2.5 bg-[#FAF9F5] rounded-2xl border border-[#D2E3D8] text-[11px] text-[#15803D] flex items-center gap-2">
            <CheckCircle className="w-4 h-4 shrink-0" />
            <span>We will automatically sync your <strong>{guestSavesCount} locally saved places</strong> to your account!</span>
          </div>
        )}

        {/* Quick Google Sign-In button */}
        <button
          onClick={handleQuickGoogleSignIn}
          disabled={isLoading}
          className="w-full mb-3 py-2.5 px-4 bg-white hover:bg-gray-50 text-[#143823] border border-[#CBD5E1] rounded-2xl font-semibold text-xs flex items-center justify-center gap-2 transition-colors shadow-xs"
        >
          <svg className="w-4 h-4" viewBox="0 0 24 24">
            <path
              fill="#4285F4"
              d="M23.745 12.27c0-.7-.06-1.4-.19-2.07H12v4.51h6.6c-.29 1.52-1.14 2.82-2.4 3.68v3.05h3.88c2.27-2.09 3.66-5.17 3.66-9.17z"
            />
            <path
              fill="#34A853"
              d="M12 24c3.24 0 5.95-1.08 7.93-2.91l-3.88-3.05c-1.08.72-2.45 1.16-4.05 1.16-3.12 0-5.77-2.1-6.72-4.93H1.25v3.15C3.26 21.36 7.36 24 12 24z"
            />
            <path
              fill="#FBBC05"
              d="M5.28 14.27c-.25-.72-.38-1.49-.38-2.27s.13-1.55.38-2.27V6.58H1.25C.45 8.16 0 9.97 0 12s.45 3.84 1.25 5.42l4.03-3.15z"
            />
            <path
              fill="#EA4335"
              d="M12 4.75c1.77 0 3.35.61 4.6 1.8l3.42-3.42C17.95 1.19 15.24 0 12 0 7.36 0 3.26 2.64 1.25 6.58l4.03 3.15c.95-2.83 3.6-4.98 6.72-4.98z"
            />
          </svg>
          Continue with Google
        </button>

        <div className="relative flex py-2 items-center">
          <div className="flex-grow border-t border-[#E8F0EC]"></div>
          <span className="flex-shrink mx-2 text-[10px] text-[#8C9E92] uppercase font-bold">
            Or enter details
          </span>
          <div className="flex-grow border-t border-[#E8F0EC]"></div>
        </div>

        <form onSubmit={handleCustomSubmit} className="space-y-2.5 mt-2">
          <div>
            <label className="block text-[11px] font-semibold text-[#143823] mb-1">Your Name</label>
            <input
              type="text"
              required
              value={name}
              onChange={(e) => setName(e.target.value)}
              className="w-full text-xs p-2 bg-[#FAF9F5] border border-[#D2E3D8] rounded-xl focus:outline-hidden focus:border-[#15803D]"
            />
          </div>
          <div>
            <label className="block text-[11px] font-semibold text-[#143823] mb-1">Email Address</label>
            <input
              type="email"
              required
              value={email}
              onChange={(e) => setEmail(e.target.value)}
              className="w-full text-xs p-2 bg-[#FAF9F5] border border-[#D2E3D8] rounded-xl focus:outline-hidden focus:border-[#15803D]"
            />
          </div>
          <div>
            <label className="block text-[11px] font-semibold text-[#143823] mb-1">Mobile Number</label>
            <input
              type="tel"
              value={phone}
              onChange={(e) => setPhone(e.target.value)}
              className="w-full text-xs p-2 bg-[#FAF9F5] border border-[#D2E3D8] rounded-xl focus:outline-hidden focus:border-[#15803D]"
            />
          </div>

          <button
            type="submit"
            disabled={isLoading}
            className="w-full mt-2 py-2.5 bg-[#143823] hover:bg-[#0D2417] text-white rounded-2xl font-semibold text-xs transition-colors"
          >
            {isLoading ? 'Signing in...' : 'Sign In as Renter'}
          </button>
        </form>

        <div className="mt-3 flex items-center justify-center gap-1.5 text-[10px] text-[#4D6655]">
          <ShieldCheck className="w-3.5 h-3.5 text-[#15803D]" />
          <span>PH Data Privacy Act (RA 10173) compliant</span>
        </div>
      </div>
    </div>
  );
};
