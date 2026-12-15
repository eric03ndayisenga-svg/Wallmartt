import React from 'react';
import { Headphones, Bell, Shield } from 'lucide-react';
import { UserAccount, Language } from '../types';
import { walmartBrandLogo } from '../assets/images';

interface HeaderProps {
  user: UserAccount;
  language: Language;
  onToggleLanguage: () => void;
  onOpenSupport: () => void;
  onOpenNoticeModal: () => void;
  onOpenAdmin: () => void;
  onOpenAbout: () => void;
  onLogout: () => void;
}

export const Header: React.FC<HeaderProps> = ({
  user,
  language,
  onOpenSupport,
  onOpenNoticeModal,
  onOpenAdmin,
  onOpenAbout,
}) => {
  const isRw = language === 'rw';
  const isAdminAccount = user.isAdmin || user.phone === '0798751222';

  return (
    <header className="sticky top-0 z-40 bg-white border-b border-[#d1e7d8] max-w-md md:max-w-4xl mx-auto w-full">
      <div className="px-4 py-2.5 flex items-center justify-between gap-2">
        <button
          type="button"
          onClick={onOpenAbout}
          className="flex items-center gap-2.5 text-left cursor-pointer group shrink-0"
          title="Walmart Info"
        >
          <img
            src={walmartBrandLogo}
            alt="Walmart"
            className="w-10 h-10 rounded-full object-contain border border-[#16a34a] bg-white p-0.5"
          />
          <div className="leading-none">
            <span className="font-display text-[19px] font-black tracking-[0.14em] text-[#16a34a] uppercase whitespace-nowrap block">
              WALMART
            </span>
            <span className="text-xs font-extrabold text-[#15803d] block mt-0.5">
              {isRw ? 'Smart Retail & Delivery' : 'Retail & Fulfillment'}
            </span>
          </div>
        </button>

        <div className="flex items-center gap-2 shrink-0">
          <button
            type="button"
            onClick={onOpenNoticeModal}
            aria-label="Announcements"
            className="w-10 h-10 rounded-full bg-[#f0fdf4] border border-[#bbf7d0] text-[#16a34a] flex items-center justify-center cursor-pointer hover:bg-[#dcfce7]"
          >
            <Bell className="w-4.5 h-4.5" />
          </button>

          <button
            type="button"
            onClick={onOpenSupport}
            aria-label="Customer Support"
            className="w-10 h-10 rounded-full bg-[#16a34a] hover:bg-[#15803d] text-white flex items-center justify-center cursor-pointer"
          >
            <Headphones className="w-4.5 h-4.5" />
          </button>

          {isAdminAccount && (
            <button
              type="button"
              onClick={onOpenAdmin}
              aria-label="Admin Console"
              className="min-h-[40px] px-3.5 py-1 rounded-full bg-[#15803d] hover:bg-[#166534] text-white text-sm font-black flex items-center gap-1 cursor-pointer"
            >
              <Shield className="w-4 h-4" />
              <span className="hidden sm:inline">Admin</span>
            </button>
          )}
        </div>
      </div>
    </header>
  );
};
