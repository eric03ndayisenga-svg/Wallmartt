import React, { useState, useEffect } from 'react';
import {
  ArrowLeft,
  CheckCircle2,
  Clock,
  Lock,
  ArrowRight,
  Zap,
  Users,
} from 'lucide-react';
import { UserAccount, InvestmentRecord, TeamMemberSummary, Language } from '../types';
import {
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
  walmartTasksHub,
  walmartTeamFleet,
} from '../assets/images';
import { MemberTopBar } from './MemberTopBar';
import { TabType } from './Navigation';

const DAY_MS = 24 * 60 * 60 * 1000;

interface TasksViewProps {
  user: UserAccount;
  activeInvestments: InvestmentRecord[];
  teamMembers?: TeamMemberSummary[];
  onClaimInviteMilestone?: (target: number, reward: number) => Promise<boolean>;
  onNavigateToProducts: () => void;
  onBack?: () => void;
  onOpenDeposit?: () => void;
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

export const TasksView: React.FC<TasksViewProps> = ({
  user,
  activeInvestments,
  teamMembers = [],
  onNavigateToProducts,
  onBack,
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
  const [subTab, setSubTab] = useState<'daily' | 'invite'>('daily');
  const [now, setNow] = useState<number>(() => Date.now());

  useEffect(() => {
    const timer = setInterval(() => setNow(Date.now()), 1000);
    return () => clearInterval(timer);
  }, []);

  const getCycleAnchorMs = (inv: InvestmentRecord) => {
    if (inv.lastClaimAt && inv.lastClaimAt > 0) return inv.lastClaimAt;
    if (inv.purchasedAt && inv.purchasedAt > 0) return inv.purchasedAt;
    const match = /^inv-(\d{10,15})/.exec(inv.id || '');
    if (match) {
      const ts = Number(match[1]);
      if (Number.isFinite(ts) && ts > 0) return ts;
    }
    return now;
  };

  const getRemainingCooldownMs = (inv: InvestmentRecord) => {
    const anchor = getCycleAnchorMs(inv);
    const elapsed = now - anchor;
    return Math.max(0, DAY_MS - elapsed);
  };

  const formatDuration = (ms: number) => {
    const totalSec = Math.ceil(ms / 1000);
    const hrs = Math.floor(totalSec / 3600);
    const mins = Math.floor((totalSec % 3600) / 60);
    const secs = totalSec % 60;
    return `${String(hrs).padStart(2, '0')}:${String(mins).padStart(2, '0')}:${String(secs).padStart(2, '0')}`;
  };

  const activeOnly = activeInvestments.filter((inv) => inv.status === 'active');
  const completedOnly = activeInvestments.filter((inv) => inv.status === 'completed');

  const directMembersCount = teamMembers.filter((m) => m.level === 1).length;
  const activeReferralCount = teamMembers.filter(
    (m) => m.level === 1 && (m.hasDeposited || m.totalInvested > 0)
  ).length;
  const l1Rewards = user.teamCommissionLevel1 ?? 0;
  const l2Rewards = user.teamCommissionLevel2 ?? 0;
  const l3Rewards = user.teamCommissionLevel3 ?? 0;
  const levelSum = l1Rewards + l2Rewards + l3Rewards;
  const earnedTeamCommission = levelSum > 0 ? levelSum : (user.teamCommission || 0);

  const getVipImage = (vipLevel: number) => {
    switch (vipLevel) {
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
        return walmartVip10Flagship;
    }
  };

  return (
    <div className="min-h-screen bg-[#f4f9f5] pb-28 max-w-md md:max-w-4xl mx-auto animate-in fade-in duration-150">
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

      {/* Editorial Header Row */}
      <div className="px-5 pt-5 pb-4 bg-white border-b border-[#d1e7d8]">
        <div className="flex items-center gap-3.5">
          {onBack && (
            <button
              type="button"
              onClick={onBack}
              aria-label="Back"
              className="w-11 h-11 rounded-full border-2 border-[#16a34a] bg-white hover:bg-[#16a34a] hover:text-white flex items-center justify-center text-[#16a34a] transition-colors cursor-pointer shrink-0"
            >
              <ArrowLeft className="w-5 h-5 stroke-[2.5]" />
            </button>
          )}
          <span className="text-[14px] font-black tracking-[0.2em] text-[#16a34a] uppercase">
            MY STORE · PORTFOLIO
          </span>
        </div>
        <h1 className="font-display text-[32px] md:text-[36px] font-black tracking-tight text-[#0f172a] mt-3 leading-tight">
          {isRw ? 'Iduka Ryanjye & Imirimo' : 'My Store'}
        </h1>
      </div>

      {/* Clean Unique Walmart Tasks Showcase Photo */}
      <div className="px-4 pt-4">
        <div className="rounded-3xl overflow-hidden border border-[#d1e7d8] bg-white shadow-sm">
          <div className="w-full aspect-[16/10] bg-[#f0fdf4] overflow-hidden">
            <img
              src={walmartTasksHub}
              alt="Walmart Automated Fulfillment Operations"
              referrerPolicy="no-referrer"
              loading="eager"
              decoding="async"
              className="w-full h-full object-cover object-center"
            />
          </div>
          <div className="px-4 py-3 bg-white border-t border-[#d1e7d8] flex items-center justify-between gap-2">
            <span className="text-[14px] font-black uppercase tracking-wider text-[#16a34a]">
              WALMART STORE HUB
            </span>
            <span className="text-[14px] font-extrabold text-[#15803d] truncate">
              {isRw ? 'Inyungu ya 24h & Komisiyo' : '24h Yields & Referral Rates'}
            </span>
          </div>
        </div>
      </div>

      {/* Sub-Tab Switcher */}
      <div className="px-4 pt-4">
        <div className="bg-white border-2 border-[#d1e7d8] rounded-full p-1.5 grid grid-cols-2 gap-1.5 shadow-xs">
          <button
            type="button"
            onClick={() => setSubTab('daily')}
            className={`min-h-[48px] py-2 px-3 rounded-full text-[15.5px] font-black transition-colors flex items-center justify-center gap-1.5 cursor-pointer ${
              subTab === 'daily'
                ? 'bg-[#16a34a] text-white shadow-xs'
                : 'text-[#334155] hover:bg-[#f0fdf4]'
            }`}
          >
            <span>{isRw ? 'Inyungu za VIP (24h)' : 'VIP Auto (24h)'}</span>
            {activeOnly.length > 0 && (
              <span
                className={`px-2 py-0.5 rounded-full text-xs font-black ${
                  subTab === 'daily' ? 'bg-white text-[#16a34a]' : 'bg-[#16a34a] text-white'
                }`}
              >
                {activeOnly.length}
              </span>
            )}
          </button>
          <button
            type="button"
            onClick={() => setSubTab('invite')}
            className={`min-h-[48px] py-2 px-3 rounded-full text-[15.5px] font-black transition-colors cursor-pointer ${
              subTab === 'invite'
                ? 'bg-[#15803d] text-white shadow-xs'
                : 'text-[#334155] hover:bg-[#f0fdf4]'
            }`}
          >
            {isRw ? 'Komisiyo 29% · 1% · 1%' : 'Referral Rates'}
          </button>
        </div>
      </div>

      {/* Official Referral Cashback Rates (Strictly 29% / 1% / 1%) */}
      {subTab === 'invite' && (
        <div className="px-4 pt-4 space-y-4">
          <div className="bg-white rounded-3xl border-2 border-[#16a34a] overflow-hidden shadow-xs">
            <div className="w-full aspect-[16/9] bg-[#f0fdf4] overflow-hidden border-b border-[#d1e7d8]">
              <img
                src={walmartTeamFleet}
                alt="Walmart Referral Partner Network"
                referrerPolicy="no-referrer"
                loading="eager"
                decoding="async"
                className="w-full h-full object-cover object-center"
              />
            </div>
            <div className="p-5 space-y-4">
              <div className="flex items-start justify-between gap-3">
                <div>
                  <span className="text-[13px] font-black uppercase tracking-wider text-[#16a34a] block">
                    {isRw ? 'KOMISIYO YEMEWE' : 'OFFICIAL REFERRAL REWARDS'}
                  </span>
                  <h2 className="font-display text-[22px] font-black text-[#0f172a] mt-1 leading-snug">
                    {isRw
                      ? '29% (Lv1) · 1% (Lv2) · 1% (Lv3)'
                      : '29% Lv1 · 1% Lv2 · 1% Lv3 Cashback'}
                  </h2>
                </div>
                <div className="w-12 h-12 rounded-2xl bg-[#f0fdf4] border border-[#bbf7d0] flex items-center justify-center shrink-0">
                  <Users className="w-6 h-6 text-[#16a34a]" />
                </div>
              </div>

              <div className="grid grid-cols-2 gap-3 pt-1">
                <div className="rounded-2xl bg-[#f4f9f5] border border-[#d1e7d8] p-4">
                  <span className="text-[13px] font-extrabold text-[#475569] block">
                    {isRw ? 'Abatumirwa (Lv1)' : 'Direct Invites (Lv1)'}
                  </span>
                  <span className="font-mono text-[26px] font-black text-[#0f172a] block mt-1 tabular-nums">
                    {directMembersCount}
                  </span>
                  <span className="text-[13px] font-extrabold text-[#15803d] block mt-0.5">
                    {activeReferralCount} {isRw ? 'baguze VIP' : 'active VIP'}
                  </span>
                </div>

                <div className="rounded-2xl bg-[#f0fdf4] border border-[#bbf7d0] p-4">
                  <span className="text-[13px] font-extrabold text-[#475569] block">
                    {isRw ? 'Komisiyo winjije' : 'Earned Commission'}
                  </span>
                  <span className="font-mono text-[24px] font-black text-[#16a34a] block mt-1 tabular-nums">
                    RWF {earnedTeamCommission.toLocaleString()}
                  </span>
                  <span className="text-[13px] font-extrabold text-[#15803d] block mt-0.5">
                    {isRw ? 'Kuri VIP baguze' : 'From VIP orders'}
                  </span>
                </div>
              </div>

              <div className="space-y-2 text-[17px] font-bold text-[#334155] leading-relaxed pt-1">
                <div className="flex items-center justify-between py-2.5 border-b border-[#e2e8f0]">
                  <span className="font-black text-[#0f172a]">Level 1 (Direct)</span>
                  <span className="font-mono text-[22px] font-black text-[#16a34a]">29%</span>
                </div>
                <div className="flex items-center justify-between py-2.5 border-b border-[#e2e8f0]">
                  <span className="font-black text-[#0f172a]">Level 2</span>
                  <span className="font-mono text-[22px] font-black text-[#15803d]">1%</span>
                </div>
                <div className="flex items-center justify-between py-2.5 border-b border-[#e2e8f0]">
                  <span className="font-black text-[#0f172a]">Level 3</span>
                  <span className="font-mono text-[22px] font-black text-[#166534]">1%</span>
                </div>
              </div>

              <p className="text-[16px] font-semibold text-[#475569] leading-relaxed">
                {isRw
                  ? 'Komisiyo yishyurwa gusa igihe uwo watumiye aguze igicuruzwa cya VIP (29% Lv1, 1% Lv2, 1% Lv3). Nta mafaranga atagenwe cyangwa adasobanutse yongerwaho mu butumire.'
                  : 'Referral cashback credits strictly when invited members purchase a VIP product (29% Lv1, 1% Lv2, 1% Lv3). No unallocated flat payouts are added on sign-up.'}
              </p>

              <button
                type="button"
                onClick={() => onNavigate?.('team')}
                className="min-h-[54px] w-full py-3.5 rounded-full bg-gradient-to-r from-[#16a34a] to-[#15803d] hover:from-[#15803d] hover:to-[#166534] text-white font-display font-black text-[17px] flex items-center justify-center gap-2 cursor-pointer shadow-md active:scale-[0.99] transition-all"
              >
                <span>{isRw ? 'Jya ku Itsinda & Kode yawe' : 'Go to Team & Invite Link'}</span>
                <ArrowRight className="w-5 h-5" />
              </button>
            </div>
          </div>
        </div>
      )}

      {/* VIP Automatic 24h Dividend Section */}
      {subTab === 'daily' && (
        <div className="px-4 pt-4 space-y-4">
          <div className="bg-gradient-to-r from-[#15803d] via-[#16a34a] to-[#22c55e] text-white rounded-3xl p-4.5 flex items-start gap-3 shadow-sm">
            <Zap className="w-6 h-6 text-white shrink-0 mt-0.5" />
            <p className="text-[16px] font-bold text-white leading-relaxed">
              {isRw
                ? 'Inyungu ya buri munsi yikora buri masaha 24 ikijya kuri konti yawe nta kintu usabwa gukora cyangwa gukanda.'
                : 'Daily VIP profits are credited to your balance automatically every 24 hours — no manual action required.'}
            </p>
          </div>

          {activeOnly.length === 0 && completedOnly.length === 0 ? (
            <div className="bg-white border border-[#d1e7d8] rounded-3xl overflow-hidden text-center shadow-xs">
              <div className="w-full aspect-[16/9] bg-[#f0fdf4] overflow-hidden border-b border-[#d1e7d8]">
                <img
                  src={walmartVipRetail}
                  alt="Walmart Gourmet Store & Retail Unit"
                  referrerPolicy="no-referrer"
                  loading="eager"
                  decoding="async"
                  className="w-full h-full object-cover object-center"
                />
              </div>
              <div className="p-6 space-y-4">
                <div className="w-13 h-13 rounded-2xl bg-[#f0fdf4] border-2 border-[#bbf7d0] text-[#16a34a] mx-auto flex items-center justify-center">
                  <Lock className="w-6 h-6 stroke-[2.2]" />
                </div>
                <h3 className="font-display font-black text-[#0f172a] text-[24px]">
                  {isRw ? 'Nta gikoresho cya Walmart uragura' : 'No Active Walmart Unit'}
                </h3>
                <p className="text-[16px] font-semibold text-[#475569] max-w-md mx-auto leading-relaxed">
                  {isRw
                    ? 'Gura VIP1 Walmart Gourmet Burger & Deli (RWF 3,500 -> +500 RWF/munsi · iminsi 365) cyangwa ikindi gikoresho winjize mu buryo bwikora buri masaha 24.'
                    : 'Purchase VIP1 Walmart Gourmet Burger & Deli (RWF 3,500 -> +500 RWF/day · 365 days) or higher to receive automatic daily returns every 24 hours.'}
                </p>
                <button
                  type="button"
                  onClick={onNavigateToProducts}
                  className="min-h-[54px] px-8 py-3.5 rounded-full bg-gradient-to-r from-[#16a34a] to-[#15803d] hover:from-[#15803d] hover:to-[#166534] text-white font-display font-black text-[17px] inline-flex items-center gap-2 cursor-pointer shadow-md"
                >
                  <span>{isRw ? 'Reba Ibicuruzwa bya VIP' : 'Browse VIP Products'}</span>
                  <ArrowRight className="w-5 h-5" />
                </button>
              </div>
            </div>
          ) : (
            <>
              <div className="grid grid-cols-1 md:grid-cols-2 gap-4">
                {activeOnly.map((inv) => {
                  const remainingMs = getRemainingCooldownMs(inv);
                  const daysCompleted = Math.max(0, inv.cycleDays - inv.daysRemaining);

                  return (
                    <div
                      key={inv.id}
                      className="bg-white rounded-3xl border border-[#d1e7d8] p-4.5 space-y-3.5 shadow-2xs"
                    >
                      <div className="flex items-center gap-4">
                        <img
                          src={getVipImage(inv.vipLevel)}
                          alt={inv.productName}
                          referrerPolicy="no-referrer"
                          className="w-28 h-24 rounded-2xl border border-[#d1e7d8] shrink-0 bg-[#f4f9f5] object-cover"
                        />
                        <div className="flex-1 min-w-0">
                          <span className="text-[13px] font-black uppercase tracking-wider text-[#15803d] block">
                            VIP{inv.vipLevel} · {daysCompleted}/{inv.cycleDays}{' '}
                            {isRw ? 'iminsi' : 'days'}
                          </span>
                          <h4 className="font-display font-black text-[19px] text-[#0f172a] line-clamp-2 mt-0.5 leading-snug">
                            {inv.productName}
                          </h4>
                          <span className="font-mono font-black text-[#16a34a] text-[22px] block mt-1 tabular-nums">
                            +RWF {inv.dailyIncome.toLocaleString()} / 24h
                          </span>
                          <span className="text-[14.5px] font-bold text-[#475569] block mt-0.5 tabular-nums font-mono">
                            {isRw ? 'Byinjijwe:' : 'Earned:'} RWF {(inv.totalIncomeEarned || 0).toLocaleString()}
                          </span>
                        </div>
                      </div>

                      <div className="pt-3 border-t border-[#e2e8f0] flex items-center justify-between gap-2">
                        <span className="text-[15.5px] text-[#15803d] font-extrabold flex items-center gap-1.5 tabular-nums font-mono">
                          <Clock className="w-4 h-4 text-[#16a34a] shrink-0" />
                          <span>
                            {remainingMs > 0
                              ? isRw
                                ? `Ubutaha: ${formatDuration(remainingMs)}`
                                : `Next auto: ${formatDuration(remainingMs)}`
                              : isRw
                                ? 'Iri koherezwa...'
                                : 'Auto-crediting...'}
                          </span>
                        </span>

                        <span className="min-h-[38px] px-4 py-1.5 rounded-full bg-[#16a34a] text-white text-[12.5px] font-black inline-flex items-center gap-1.5 shrink-0">
                          <CheckCircle2 className="w-4 h-4 shrink-0" />
                          <span>{isRw ? 'Byikora 24h' : 'Auto 24h'}</span>
                        </span>
                      </div>
                    </div>
                  );
                })}
              </div>

              {completedOnly.map((inv) => (
                <div
                  key={inv.id}
                  className="bg-white rounded-3xl border border-[#d1e7d8] p-4.5 flex items-center justify-between gap-3"
                >
                  <div className="min-w-0">
                    <span className="text-[13px] font-extrabold text-[#15803d] block">
                      VIP{inv.vipLevel} · {inv.cycleDays}/{inv.cycleDays} {isRw ? 'iminsi' : 'days'}
                    </span>
                    <h4 className="font-display font-black text-[18px] text-[#0f172a] truncate">
                      {inv.productName}
                    </h4>
                    <span className="text-[16px] font-mono font-black text-[#16a34a] block mt-0.5 tabular-nums">
                      +RWF {(inv.totalIncomeEarned || 0).toLocaleString()}
                    </span>
                  </div>
                  <span className="px-4 py-1.5 rounded-full bg-[#f0fdf4] border border-[#bbf7d0] text-[#15803d] text-[13px] font-black shrink-0">
                    {isRw ? 'Byarangiye' : 'Completed'}
                  </span>
                </div>
              ))}
            </>
          )}
        </div>
      )}
    </div>
  );
};
