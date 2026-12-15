import React, { useState } from 'react';
import {
  X,
  ShieldCheck,
  MapPin,
  Clock,
  Send,
  Store,
} from 'lucide-react';
import { Language, AdminSettings } from '../types';
import { walmartBrandLogo, walmartAboutHq, walmartVipRetail, walmartDeliveryFleet } from '../assets/images';

interface AboutModalProps {
  isOpen: boolean;
  onClose: () => void;
  adminSettings: AdminSettings;
  language: Language;
}

export const AboutModal: React.FC<AboutModalProps> = ({
  isOpen,
  onClose,
  adminSettings,
  language,
}) => {
  const isRw = language === 'rw';
  const [activeSection, setActiveSection] = useState<'company' | 'products' | 'license' | 'contact'>('company');

  if (!isOpen) return null;

  return (
    <div className="fixed inset-0 z-50 bg-slate-900/65 backdrop-blur-xs flex items-end sm:items-center justify-center p-0 sm:p-4 animate-in fade-in font-sans">
      <div className="w-full max-w-md bg-white border-2 border-[#16a34a] rounded-t-3xl sm:rounded-3xl max-h-[92vh] flex flex-col overflow-hidden shadow-2xl animate-in slide-in-from-bottom">
        {/* Header */}
        <div className="p-4 border-b border-[#d1e7d8] flex items-center justify-between bg-gradient-to-r from-[#16a34a] to-[#15803d] text-white">
          <div className="flex items-center gap-3">
            <img
              src={walmartBrandLogo}
              alt="Walmart Logo"
              referrerPolicy="no-referrer"
              className="w-11 h-11 rounded-full object-contain border border-white bg-white p-1"
            />
            <div>
              <div className="flex items-center gap-2">
                <h3 className="font-black text-[22px] text-white tracking-tight">
                  Walmart
                </h3>
                <span className="text-xs font-black text-[#16a34a] bg-white px-2.5 py-0.5 rounded-full">
                  Official
                </span>
              </div>
              <p className="text-xs font-bold text-[#dcfce7]">
                {isRw
                  ? 'Amaduka Manini ya Walmart & Gutwara Ibicuruzwa'
                  : 'Smart Supercenters, Retail & Fulfillment'}
              </p>
            </div>
          </div>
          <button
            type="button"
            onClick={onClose}
            aria-label="Close"
            className="min-h-[40px] min-w-[40px] flex items-center justify-center rounded-full text-white hover:bg-white/15 cursor-pointer"
          >
            <X className="w-5 h-5" />
          </button>
        </div>

        {/* Section Tabs */}
        <div className="grid grid-cols-4 p-1.5 bg-[#f4f9f5] border-b border-[#d1e7d8] text-xs font-black gap-1">
          {(
            [
              { key: 'company', label: isRw ? 'Sosiyete' : 'Overview' },
              { key: 'products', label: isRw ? 'Ibikorwa' : 'Fleet' },
              { key: 'license', label: isRw ? 'Ibyemezo' : 'License' },
              { key: 'contact', label: isRw ? 'Twandikire' : 'Contact' },
            ] as const
          ).map((tab) => (
            <button
              key={tab.key}
              type="button"
              onClick={() => setActiveSection(tab.key)}
              className={`py-2.5 px-1 rounded-xl text-center transition-all cursor-pointer ${
                activeSection === tab.key
                  ? 'bg-[#16a34a] text-white shadow-xs'
                  : 'text-[#475569] hover:bg-white hover:text-[#16a34a]'
              }`}
            >
              {tab.label}
            </button>
          ))}
        </div>

        {/* Content Body */}
        <div className="p-5 overflow-y-auto space-y-4 text-base text-[#334155] leading-relaxed flex-1">
          {activeSection === 'company' && (
            <div className="space-y-4">
              {/* Clean Unique Walmart HQ Photo */}
              <div className="rounded-2xl overflow-hidden border border-[#d1e7d8] bg-white shadow-xs">
                <div className="w-full aspect-[16/9] bg-[#f4f9f5] overflow-hidden">
                  <img
                    src={walmartAboutHq}
                    alt="Walmart Headquarters"
                    referrerPolicy="no-referrer"
                    loading="eager"
                    decoding="async"
                    className="w-full h-full object-cover object-center"
                  />
                </div>
                <div className="px-3.5 py-2.5 bg-[#f4f9f5] border-t border-[#d1e7d8] flex items-center justify-between gap-2">
                  <span className="text-xs font-black uppercase tracking-wider text-[#16a34a]">
                    WALMART HQ
                  </span>
                  <span className="text-xs font-extrabold text-[#475569] truncate">
                    Global Retail &amp; Fulfillment
                  </span>
                </div>
              </div>

              <div>
                <h4 className="font-black text-[20px] text-[#0f172a] mb-1.5">
                  {isRw ? 'Ibyerekeye Walmart' : 'About Walmart'}
                </h4>
                <p className="text-[15.5px] font-semibold text-[#334155] leading-relaxed">
                  {isRw
                    ? 'Walmart ikora ibijyanye n’amaduka manini agezweho, imashini zifasha abaguzi (self-checkout), n’imodoka zitwara ibicuruzwa guhera kuri VIP1 kugeza kuri VIP10. Buri munyamuryango abona inyungu buri masaha 24 kandi akabikuza kuri MTN MoMo na Airtel Money (guhera kuri RWF 1,000).'
                    : 'Walmart operates automated smart retail kiosks, neighborhood supercenters, cold-chain grocery fleets, and fulfillment hubs from VIP1 to VIP10. Earn automated 24-hour returns with instant MTN MoMo & Airtel Money withdrawals from RWF 1,000.'}
                </p>
              </div>

              <div className="grid grid-cols-2 gap-3 pt-1">
                <div className="p-3.5 rounded-2xl bg-[#f0fdf4] border-2 border-[#16a34a]">
                  <span className="text-xs uppercase font-black text-[#475569] block">
                    Welcome Bonus
                  </span>
                  <span className="font-black text-[17px] text-[#16a34a]">+1,750 RWF + 2 Spins</span>
                </div>
                <div className="p-3.5 rounded-2xl bg-white border-2 border-[#16a34a]">
                  <span className="text-xs uppercase font-black text-[#475569] block">
                    Min Withdraw
                  </span>
                  <span className="font-black text-[17px] text-[#15803d]">RWF 1,000 · 4% Fee</span>
                </div>
              </div>
            </div>
          )}

          {activeSection === 'products' && (
            <div className="space-y-3">
              <div className="grid grid-cols-2 gap-2.5">
                <div className="rounded-xl overflow-hidden border border-[#d1e7d8] bg-white">
                  <div className="aspect-[4/3] bg-[#f0fdf4] overflow-hidden">
                    <img
                      src={walmartVipRetail}
                      alt="Walmart Gourmet Burger & Food"
                      referrerPolicy="no-referrer"
                      className="w-full h-full object-cover object-center"
                    />
                  </div>
                </div>
                <div className="rounded-xl overflow-hidden border border-[#d1e7d8] bg-white">
                  <div className="aspect-[4/3] bg-[#f0fdf4] overflow-hidden">
                    <img
                      src={walmartDeliveryFleet}
                      alt="Walmart Chilled Drinks & Beverage"
                      referrerPolicy="no-referrer"
                      className="w-full h-full object-cover object-center"
                    />
                  </div>
                </div>
              </div>
              <h4 className="font-black text-[20px] text-[#0f172a]">
                {isRw ? 'Ibyiciro bya VIP1 – VIP10' : 'Walmart VIP1 – VIP10 Units'}
              </h4>
              <div className="space-y-2.5 text-[15px]">
                <div className="p-4 rounded-2xl border border-[#bbf7d0] bg-[#f0fdf4]">
                  <h5 className="font-black text-[#16a34a]">VIP1 – VIP4 Food, Drinks &amp; Fleet</h5>
                  <p className="text-[#334155] font-semibold mt-1">
                    {isRw
                      ? 'Walmart Gourmet Burger & Deli (RWF 3,500 -> +500/munsi · iminsi 365), Chilled Drinks & Juice Bar (RWF 6,000 -> +1,200/munsi · iminsi 365), Fresh Food & Bakery Market (RWF 12,500) & Cars & Electric Delivery Fleet (RWF 25,000).'
                      : 'Walmart Gourmet Burger & Deli (RWF 3,500 -> +500/day · 365 days), Chilled Drinks & Juice Bar (RWF 6,000 -> +1,200/day · 365 days), Fresh Food & Bakery Market (RWF 12,500) & Cars & Electric Delivery Fleet (RWF 25,000).'}
                  </p>
                </div>
                <div className="p-4 rounded-2xl border border-[#d1e7d8] bg-white">
                  <h5 className="font-black text-[#15803d]">VIP5 – VIP7 Supercenter &amp; Tech</h5>
                  <p className="text-[#334155] font-semibold mt-1">
                    {isRw
                      ? 'Supercenter Electronics & Home (RWF 45,000 -> +10,000/munsi), Smart Express Retail Store (RWF 95,000 -> +21,500/munsi) na TV, Tech & Home Appliances (RWF 600,000 -> +150,000/munsi) — byose mu minsi 365.'
                      : 'Supercenter electronics & appliances, smart express stores, and TV & tech showrooms generating RWF 10,000 to RWF 150,000 daily across 365-day cycles.'}
                  </p>
                </div>
                <div className="p-4 rounded-2xl border border-[#bbf7d0] bg-[#f0fdf4]">
                  <h5 className="font-black text-[#16a34a]">VIP8 – VIP10 Auto, Bakery &amp; Plaza</h5>
                  <p className="text-[#334155] font-semibold mt-1">
                    {isRw
                      ? 'Auto Showroom & SUV Center, Deli Bakery, Pizza & Cafe na Flagship Green Superstore Plaza bitanga kugera kuri RWF 2,600,000 ku munsi (iminsi 365).'
                      : 'Flagship Walmart Auto Showroom, Deli Bakery & Cafe, and Green Superstore Plaza returning up to RWF 2,600,000 every 24 hours for 365 days.'}
                  </p>
                </div>
              </div>
            </div>
          )}

          {activeSection === 'license' && (
            <div className="space-y-3 text-[15px]">
              <div className="p-4 rounded-2xl border-2 border-[#16a34a] bg-[#f0fdf4] text-[#0f172a] space-y-2">
                <div className="flex items-center gap-2">
                  <ShieldCheck className="w-5 h-5 text-[#16a34a] shrink-0" />
                  <span className="font-black text-[17px] text-[#16a34a]">Walmart Retail &amp; Fulfillment</span>
                </div>
                <p className="text-[#334155] font-semibold">
                  {isRw
                    ? 'Walmart ikora ubucuruzi bugezweho, gutwara ibicuruzwa no gufasha abanyamuryango kubona inyungu buri masaha 24 hamwe na serivisi zihuse za MTN MoMo na Airtel Money.'
                    : 'Operating smart retail supercenters, automated fulfillment hubs, and last-mile delivery fleets worldwide with fast MTN MoMo and Airtel Money payout settlement.'}
                </p>
              </div>
              <div className="p-4 rounded-2xl border border-[#d1e7d8] space-y-2.5 bg-white">
                <div className="flex justify-between">
                  <span className="text-[#475569] font-bold">{isRw ? 'Icyicaro:' : 'Headquarters:'}</span>
                  <span className="font-black text-[#0f172a]">Walmart Global Retail Hub</span>
                </div>
                <div className="flex justify-between">
                  <span className="text-[#475569] font-bold">Registry Code:</span>
                  <span className="font-mono font-black text-[#15803d]">US-WALMART-2026</span>
                </div>
                <div className="flex justify-between">
                  <span className="text-[#475569] font-bold">Referral Cashback:</span>
                  <span className="font-black text-[#16a34a]">29% L1 · 1% L2 · 1% L3</span>
                </div>
              </div>
            </div>
          )}

          {activeSection === 'contact' && (
            <div className="space-y-3 text-[15px]">
              <div className="p-4 rounded-2xl border border-[#d1e7d8] bg-[#f4f9f5] flex items-center gap-3">
                <MapPin className="w-5 h-5 text-[#16a34a] shrink-0" />
                <div>
                  <span className="font-black text-[#0f172a] block">Walmart Retail Headquarters</span>
                  <span className="text-[#475569] font-semibold">Smart Supercenters &amp; Fulfillment Network</span>
                </div>
              </div>

              <div className="p-4 rounded-2xl border border-[#d1e7d8] bg-white flex items-center gap-3">
                <Clock className="w-5 h-5 text-[#16a34a] shrink-0" />
                <div>
                  <span className="font-black text-[#0f172a] block">Service Hours</span>
                  <span className="text-[#475569] font-semibold">Customer Support 9:00 AM – 7:00 PM · Automated 24/7</span>
                </div>
              </div>

              <a
                href={adminSettings.telegramSupport || 'https://t.me/Walmart_support'}
                target="_blank"
                rel="noreferrer"
                className="p-4 rounded-full bg-[#16a34a] hover:bg-[#15803d] text-white flex items-center justify-between font-black"
              >
                <div className="flex items-center gap-2">
                  <Send className="w-4 h-4 text-white" />
                  <span>@Telegram Service</span>
                </div>
                <span className="text-white">Open</span>
              </a>

              <a
                href={adminSettings.telegramGroup || 'https://t.me/walmart_group_chat'}
                target="_blank"
                rel="noreferrer"
                className="p-4 rounded-full border-2 border-[#16a34a] bg-white flex items-center justify-between font-black text-[#16a34a]"
              >
                <div className="flex items-center gap-2">
                  <Store className="w-4 h-4 text-[#16a34a]" />
                  <span>Official Telegram Group</span>
                </div>
                <span className="text-[#16a34a]">Join</span>
              </a>

              <a
                href={adminSettings.telegramChannel || 'https://t.me/walmart_channel'}
                target="_blank"
                rel="noreferrer"
                className="p-4 rounded-full border border-[#bbf7d0] bg-[#f0fdf4] flex items-center justify-between font-black text-[#15803d]"
              >
                <div className="flex items-center gap-2">
                  <Send className="w-4 h-4 text-[#16a34a]" />
                  <span>@walmart_channel</span>
                </div>
                <span className="text-[#16a34a]">Join</span>
              </a>
            </div>
          )}
        </div>
      </div>
    </div>
  );
};
