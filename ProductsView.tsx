import React, { useState } from 'react';
import { ChevronRight, X, Zap } from 'lucide-react';
import { UserAccount, VIPProduct, InvestmentRecord, Language } from '../types';
import {
  walmartBrandLogo,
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
} from '../assets/images';
import { MemberTopBar } from './MemberTopBar';
import { TabType } from './Navigation';

interface ProductsViewProps {
  user: UserAccount;
  products: VIPProduct[];
  activeInvestments: InvestmentRecord[];
  onInvest: (product: VIPProduct) => void;
  onOpenDeposit: () => void;
  onOpenWithdraw?: () => void;
  onOpenAbout?: () => void;
  onOpenSupport?: () => void;
  onToggleLanguage?: () => void;
  onNavigate?: (tab: TabType) => void;
  onOpenAdmin?: () => void;
  onOpenDownloadApp?: () => void;
  onLogout?: () => void;
  language: Language;
}

export const ProductsView: React.FC<ProductsViewProps> = ({
  user,
  products,
  activeInvestments,
  onInvest,
  onOpenDeposit,
  onOpenWithdraw,
  onOpenAbout,
  onOpenSupport,
  onToggleLanguage,
  onNavigate,
  onOpenAdmin,
  onOpenDownloadApp,
  onLogout,
  language,
}) => {
  const isRw = language === 'rw';
  const [selectedProduct, setSelectedProduct] = useState<VIPProduct | null>(null);
  const [showMyProducts, setShowMyProducts] = useState<boolean>(false);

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

  const activeOnly = activeInvestments.filter((inv) => inv.status === 'active');
  const totalProductRevenue = activeInvestments.reduce(
    (sum, inv) => sum + (inv.totalIncomeEarned || 0),
    0
  );

  const countOwnedForProduct = (productId: string) =>
    activeInvestments.filter((inv) => inv.productId === productId).length;

  const sortedProducts = [...products].sort((a, b) => a.vipLevel - b.vipLevel);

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
        isAdmin={Boolean(user.isAdmin || user.phone === '0798751222')}
        onCardAction={onOpenDeposit}
        onNavigate={onNavigate}
        onOpenDeposit={onOpenDeposit}
        onOpenWithdraw={onOpenWithdraw}
        onOpenAbout={onOpenAbout}
        onOpenSupport={onOpenSupport}
        onToggleLanguage={onToggleLanguage}
        onOpenAdmin={onOpenAdmin}
        onOpenDownloadApp={onOpenDownloadApp}
        onLogout={onLogout}
      />

      {/* 1. Editorial Header Row */}
      <div className="px-5 pt-5 pb-4 flex items-center justify-between bg-white border-b border-[#d1e7d8]">
        <div>
          <span className="text-xs font-extrabold tracking-[0.18em] text-[#16a34a] uppercase block">
            WALMART RETAIL &amp; LOGISTICS
          </span>
          <h1 className="font-display text-[34px] font-black tracking-tight text-[#0f172a] leading-tight">
            {isRw ? 'Ibicuruzwa VIP' : 'Products'}
          </h1>
        </div>
        <div className="w-13 h-13 rounded-full bg-white border-2 border-[#16a34a] flex items-center justify-center p-1.5 shadow-2xs">
          <img
            src={walmartBrandLogo}
            alt="Walmart"
            className="w-full h-full object-contain"
          />
        </div>
      </div>

      {/* 2. Vibrant Bold Green & White Revenue Banner */}
      <div className="px-4 mt-4 mb-5">
        <div className="rounded-[24px] overflow-hidden min-h-[116px] shadow-md bg-gradient-to-r from-[#15803d] via-[#16a34a] to-[#22c55e] px-6 py-4 flex items-center justify-between text-white">
          <button
            type="button"
            onClick={() => setShowMyProducts((prev) => !prev)}
            className="text-left cursor-pointer group"
          >
            <span className="font-mono text-[30px] font-black block leading-none tabular-nums">
              {activeOnly.length}
            </span>
            <span className="text-[15.5px] font-extrabold text-white flex items-center gap-0.5 mt-2.5 group-hover:underline">
              <span>{isRw ? 'Ibyanjye' : 'My Product'}</span>
              <ChevronRight className="w-4 h-4" />
            </span>
          </button>

          <div className="text-right">
            <span className="font-mono text-[28px] font-black block leading-none tabular-nums">
              RWF {totalProductRevenue.toLocaleString()}
            </span>
            <span className="text-[15.5px] font-extrabold text-white flex items-center justify-end gap-0.5 mt-2.5">
              <span>{isRw ? 'Inyungu zose' : 'Total revenue'}</span>
              <ChevronRight className="w-4 h-4" />
            </span>
          </div>
        </div>

        {/* Expandable Active Units Panel */}
        {showMyProducts && (
          <div className="mt-3 bg-white rounded-2xl border-2 border-[#bbf7d0] p-4 shadow-xs space-y-2.5">
            <div className="flex items-center justify-between">
              <span className="text-base font-black uppercase tracking-wider text-[#16a34a]">
                {isRw ? 'Ibikoresho byawe bikora' : 'Active Walmart Units'} ({activeOnly.length})
              </span>
              <button
                type="button"
                onClick={() => setShowMyProducts(false)}
                className="text-base font-extrabold text-[#16a34a] hover:underline cursor-pointer"
              >
                {isRw ? 'Funga' : 'Close'}
              </button>
            </div>
            {activeOnly.length === 0 ? (
              <p className="text-[15.5px] font-semibold text-[#475569] py-2 leading-relaxed">
                {isRw
                  ? 'Nta gicuruzwa cya Walmart uragura. Gura VIP1 Walmart Gourmet Burger & Deli (RWF 3,500 -> +500 RWF/munsi mu minsi 365) utangire kwinjiza buri munsi!'
                  : 'No active Walmart units yet. Purchase VIP1 Walmart Gourmet Burger & Deli (RWF 3,500 -> +500 RWF/day · 365 days) below to earn daily.'}
              </p>
            ) : (
              <div className="space-y-2">
                {activeOnly.map((inv) => (
                  <div
                    key={inv.id}
                    className="flex items-center justify-between p-3.5 rounded-xl bg-[#f4f9f5] border border-[#bbf7d0]"
                  >
                    <div className="min-w-0">
                      <p className="text-[15.5px] font-extrabold text-[#0f172a] truncate">
                        VIP{inv.vipLevel} · {inv.productName}
                      </p>
                      <p className="text-[14px] text-[#15803d] font-mono font-bold">
                        +RWF {inv.dailyIncome.toLocaleString()}/day · {inv.daysRemaining}/{inv.cycleDays}d
                      </p>
                    </div>
                    <span className="px-3 py-1 rounded-full bg-[#16a34a] text-white text-xs font-black shrink-0">
                      ACTIVE
                    </span>
                  </div>
                ))}
              </div>
            )}
          </div>
        )}
      </div>

      {/* 3. Screenshot-2 VIP Product Cards (Full-width large typography on mobile, 2-col grid on md+) */}
      <div className="px-4 grid grid-cols-1 md:grid-cols-2 gap-4">
        {sortedProducts.map((product) => {
          const title = isRw ? product.nameRw : product.nameEn;
          const ownedQty = countOwnedForProduct(product.id);
          const imgSrc = getProductImage(product);

          return (
            <div
              key={product.id}
              onClick={() => setSelectedProduct(product)}
              className="bg-white rounded-[26px] border-2 border-[#d1e7d8] hover:border-[#16a34a] p-5 shadow-sm hover:shadow-md transition-all flex flex-col justify-between space-y-4 cursor-pointer active:scale-[0.99]"
            >
              <div className="space-y-4">
                {/* Centered Bold Large VIP Title */}
                <h2 className="font-display text-[20px] sm:text-[21px] font-black text-[#0f172a] text-center leading-snug">
                  VIP{product.vipLevel} {title}
                  {ownedQty > 0 ? ` (×${ownedQty})` : ''}
                </h2>

                {/* Clean Rounded Commercial Photo */}
                <div className="w-full aspect-[16/10] rounded-2xl bg-[#f0fdf4] overflow-hidden border border-[#e2e8f0]">
                  <img
                    src={imgSrc}
                    alt={title}
                    referrerPolicy="no-referrer"
                    loading={product.vipLevel <= 4 ? 'eager' : 'lazy'}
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
                    className="min-h-[48px] px-7 py-3 rounded-full bg-[#16a34a] hover:bg-[#15803d] text-white text-[15.5px] font-black tracking-wide uppercase shadow-sm whitespace-nowrap shrink-0 cursor-pointer transition-colors"
                  >
                    {isRw ? 'GURA UBU' : 'BUY NOW'}
                  </button>
                </div>
              </div>

              {/* Clean Hairline Divider + Spacious Term / Daily / Total Rows */}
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
              className="w-full h-[56px] rounded-full bg-[#16a34a] hover:bg-[#15803d] text-white font-black text-[18px] uppercase tracking-wider cursor-pointer transition-all active:scale-[0.99] shadow-md"
            >
              {user.balance < selectedProduct.price
                ? isRw
                  ? 'Banza Ubitse (Recharge)'
                  : 'Go to Recharge'
                : isRw
                  ? 'Emeza Kugura Ubu'
                  : 'Confirm Purchase'}
            </button>
          </div>
        </div>
      )}
    </div>
  );
};
