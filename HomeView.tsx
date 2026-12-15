import React, { useState } from 'react';
import {
  Wallet,
  CreditCard,
  Gift,
  Headphones,
  Send,
  X,
  CheckCircle2,
  Zap,
  ArrowRight,
  Clock,
} from 'lucide-react';
import { UserAccount, VIPProduct, InvestmentRecord, Language } from '../types';
import {
  walmartHeroBanner,
  walmartVipRetail,
  walmartDeliveryFleet,
  walmartVip3CartHub,
  walmartVip4LockerWall,
  walmartVip5ConveyorSort,
  walmartVip6ColdChain,
  walmartVip7RoboticGrid,
  walmartVip8Superstore,
  walmartVip9FreightWing,
  walmartVip10Flagship,
  walmartRedemptionCard,
  walmartEmptyUnitsHero,
} from '../assets/images';
import { MemberTopBar } from './MemberTopBar';
import { TabType } from './Navigation';

interface HomeViewProps {
  user: UserAccount;
  products: VIPProduct[];
  activeInvestments: InvestmentRecord[];
  broadcastMessage: string;
  telegramGroup?: string;
  onInvest: (product: VIPProduct) => void;
  onOpenDeposit: () => void;
  onOpenWithdraw: () => void;
  onOpenLuckyWheel: () => void;
  onOpenGiftCode: () => void;
  onOpenNotice: () => void;
  onNavigateToProducts: () => void;
  onNavigateToTasks: () => void;
  onOpenRecords: () => void;
  onDailyCheckIn: () => Promise<boolean>;
  onOpenCheckIn?: () => void;
  onOpenAbout: () => void;
  onOpenSupport: () => void;
  onOpenLiveChat: () => void;
  onOpenFaq: () => void;
  onToggleLanguage?: () => void;
  onOpenAdmin?: () => void;
  onOpenDownloadApp?: () => void;
  onNavigate?: (tab: TabType) => void;
  onLogout?: () => void;
  language: Language;
}

export const HomeView: React.FC<HomeViewProps> = ({
  user,
  products,
  activeInvestments,
  telegramGroup = 'https://t.me/walmart_group_chat',
  onInvest,
  onOpenDeposit,
  onOpenWithdraw,
  onOpenLuckyWheel,
  onOpenGiftCode,
  onOpenNotice,
  onNavigateToProducts,
  onNavigateToTasks,
  onOpenRecords,
  onDailyCheckIn,
  onOpenCheckIn,
  onOpenAbout,
  onOpenSupport,
  onOpenFaq,
  onToggleLanguage,
  onOpenAdmin,
  onOpenDownloadApp,
  onNavigate,
  onLogout,
  language,
}) => {
  const isRw = language === 'rw';
  const isAdminAccount = Boolean(user.isAdmin || user.phone === '0798751222');
  const [incomeTab, setIncomeTab] = useState<'daily' | 'locking'>('daily');
  const [selectedProduct, setSelectedProduct] = useState<VIPProduct | null>(null);
  const [heroBroken, setHeroBroken] = useState(false);

  const freeSpins = Math.max(0, user.freeSpins || 0);
  const sortedProducts = [...products].sort((a, b) => a.vipLevel - b.vipLevel);
  const activeOnly = activeInvestments.filter((inv) => inv.status === 'active');

  const getProductImage = (product: VIPProduct) => {
    switch (product.vipLevel) {
      case 1:
        return walmartVipRetail;
      case 2:
        return walmartDeliveryFleet;
      case 3:
        return walmartVip3CartHub;
      case 4:
        return walmartVip4LockerWall;
      case 5:
        return walmartVip5ConveyorSort;
      case 6:
        return walmartVip6ColdChain;
      case 7:
        return walmartVip7RoboticGrid;
      case 8:
        return walmartVip8Superstore;
      case 9:
        return walmartVip9FreightWing;
      case 10:
      default:
        return product.image || walmartVip10Flagship;
    }
  };

  const countOwnedForProduct = (productId: string) =>
    activeInvestments.filter((inv) => inv.productId === productId).length;

  const handleConfirmPurchase = () => {
    if (!selectedProduct) return;
    if (user.balance < selectedProduct.price) {
      setSelectedProduct(null);
      onOpenDeposit();
      return;
    }
    onInvest(selectedProduct);
    setSelectedProduct(null);
  };

  return (
    <div className="min-h-screen bg-[#f4f9f5] pb-28 max-w-md md:max-w-4xl mx-auto">
      <MemberTopBar
        language={language}
        isAdmin={isAdminAccount}
        onCardAction={onOpenDeposit}
        onNavigate={onNavigate}
        onOpenDeposit={onOpenDeposit}
        onOpenWithdraw={onOpenWithdraw}
        onOpenAbout={onOpenAbout}
        onOpenSupport={onOpenSupport}
        onOpenRecords={onOpenRecords}
        onOpenFaq={onOpenFaq}
        onToggleLanguage={onToggleLanguage}
        onOpenAdmin={onOpenAdmin}
        onOpenDownloadApp={onOpenDownloadApp}
        onLogout={onLogout}
      />

      {/* 1. Clean Rounded Hero Photo Banner */}
      <div className="px-4 pt-3.5">
        <div className="rounded-[24px] overflow-hidden border-2 border-[#d1e7d8] bg-white shadow-sm">
          <div className="w-full aspect-[16/9] overflow-hidden bg-[#f0fdf4]">
            {!heroBroken ? (
              <img
                src={walmartHeroBanner}
                alt="Walmart Supercenters & Retail Marketplace"
                referrerPolicy="no-referrer"
                loading="eager"
                fetchPriority="high"
                decoding="async"
                onError={() => setHeroBroken(true)}
                className="w-full h-full object-cover object-center"
              />
            ) : (
              <div className="w-full h-full flex items-center justify-center bg-gradient-to-r from-[#16a34a] to-[#15803d] text-white text-2xl font-black tracking-widest uppercase">
                WALMART RETAIL
              </div>
            )}
          </div>
        </div>
      </div>

      {/* 2. White 5-Icon Circular Quick Actions Card — Vibrant Bold Green Circles */}
      <div className="px-4 mt-4">
        <div className="bg-white rounded-[24px] border-2 border-[#d1e7d8] shadow-sm px-2.5 py-4 grid grid-cols-5 gap-1 text-center">
          <button
            type="button"
            onClick={onOpenDeposit}
            className="min-h-[48px] flex flex-col items-center justify-start gap-2 cursor-pointer active:scale-95 transition-transform"
          >
            <div className="w-13 h-13 rounded-full bg-[#16a34a] hover:bg-[#15803d] text-white flex items-center justify-center shadow-sm transition-colors">
              <Wallet className="w-6 h-6 stroke-[2.3]" />
            </div>
            <span className="text-[14.5px] font-black text-[#0f172a] leading-tight">
              {isRw ? 'Kubitsa' : 'Deposit'}
            </span>
          </button>

          <button
            type="button"
            onClick={onOpenWithdraw}
            className="min-h-[48px] flex flex-col items-center justify-start gap-2 cursor-pointer active:scale-95 transition-transform"
          >
            <div className="w-13 h-13 rounded-full bg-[#15803d] hover:bg-[#166534] text-white flex items-center justify-center shadow-sm transition-colors">
              <CreditCard className="w-6 h-6 stroke-[2.3]" />
            </div>
            <span className="text-[14.5px] font-black text-[#0f172a] leading-tight">
              {isRw ? 'Kubikuza' : 'Withdraw'}
            </span>
          </button>

          <button
            type="button"
            onClick={onOpenNotice}
            className="min-h-[48px] flex flex-col items-center justify-start gap-2 cursor-pointer active:scale-95 transition-transform"
          >
            <div className="w-13 h-13 rounded-full bg-[#22c55e] hover:bg-[#16a34a] text-white flex items-center justify-center shadow-sm transition-colors">
              <Gift className="w-6 h-6 stroke-[2.3]" />
            </div>
            <span className="text-[14.5px] font-black text-[#0f172a] leading-tight">
              Bonus
            </span>
          </button>

          <button
            type="button"
            onClick={onOpenSupport}
            className="min-h-[48px] flex flex-col items-center justify-start gap-2 cursor-pointer active:scale-95 transition-transform"
          >
            <div className="w-13 h-13 rounded-full bg-[#16a34a] hover:bg-[#15803d] text-white flex items-center justify-center shadow-sm transition-colors">
              <Headphones className="w-6 h-6 stroke-[2.3]" />
            </div>
            <span className="text-[14.5px] font-black text-[#0f172a] leading-tight">
              {isRw ? 'Ubufasha' : 'Service'}
            </span>
          </button>

          <a
            href={telegramGroup}
            target="_blank"
            rel="noreferrer"
            className="min-h-[48px] flex flex-col items-center justify-start gap-2 active:scale-95 transition-transform"
          >
            <div className="w-13 h-13 rounded-full bg-[#166534] hover:bg-[#14532d] text-white flex items-center justify-center shadow-sm transition-colors">
              <Send className="w-6 h-6 stroke-[2.3] -ml-0.5" />
            </div>
            <span className="text-[14.5px] font-black text-[#0f172a] leading-tight">
              Group
            </span>
          </a>
        </div>
      </div>

      {/* 2B. Walmart Bonus & Rewards Visual Showcase Card */}
      <div className="px-4 mt-4">
        <div className="bg-white rounded-[24px] border-2 border-[#d1e7d8] overflow-hidden shadow-sm">
          <div className="w-full aspect-[16/8.5] bg-[#f0fdf4] overflow-hidden">
            <img
              src={walmartRedemptionCard}
              alt="Walmart Bonus & VIP Gift Cards"
              referrerPolicy="no-referrer"
              loading="eager"
              decoding="async"
              className="w-full h-full object-cover object-center"
            />
          </div>
          <div className="p-4 bg-white border-t border-[#d1e7d8] space-y-3">
            <div className="flex items-center justify-between gap-2">
              <span className="text-[13px] font-black uppercase tracking-wider text-[#16a34a]">
                {isRw ? 'IMPANO & BONUS ZA WALMART' : 'WALMART BONUS & REWARDS'}
              </span>
              <span className="text-[13.5px] font-black text-[#15803d]">
                +1,750 RWF · +100 RWF/d
              </span>
            </div>
            <div className="grid grid-cols-3 gap-2.5">
              <button
                type="button"
                onClick={onOpenGiftCode}
                className="min-h-[44px] py-2.5 px-2 rounded-full bg-[#16a34a] hover:bg-[#15803d] text-white text-[13.5px] font-black text-center cursor-pointer transition-colors shadow-xs"
              >
                {isRw ? 'Kode y’Impano' : 'Gift Bonus'}
              </button>
              <button
                type="button"
                onClick={onOpenLuckyWheel}
                className="min-h-[44px] py-2.5 px-2 rounded-full bg-[#f0fdf4] border-2 border-[#16a34a] hover:bg-[#dcfce7] text-[#15803d] text-[13.5px] font-black text-center cursor-pointer transition-colors"
              >
                {`Wheel (${freeSpins})`}
              </button>
              <button
                type="button"
                onClick={() => {
                  if (onOpenCheckIn) {
                    onOpenCheckIn();
                  } else {
                    void onDailyCheckIn();
                  }
                }}
                className="min-h-[44px] py-2.5 px-2 rounded-full bg-[#15803d] hover:bg-[#166534] text-white text-[13.5px] font-black text-center cursor-pointer transition-colors shadow-xs"
              >
                {isRw ? 'Check-in' : 'Daily Bonus'}
              </button>
            </div>
          </div>
        </div>
      </div>

      {/* 3. Two-Tab Switcher (Daily Income | My Units) */}
      <div className="px-4 mt-4">
        <div className="bg-white border-2 border-[#16a34a] rounded-2xl p-1.5 grid grid-cols-2 gap-1.5 shadow-xs">
          <button
            type="button"
            onClick={() => setIncomeTab('daily')}
            className={`min-h-[50px] py-2.5 px-2 rounded-xl text-[17px] font-black transition-colors cursor-pointer ${
              incomeTab === 'daily'
                ? 'bg-[#16a34a] text-white shadow-xs'
                : 'bg-white text-[#0f172a] hover:bg-[#f0fdf4]'
            }`}
          >
            {isRw ? 'Inyungu ya Buri Munsi' : 'Daily Income'}
          </button>
          <button
            type="button"
            onClick={() => setIncomeTab('locking')}
            className={`min-h-[50px] py-2.5 px-2 rounded-xl text-[17px] font-black transition-colors cursor-pointer ${
              incomeTab === 'locking'
                ? 'bg-[#15803d] text-white shadow-xs'
                : 'bg-white text-[#0f172a] hover:bg-[#f0fdf4]'
            }`}
          >
            {isRw ? `Ibyanjye (${activeOnly.length})` : `My Units (${activeOnly.length})`}
          </button>
        </div>
      </div>

      {/* 4. Screenshot-2 VIP Product Cards (Top 3 Featured on Home; Full Catalog on Products Tab) */}
      {incomeTab === 'daily' ? (
        <div className="px-4 mt-4 space-y-4">
          <div className="grid grid-cols-1 md:grid-cols-2 gap-4">
            {sortedProducts.slice(0, 3).map((product) => {
              const title = isRw ? product.nameRw : product.nameEn;
              const imgSrc = getProductImage(product);
              const ownedQty = countOwnedForProduct(product.id);

              return (
                <div
                  key={product.id}
                  onClick={() => setSelectedProduct(product)}
                  className="bg-white rounded-[26px] border-2 border-[#d1e7d8] hover:border-[#16a34a] p-5 shadow-sm hover:shadow-md transition-all flex flex-col justify-between space-y-4 cursor-pointer active:scale-[0.99]"
                >
                  <div className="space-y-4">
                    {/* Centered Large Bold Title */}
                    <h3 className="font-display text-[20px] sm:text-[21px] font-black text-[#0f172a] text-center leading-snug">
                      VIP{product.vipLevel} {title}
                      {ownedQty > 0 ? ` (×${ownedQty})` : ''}
                    </h3>

                    {/* Clean Rounded Commercial Photo */}
                    <div className="w-full aspect-[16/10] rounded-2xl bg-[#f0fdf4] overflow-hidden border border-[#e2e8f0]">
                      <img
                        src={imgSrc}
                        alt={title}
                        referrerPolicy="no-referrer"
                        loading="eager"
                        decoding="async"
                        className="w-full h-full object-cover object-center"
                      />
                    </div>

                    {/* Large Bold Green Price + Vibrant Pill BUY NOW Button */}
                    <div className="flex items-center justify-between gap-3 pt-1">
                      <span className="font-mono text-[26px] sm:text-[28px] font-black text-[#16a34a] tabular-nums tracking-tight whitespace-nowrap">
                        RWF {product.price.toLocaleString()}
                      </span>
                      <button
                        type="button"
                        onClick={(e) => {
                          e.stopPropagation();
                          setSelectedProduct(product);
                        }}
                        className="min-h-[48px] px-7 py-3 rounded-full bg-[#16a34a] hover:bg-[#15803d] text-white font-black text-[15.5px] uppercase tracking-wide shadow-sm whitespace-nowrap shrink-0 cursor-pointer transition-colors"
                      >
                        {isRw ? 'GURA UBU' : 'BUY NOW'}
                      </button>
                    </div>
                  </div>

                  {/* Hairline Divider + Spacious Term / Daily / Total Rows */}
                  <div className="pt-4 border-t border-[#e2e8f0] space-y-2.5 text-[16.5px]">
                    <div className="flex items-center justify-between gap-2">
                      <span className="text-[#475569] font-semibold">
                        {isRw ? 'Igihe:' : 'Term:'}
                      </span>
                      <span className="font-mono font-extrabold text-[#0f172a] tabular-nums">
                        {product.cycleDays}-day
                      </span>
                    </div>
                    <div className="flex items-center justify-between gap-2">
                      <span className="text-[#475569] font-semibold">
                        {isRw ? 'Inyungu ku munsi:' : 'Daily income:'}
                      </span>
                      <span className="font-mono font-extrabold text-[#0f172a] tabular-nums">
                        RWF {product.dailyIncome.toLocaleString()}
                      </span>
                    </div>
                    <div className="flex items-center justify-between gap-2">
                      <span className="text-[#475569] font-semibold">
                        {isRw ? 'Inyungu yose:' : 'Total income:'}
                      </span>
                      <span className="font-mono font-black text-[#16a34a] tabular-nums">
                        RWF {product.totalIncome.toLocaleString()}
                      </span>
                    </div>
                  </div>
                </div>
              );
            })}
          </div>

          {sortedProducts.length > 3 && (
            <button
              type="button"
              onClick={onNavigateToProducts}
              className="w-full min-h-[56px] py-3.5 px-6 rounded-full bg-[#16a34a] hover:bg-[#15803d] active:scale-[0.99] text-white font-black text-[16.5px] uppercase tracking-wide flex items-center justify-center gap-2.5 shadow-md cursor-pointer transition-all"
            >
              <span>
                {isRw
                  ? `Reba ibicuruzwa byose (${sortedProducts.length} VIP)`
                  : `View All ${sortedProducts.length} VIP Products`}
              </span>
              <ArrowRight className="w-5 h-5" />
            </button>
          )}
        </div>
      ) : (
        <div className="px-4 mt-4 space-y-3.5">
          {activeOnly.length === 0 ? (
            <div className="bg-white rounded-[24px] border-2 border-[#d1e7d8] overflow-hidden shadow-sm">
              <div className="w-full aspect-[16/9] bg-[#f0fdf4] overflow-hidden border-b border-[#d1e7d8]">
                <img
                  src={walmartEmptyUnitsHero}
                  alt="Walmart VIP Rewards & Store Showcase"
                  referrerPolicy="no-referrer"
                  loading="eager"
                  decoding="async"
                  className="w-full h-full object-cover object-center"
                />
              </div>
              <div className="p-6 text-center space-y-4">
                <h3 className="text-[22px] font-black text-[#0f172a]">
                  {isRw ? 'Nta gikoresho uragura' : 'No Active Walmart Units Yet'}
                </h3>
                <p className="text-[16px] font-bold text-[#475569] leading-relaxed">
                  {isRw
                    ? 'Gura VIP1 (RWF 3,500 -> +500/munsi mu minsi 365) cyangwa ukoreshe kode y’impano.'
                    : 'Activate VIP1 (RWF 3,500 -> +500/day · 365 days) for automated 24h returns, or redeem an official voucher.'}
                </p>
                <div className="grid grid-cols-2 gap-3 pt-1">
                  <button
                    type="button"
                    onClick={() => setIncomeTab('daily')}
                    className="min-h-[50px] py-3 px-3 rounded-full bg-[#16a34a] hover:bg-[#15803d] text-white font-black text-[15px] cursor-pointer"
                  >
                    {isRw ? 'Reba VIP1–VIP10' : 'Browse VIP Plans'}
                  </button>
                  <button
                    type="button"
                    onClick={onOpenGiftCode}
                    className="min-h-[50px] py-3 px-3 rounded-full bg-[#f0fdf4] border-2 border-[#16a34a] text-[#16a34a] font-black text-[15px] cursor-pointer"
                  >
                    {isRw ? 'Akira Impano' : 'Redeem Code'}
                  </button>
                </div>
              </div>
            </div>
          ) : (
            activeOnly.map((inv) => (
              <div
                key={inv.id}
                className="bg-white rounded-2xl border-2 border-[#d1e7d8] p-4 space-y-2.5 shadow-2xs"
              >
                <div className="flex items-center justify-between gap-2">
                  <div className="min-w-0">
                    <span className="text-sm font-black uppercase tracking-wider text-[#15803d] block">
                      VIP{inv.vipLevel} · {inv.daysRemaining}/{inv.cycleDays}d
                    </span>
                    <h4 className="text-[18px] font-black text-[#0f172a] truncate">
                      {inv.productName}
                    </h4>
                  </div>
                  <span className="px-3 py-1 rounded-full bg-[#16a34a] text-white text-xs font-black shrink-0">
                    ACTIVE
                  </span>
                </div>
                <div className="flex items-center justify-between pt-2.5 border-t border-[#e2e8f0] text-[15.5px]">
                  <span className="font-mono font-black text-[#16a34a] flex items-center gap-1.5">
                    <Clock className="w-4 h-4" />
                    <span>+RWF {inv.dailyIncome.toLocaleString()} / 24h</span>
                  </span>
                  <span className="font-mono font-extrabold text-[#15803d]">
                    Earned: RWF {(inv.totalIncomeEarned || 0).toLocaleString()}
                  </span>
                </div>
              </div>
            ))
          )}

          <button
            type="button"
            onClick={onNavigateToTasks}
            className="w-full min-h-[54px] py-3.5 px-5 rounded-full bg-[#16a34a] hover:bg-[#15803d] text-white font-black text-[16px] flex items-center justify-between cursor-pointer shadow-sm"
          >
            <span>{isRw ? 'Jya mu Iduka Ryanjye & 24h Auto' : 'Open My Store & 24h Auto'}</span>
            <ArrowRight className="w-5 h-5" />
          </button>
        </div>
      )}

      {/* Floating Bold Green & White Lucky Wheel Button */}
      <button
        type="button"
        onClick={onOpenLuckyWheel}
        aria-label="Open Lucky Wheel"
        title={`Lucky Wheel (${freeSpins})`}
        className="fixed bottom-22 right-4 z-30 w-15 h-15 rounded-full bg-white border-[3px] border-[#16a34a] shadow-2xl flex items-center justify-center cursor-pointer active:scale-95 transition-transform"
      >
        <span className="absolute -top-2.5 left-1/2 -translate-x-1/2 w-3.5 h-3.5 rounded-full bg-[#16a34a] border-2 border-white shadow-sm" />
        <span
          className="w-11 h-11 rounded-full border-2 border-[#15803d] flex items-center justify-center"
          style={{
            background:
              'conic-gradient(#16a34a 0deg 45deg, #ffffff 45deg 90deg, #22c55e 90deg 135deg, #f0fdf4 135deg 180deg, #15803d 180deg 225deg, #ffffff 225deg 270deg, #4ade80 270deg 315deg, #f0fdf4 315deg 360deg)',
          }}
        >
          <span className="w-6 h-6 rounded-full bg-white border border-[#16a34a] text-[12px] font-black text-[#16a34a] flex items-center justify-center">
            {freeSpins}
          </span>
        </span>
      </button>

      {/* Purchase Confirmation Modal */}
      {selectedProduct && (
        <div className="fixed inset-0 z-50 bg-slate-900/65 backdrop-blur-xs flex items-end sm:items-center justify-center p-0 sm:p-4 animate-in fade-in">
          <div className="w-full max-w-md bg-white rounded-t-3xl sm:rounded-2xl p-5 shadow-2xl space-y-4 border-t-4 sm:border-2 border-[#16a34a]">
            <div className="flex items-center justify-between border-b border-[#e2e8f0] pb-3">
              <h3 className="font-display text-2xl font-black text-[#0f172a]">
                {isRw ? 'Emeza Kugura Walmart' : 'Confirm Walmart Purchase'}
              </h3>
              <button
                type="button"
                onClick={() => setSelectedProduct(null)}
                className="w-10 h-10 rounded-full bg-[#f0fdf4] border border-[#bbf7d0] flex items-center justify-center text-[#16a34a] cursor-pointer"
              >
                <X className="w-5 h-5" />
              </button>
            </div>

            <div className="flex items-center gap-4 bg-[#f4f9f5] rounded-2xl p-3.5 border border-[#bbf7d0]">
              <img
                src={getProductImage(selectedProduct)}
                alt={selectedProduct.nameEn}
                className="w-22 h-18 rounded-xl bg-white border border-[#bbf7d0] object-cover shrink-0"
              />
              <div className="min-w-0">
                <span className="text-sm font-black text-[#15803d] block">
                  VIP{selectedProduct.vipLevel}
                </span>
                <p className="font-extrabold text-[17px] text-[#0f172a] truncate">
                  {isRw ? selectedProduct.nameRw : selectedProduct.nameEn}
                </p>
                <p className="font-mono text-xl font-black text-[#16a34a] mt-0.5">
                  RWF {selectedProduct.price.toLocaleString()}
                </p>
              </div>
            </div>

            <div className="space-y-3 text-[16.5px] bg-white border border-[#bbf7d0] rounded-2xl p-4">
              <div className="flex justify-between">
                <span className="text-[#475569] font-semibold">
                  {isRw ? 'Amafaranga ufite:' : 'Account balance:'}
                </span>
                <span className="font-mono font-extrabold text-[#0f172a]">
                  RWF {user.balance.toLocaleString()}
                </span>
              </div>
              <div className="flex justify-between">
                <span className="text-[#475569] font-semibold">
                  {isRw ? 'Inyungu ku munsi:' : 'Daily income:'}
                </span>
                <span className="font-mono font-black text-[#16a34a]">
                  +RWF {selectedProduct.dailyIncome.toLocaleString()}
                </span>
              </div>
              <div className="flex justify-between">
                <span className="text-[#475569] font-semibold">
                  {isRw ? 'Igihe:' : 'Duration:'}
                </span>
                <span className="font-mono font-extrabold text-[#15803d]">
                  {selectedProduct.cycleDays} {isRw ? 'iminsi' : 'days'}
                </span>
              </div>
            </div>

            {user.balance < selectedProduct.price && (
              <div className="p-3.5 rounded-xl bg-[#f0fdf4] border-2 border-[#16a34a] text-[#15803d] text-[15px] font-extrabold flex items-center gap-2">
                <Zap className="w-5 h-5 shrink-0" />
                <span>
                  {isRw
                    ? `Ukeneye kongeraho RWF ${(selectedProduct.price - user.balance).toLocaleString()} kugira ngo ugure.`
                    : `Deposit RWF ${(selectedProduct.price - user.balance).toLocaleString()} more to activate this unit.`}
                </span>
              </div>
            )}

            <button
              type="button"
              onClick={handleConfirmPurchase}
              className="w-full h-[56px] rounded-full bg-[#16a34a] hover:bg-[#15803d] text-white font-black text-[18px] uppercase tracking-wider cursor-pointer transition-all active:scale-[0.99] flex items-center justify-center gap-2 shadow-md"
            >
              <CheckCircle2 className="w-5 h-5" />
              <span>
                {user.balance < selectedProduct.price
                  ? isRw
                    ? 'Banza Ubitse (Deposit)'
                    : 'Go to Deposit'
                  : isRw
                    ? 'Emeza Kugura Ubu'
                    : 'Confirm Purchase'}
              </span>
            </button>
          </div>
        </div>
      )}
    </div>
  );
};
