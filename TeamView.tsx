import React, { useState } from 'react';
import { ChevronRight, Check, Users } from 'lucide-react';
import { UserAccount, TeamMemberSummary, Language } from '../types';
import { buildInviteUrl } from '../utils/inviteLink';
import { MemberTopBar } from './MemberTopBar';
import { TabType } from './Navigation';
import { walmartTeamFleet } from '../assets/images';

interface TeamViewProps {
  user: UserAccount;
  teamMembers?: TeamMemberSummary[];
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

export const TeamView: React.FC<TeamViewProps> = ({
  user,
  teamMembers = [],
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
  const [copiedType, setCopiedType] = useState<'code' | 'link' | null>(null);
  const [showMembers, setShowMembers] = useState<boolean>(false);

  const displayReferralCode = (user.referralCode || 'WALMART').trim().toUpperCase();
  const inviteLink = buildInviteUrl(displayReferralCode);

  const level1Members = teamMembers.filter((m) => m.level === 1);
  const level2Members = teamMembers.filter((m) => m.level === 2);
  const level3Members = teamMembers.filter((m) => m.level === 3);

  const l1Count = level1Members.length;
  const l2Count = level2Members.length;
  const l3Count = level3Members.length;
  const totalUsers = teamMembers.length;

  const l1Rewards = user.teamCommissionLevel1 ?? 0;
  const l2Rewards = user.teamCommissionLevel2 ?? 0;
  const l3Rewards = user.teamCommissionLevel3 ?? 0;
  const levelSum = l1Rewards + l2Rewards + l3Rewards;
  const totalRewards = levelSum > 0 ? levelSum : (user.teamCommission || 0);

  const copyText = (text: string, kind: 'code' | 'link') => {
    try {
      if (navigator.clipboard?.writeText) {
        void navigator.clipboard.writeText(text);
      }
    } catch {
      // ignore clipboard errors
    }
    setCopiedType(kind);
    setTimeout(() => setCopiedType(null), 2000);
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

      <div className="px-4 pt-5 space-y-4">
        {/* Editorial Page Title */}
        <div>
          <span className="text-xs font-black tracking-[0.18em] text-[#16a34a] uppercase block">
            WALMART RETAIL TEAM
          </span>
          <h1 className="font-display text-[34px] font-black tracking-tight text-[#0f172a] leading-tight mt-0.5">
            {isRw ? 'Itsinda' : 'Team'}
          </h1>
        </div>

        {/* Clean Unique Walmart Team Showcase Photo */}
        <div className="rounded-[24px] overflow-hidden border-2 border-[#d1e7d8] bg-white shadow-sm">
          <div className="w-full aspect-[16/9] bg-[#f0fdf4] overflow-hidden">
            <img
              src={walmartTeamFleet}
              alt="Walmart Partner Fleet Network"
              referrerPolicy="no-referrer"
              loading="eager"
              decoding="async"
              className="w-full h-full object-cover object-center"
            />
          </div>
          <div className="px-4 py-3 bg-white border-t border-[#d1e7d8] flex items-center justify-between gap-2">
            <span className="text-[13.5px] font-black uppercase tracking-wider text-[#16a34a]">
              WALMART PARTNER NETWORK
            </span>
            <span className="text-[13.5px] font-extrabold text-[#15803d] truncate">
              {isRw ? 'Komisiyo 29% · 1% · 1%' : '29% Lv1 · 1% Lv2 · 1% Lv3 Cashback'}
            </span>
          </div>
        </div>

        {/* Main Walmart Retail & Delivery Team Summary Card (Vibrant Bold Green & White) */}
        <div className="rounded-[24px] overflow-hidden shadow-md bg-gradient-to-br from-[#15803d] via-[#16a34a] to-[#22c55e] p-5 space-y-6 text-white">
          {/* Top Stats Row */}
          <div className="grid grid-cols-2 gap-4">
            <button
              type="button"
              onClick={() => setShowMembers((v) => !v)}
              className="text-left cursor-pointer group"
            >
              <span className="font-mono text-[28px] font-black block leading-none tabular-nums text-white">
                RWF {totalRewards.toLocaleString()}
              </span>
              <span className="text-[16px] font-extrabold text-white flex items-center gap-0.5 mt-2 group-hover:underline">
                <span>{isRw ? 'Ibihembo byose' : 'Total rewards'}</span>
                <ChevronRight className="w-4 h-4" />
              </span>
            </button>

            <button
              type="button"
              onClick={() => setShowMembers((v) => !v)}
              className="text-left pl-4 cursor-pointer group border-l border-white/30"
            >
              <span className="font-mono text-[28px] font-black block leading-none tabular-nums text-white">
                {totalUsers}
              </span>
              <span className="text-[16px] font-extrabold text-white flex items-center gap-0.5 mt-2 group-hover:underline">
                <span>{isRw ? 'Abantu bose' : 'Total users'}</span>
                <ChevronRight className="w-4 h-4" />
              </span>
            </button>
          </div>

          {/* Bottom Invite Code & Invite Link Controls */}
          <div className="grid grid-cols-2 gap-3.5 items-end pt-4 border-t border-white/30">
            <div className="text-center">
              <span className="text-[15.5px] font-extrabold text-white block">
                {isRw ? 'Kode yo Gutumira' : 'Invite Code'}
              </span>
              <span className="font-mono text-[24px] sm:text-[26px] font-black text-white tracking-wider block mt-1 mb-3">
                {displayReferralCode}
              </span>
              <button
                type="button"
                onClick={() => copyText(displayReferralCode, 'code')}
                className="w-full min-h-[48px] py-2.5 rounded-full border-2 border-white bg-white/15 hover:bg-white/25 text-white text-[15px] font-black tracking-wider uppercase flex items-center justify-center gap-1.5 cursor-pointer transition-all active:scale-95"
              >
                {copiedType === 'code' ? (
                  <>
                    <Check className="w-4 h-4" />
                    <span>{isRw ? 'BYAKOPIWE' : 'COPIED'}</span>
                  </>
                ) : (
                  <span>{isRw ? 'KOPIYA' : 'COPY'}</span>
                )}
              </button>
            </div>

            <div className="text-center">
              <span className="text-[15.5px] font-extrabold text-white block">
                {isRw ? 'Link yo Gutumira' : 'Invite Link'}
              </span>
              <span className="text-[13.5px] font-bold text-white leading-snug break-all block mt-1 mb-3 px-1">
                {inviteLink}
              </span>
              <button
                type="button"
                onClick={() => copyText(inviteLink, 'link')}
                className="w-full min-h-[48px] py-2.5 rounded-full bg-white hover:bg-[#f0fdf4] text-[#16a34a] text-[15px] font-black tracking-wider uppercase flex items-center justify-center gap-1.5 cursor-pointer shadow-sm transition-all active:scale-95"
              >
                {copiedType === 'link' ? (
                  <>
                    <Check className="w-4 h-4" />
                    <span>{isRw ? 'BYAKOPIWE' : 'COPIED'}</span>
                  </>
                ) : (
                  <span>{isRw ? 'KOPIYA' : 'COPY'}</span>
                )}
              </button>
            </div>
          </div>
        </div>

        {/* Commission Tier Cards (Lv1 29%, Lv2 1%, Lv3 1%) */}
        <div className="space-y-3">
          {/* Lv1: 29% */}
          <div className="rounded-2xl bg-white border-2 border-[#16a34a] px-4 py-4 grid grid-cols-4 items-center text-center shadow-2xs">
            <div className="flex justify-center">
              <div className="w-13 h-13 rounded-full bg-[#16a34a] text-white text-[17px] font-black flex items-center justify-center">
                Lv1
              </div>
            </div>
            <div>
              <span className="text-[24px] font-black text-[#16a34a] block tabular-nums">
                29%
              </span>
              <span className="text-[13.5px] font-bold text-[#475569] block mt-0.5">
                {isRw ? 'Komisiyo' : 'Commission'}
              </span>
            </div>
            <div>
              <span className="text-[24px] font-black text-[#0f172a] block tabular-nums">
                {l1Count}
              </span>
              <span className="text-[13.5px] font-bold text-[#475569] block mt-0.5">
                {isRw ? 'Abantu' : 'Users'}
              </span>
            </div>
            <div>
              <span className="text-[22px] font-black text-[#16a34a] block tabular-nums">
                {l1Rewards.toLocaleString()}
              </span>
              <span className="text-[13.5px] font-bold text-[#475569] block mt-0.5">
                {isRw ? 'Ibihembo' : 'Rewards'}
              </span>
            </div>
          </div>

          {/* Lv2: 1% */}
          <div className="rounded-2xl bg-white border-2 border-[#bbf7d0] px-4 py-4 grid grid-cols-4 items-center text-center">
            <div className="flex justify-center">
              <div className="w-13 h-13 rounded-full bg-[#15803d] text-white text-[17px] font-black flex items-center justify-center">
                Lv2
              </div>
            </div>
            <div>
              <span className="text-[24px] font-black text-[#15803d] block tabular-nums">
                1%
              </span>
              <span className="text-[13.5px] font-bold text-[#475569] block mt-0.5">
                {isRw ? 'Komisiyo' : 'Commission'}
              </span>
            </div>
            <div>
              <span className="text-[24px] font-black text-[#0f172a] block tabular-nums">
                {l2Count}
              </span>
              <span className="text-[13.5px] font-bold text-[#475569] block mt-0.5">
                {isRw ? 'Abantu' : 'Users'}
              </span>
            </div>
            <div>
              <span className="text-[22px] font-black text-[#15803d] block tabular-nums">
                {l2Rewards.toLocaleString()}
              </span>
              <span className="text-[13.5px] font-bold text-[#475569] block mt-0.5">
                {isRw ? 'Ibihembo' : 'Rewards'}
              </span>
            </div>
          </div>

          {/* Lv3: 1% */}
          <div className="rounded-2xl bg-white border-2 border-[#d1e7d8] px-4 py-4 grid grid-cols-4 items-center text-center">
            <div className="flex justify-center">
              <div className="w-13 h-13 rounded-full bg-[#166534] text-white text-[17px] font-black flex items-center justify-center">
                Lv3
              </div>
            </div>
            <div>
              <span className="text-[24px] font-black text-[#166534] block tabular-nums">
                1%
              </span>
              <span className="text-[13.5px] font-bold text-[#475569] block mt-0.5">
                {isRw ? 'Komisiyo' : 'Commission'}
              </span>
            </div>
            <div>
              <span className="text-[24px] font-black text-[#0f172a] block tabular-nums">
                {l3Count}
              </span>
              <span className="text-[13.5px] font-bold text-[#475569] block mt-0.5">
                {isRw ? 'Abantu' : 'Users'}
              </span>
            </div>
            <div>
              <span className="text-[22px] font-black text-[#166534] block tabular-nums">
                {l3Rewards.toLocaleString()}
              </span>
              <span className="text-[13.5px] font-bold text-[#475569] block mt-0.5">
                {isRw ? 'Ibihembo' : 'Rewards'}
              </span>
            </div>
          </div>
        </div>

        {/* Team Referral Explanation Block */}
        <div className="bg-white rounded-[24px] border-2 border-[#d1e7d8] p-5 text-[17px] font-semibold leading-[1.68] text-[#334155] space-y-2.5">
          {isRw ? (
            <>
              <p>
                Iyo inshuti watumiye yiyandikishije igashora imari, uhita wakira igihembo cy’amafaranga kingana na{' '}
                <span className="font-black text-[#16a34a]">29%</span> by’ayo yashoye ako kanya.
              </p>
              <p>
                Iyo umunyamuryango wo ku rwego rwa 2 (Level 2) mu itsinda ryawe ashora imari, wakira igihembo cya{' '}
                <span className="font-black text-[#15803d]">1%</span>.
              </p>
              <p>
                Iyo umunyamuryango wo ku rwego rwa 3 (Level 3) mu itsinda ryawe ashora imari, wakira igihembo cya{' '}
                <span className="font-black text-[#166534]">1%</span>.
              </p>
              <p>
                Ako kanya umunyamuryango w’itsinda ryawe ashora imari, igihembo gishyirwa kuri konti yawe ako kanya kandi ushobora guhita ugikuramo igihe icyo ari cyo cyose.
              </p>
            </>
          ) : (
            <>
              <p>
                When a friend you invite registers and makes an investment, you will immediately receive a cash reward equal to{' '}
                <span className="font-black text-[#16a34a]">29%</span> of their investment amount.
              </p>
              <p>
                When a member of your Level 2 team makes an investment, you will receive a{' '}
                <span className="font-black text-[#15803d]">1%</span> cash reward.
              </p>
              <p>
                When a member of your Level 3 team makes an investment, you will receive a{' '}
                <span className="font-black text-[#166534]">1%</span> cash reward.
              </p>
              <p>
                As soon as a team member makes an investment, the cash reward is instantly credited to your account balance, and you can withdraw it immediately.
              </p>
            </>
          )}
        </div>

        {/* Expandable Team Members List */}
        {showMembers && (
          <div className="bg-white rounded-2xl border-2 border-[#d1e7d8] p-4 space-y-3">
            <div className="flex items-center justify-between">
              <div className="flex items-center gap-2 text-[17px] font-black text-[#0f172a]">
                <Users className="w-5 h-5 text-[#16a34a]" />
                <span>
                  {isRw ? 'Abanyamuryango watumiye' : 'Invited Members'} ({teamMembers.length})
                </span>
              </div>
              <button
                type="button"
                onClick={() => setShowMembers(false)}
                className="text-base font-extrabold text-[#16a34a] cursor-pointer"
              >
                {isRw ? 'Funga' : 'Hide'}
              </button>
            </div>
            {teamMembers.length === 0 ? (
              <p className="text-[15.5px] text-[#64748b] font-semibold">
                {isRw
                  ? 'Nta munyamuryango uriyandikisha akoresheje kode yawe.'
                  : 'No members have joined using your invite link yet.'}
              </p>
            ) : (
              <div className="space-y-2 max-h-60 overflow-y-auto">
                {teamMembers.map((member) => (
                  <div
                    key={member.id}
                    className="flex items-center justify-between p-3.5 rounded-xl bg-[#f4f9f5] border border-[#bbf7d0]"
                  >
                    <div>
                      <span className="font-mono text-[15px] font-black text-[#0f172a] block">
                        {member.maskedPhone} · Lv{member.level}
                      </span>
                      <span className="text-xs font-bold text-[#475569]">
                        VIP{member.vipLevel} · {member.createdAt}
                      </span>
                    </div>
                    <div className="text-right">
                      <span className="font-mono text-[15px] font-black text-[#16a34a] block">
                        RWF {member.totalInvested.toLocaleString()}
                      </span>
                      <span className="text-xs font-extrabold text-[#15803d]">
                        {member.hasDeposited
                          ? isRw
                            ? 'Yarabitse'
                            : 'Active'
                          : isRw
                            ? 'Yiyandikishije'
                            : 'Joined'}
                      </span>
                    </div>
                  </div>
                ))}
              </div>
            )}
          </div>
        )}
      </div>
    </div>
  );
};
