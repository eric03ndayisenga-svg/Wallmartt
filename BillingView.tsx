import React, { useMemo, useState } from 'react';
import {
  Wallet,
  Banknote,
  ArrowUpRight,
  ArrowDownLeft,
  CheckCircle2,
  Clock,
  XCircle,
  Copy,
  Check,
  Users,
  Store,
} from 'lucide-react';
import {
  UserAccount,
  Transaction,
  RechargeRequest,
  WithdrawRequest,
  Language,
} from '../types';
import { MemberTopBar } from './MemberTopBar';
import { TabType } from './Navigation';
import { walmartWalletCommerceHub, walmartRedemptionCard } from '../assets/images';
import { buildInviteUrl } from '../utils/inviteLink';

interface BillingViewProps {
  user: UserAccount;
  transactions: Transaction[];
  rechargeRequests?: RechargeRequest[];
  withdrawRequests?: WithdrawRequest[];
  onOpenDeposit: () => void;
  onOpenWithdraw: () => void;
  onOpenAbout: () => void;
  onOpenSupport: () => void;
  onToggleLanguage?: () => void;
  onNavigate?: (tab: TabType) => void;
  onOpenAdmin?: () => void;
  onOpenDownloadApp?: () => void;
  onLogout?: () => void;
  language: Language;
}

type LedgerType = 'all' | 'deposit' | 'withdraw' | 'other';
type LedgerStatus = 'all' | 'pending' | 'approved' | 'rejected';

interface UnifiedLedgerItem {
  id: string;
  kind: 'deposit' | 'withdraw' | 'other';
  title: string;
  subtitle: string;
  amount: number;
  status: 'pending' | 'approved' | 'rejected';
  timestamp: string;
}

export const BillingView: React.FC<BillingViewProps> = ({
  user,
  transactions,
  rechargeRequests = [],
  withdrawRequests = [],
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
  const [typeFilter, setTypeFilter] = useState<LedgerType>('all');
  const [statusFilter, setStatusFilter] = useState<LedgerStatus>('all');
  const [copiedLink, setCopiedLink] = useState(false);

  const referralCode = (user.referralCode || 'WALMART').trim().toUpperCase();
  const inviteLink = buildInviteUrl(referralCode);

  const mapTxStatus = (s: Transaction['status']): 'pending' | 'approved' | 'rejected' => {
    if (s === 'completed') return 'approved';
    if (s === 'rejected') return 'rejected';
    return 'pending';
  };

  const allLedgerItems = useMemo<UnifiedLedgerItem[]>(() => {
    const deposits: UnifiedLedgerItem[] = rechargeRequests.map((r) => ({
      id: `dep-${r.id}`,
      kind: 'deposit',
      title: isRw
        ? `Kubitsa (${r.paymentMethod.toUpperCase()} · ${r.senderPhone})`
        : `Deposit (${r.paymentMethod.toUpperCase()} · ${r.senderPhone})`,
      subtitle: `Ref: ${r.transactionId}`,
      amount: r.amount,
      status: r.status,
      timestamp: r.reviewedAt || r.timestamp,
    }));

    const depIds = new Set(rechargeRequests.map((r) => r.id));
    for (const tx of transactions) {
      if (tx.type !== 'deposit') continue;
      if (tx.requestId && depIds.has(tx.requestId)) continue;
      deposits.push({
        id: `tx-dep-${tx.id}`,
        kind: 'deposit',
        title: tx.description,
        subtitle: tx.method ? tx.method.toUpperCase() : 'Deposit',
        amount: tx.amount,
        status: mapTxStatus(tx.status),
        timestamp: tx.timestamp,
      });
    }

    const withdraws: UnifiedLedgerItem[] = withdrawRequests.map((w) => ({
      id: `wd-${w.id}`,
      kind: 'withdraw',
      title: isRw
        ? `Kubikuza (${w.paymentMethod.toUpperCase()} · ${w.recipientPhone})`
        : `Withdraw (${w.paymentMethod.toUpperCase()} · ${w.recipientPhone})`,
      subtitle: isRw
        ? `Ubwakira: RWF ${w.netAmount.toLocaleString()} (Fee ${w.fee.toLocaleString()})`
        : `Net: RWF ${w.netAmount.toLocaleString()} · Fee RWF ${w.fee.toLocaleString()}`,
      amount: w.amount,
      status: w.status,
      timestamp: w.reviewedAt || w.timestamp,
    }));

    const wdIds = new Set(withdrawRequests.map((w) => w.id));
    for (const tx of transactions) {
      if (tx.type !== 'withdraw') continue;
      if (tx.requestId && wdIds.has(tx.requestId)) continue;
      withdraws.push({
        id: `tx-wd-${tx.id}`,
        kind: 'withdraw',
        title: tx.description,
        subtitle: tx.method ? tx.method.toUpperCase() : 'Withdraw',
        amount: tx.amount,
        status: mapTxStatus(tx.status),
        timestamp: tx.timestamp,
      });
    }

    const others: UnifiedLedgerItem[] = transactions
      .filter((tx) => tx.type !== 'deposit' && tx.type !== 'withdraw')
      .map((tx) => ({
        id: `tx-other-${tx.id}`,
        kind: 'other',
        title: tx.description,
        subtitle: tx.type.replace(/_/g, ' ').toUpperCase(),
        amount: tx.amount,
        status: mapTxStatus(tx.status),
        timestamp: tx.timestamp,
      }));

    return [...deposits, ...withdraws, ...others];
  }, [rechargeRequests, withdrawRequests, transactions, isRw]);

  const filteredItems = useMemo(
    () =>
      allLedgerItems.filter(
        (item) =>
          (typeFilter === 'all' || item.kind === typeFilter) &&
          (statusFilter === 'all' || item.status === statusFilter)
      ),
    [allLedgerItems, typeFilter, statusFilter]
  );

  const handleCopyInvite = () => {
    try {
      if (navigator.clipboard?.writeText) {
        void navigator.clipboard.writeText(inviteLink);
      }
    } catch {
      // ignore clipboard errors
    }
    setCopiedLink(true);
    setTimeout(() => setCopiedLink(false), 2000);
  };

  const renderStatus = (status: 'pending' | 'approved' | 'rejected') => {
    if (status === 'approved') {
      return (
        <span className="inline-flex items-center gap-1 text-xs font-extrabold text-[#059669]">
          <CheckCircle2 className="w-3.5 h-3.5" />
          <span>{isRw ? 'Byemejwe' : 'Approved'}</span>
        </span>
      );
    }
    if (status === 'rejected') {
      return (
        <span className="inline-flex items-center gap-1 text-xs font-extrabold text-rose-600">
          <XCircle className="w-3.5 h-3.5" />
          <span>{isRw ? 'Byanzwe' : 'Rejected'}</span>
        </span>
      );
    }
    return (
      <span className="inline-flex items-center gap-1 text-xs font-extrabold text-amber-600">
        <Clock className="w-3.5 h-3.5" />
        <span>{isRw ? 'Biracyagenzurwa' : 'Pending'}</span>
      </span>
    );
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

      {/* Wallet | Me Segmented Switcher */}
      <div className="px-4 pt-4">
        <div className="bg-[#15803d] p-1.5 rounded-2xl grid grid-cols-2 gap-1.5 shadow-sm">
          <button
            type="button"
            onClick={() => onNavigate?.('billing')}
            className="min-h-[48px] rounded-xl bg-white text-[#15803d] font-display text-[17px] font-black shadow-xs flex items-center justify-center gap-2 cursor-pointer"
          >
            <Wallet className="w-5 h-5 text-[#16a34a]" />
            <span>Wallet</span>
          </button>
          <button
            type="button"
            onClick={() => onNavigate?.('profile')}
            className="min-h-[48px] rounded-xl text-white hover:bg-white/10 font-display text-[17px] font-black flex items-center justify-center gap-2 cursor-pointer transition-colors"
          >
            <span>Me</span>
          </button>
        </div>
      </div>

      {/* Unique Wallet & Billing Showcase Banner */}
      <div className="px-4 pt-3.5">
        <div className="rounded-[24px] overflow-hidden border-2 border-[#d1e7d8] bg-white shadow-sm">
          <div className="w-full aspect-[16/9] bg-[#f0fdf4] overflow-hidden">
            <img
              src={walmartWalletCommerceHub}
              alt="Walmart Wallet and Billing Center"
              referrerPolicy="no-referrer"
              loading="eager"
              decoding="async"
              className="w-full h-full object-cover object-center"
            />
          </div>
          <div className="px-4 py-3 bg-white border-t border-[#d1e7d8] flex items-center justify-between gap-2">
            <span className="text-[13px] font-black uppercase tracking-wider text-[#16a34a]">
              WALMART WALLET &amp; BILLING
            </span>
            <span className="text-[13.5px] font-extrabold text-[#15803d]">
              {isRw ? 'MTN MoMo & Airtel 24/7' : 'Instant MoMo & Airtel'}
            </span>
          </div>
        </div>
      </div>

      {/* Main Bold Vibrant Green Balance Summary Card */}
      <div className="px-4 pt-3.5">
        <div className="rounded-[24px] bg-gradient-to-br from-[#15803d] via-[#16a34a] to-[#22c55e] text-white p-5 shadow-md space-y-4">
          <div className="flex items-start justify-between gap-3">
            <div>
              <span className="text-[13px] font-black uppercase tracking-widest text-white/90 block">
                {isRw ? 'Amafaranga Ari Kuri Konti' : 'Available Wallet Balance'}
              </span>
              <span className="font-mono text-[32px] font-black block leading-tight mt-1 tabular-nums">
                RWF {user.balance.toLocaleString()}
              </span>
            </div>
            <span className="px-3.5 py-1.5 rounded-full bg-white text-[#15803d] text-xs font-black shrink-0">
              VIP{user.vipLevel}
            </span>
          </div>

          <div className="grid grid-cols-3 gap-2.5 pt-3 border-t border-white/30 text-center">
            <div>
              <span className="text-[12.5px] font-bold text-white/90 block">
                {isRw ? 'Inyungu yose' : 'Total Income'}
              </span>
              <span className="font-mono text-[15px] font-black block mt-0.5 tabular-nums">
                RWF {user.totalIncome.toLocaleString()}
              </span>
            </div>
            <div className="border-x border-white/25 px-1">
              <span className="text-[12.5px] font-bold text-white/90 block">
                {isRw ? 'Ayabikijwe' : 'Deposited'}
              </span>
              <span className="font-mono text-[15px] font-black block mt-0.5 tabular-nums">
                RWF {user.totalRecharged.toLocaleString()}
              </span>
            </div>
            <div>
              <span className="text-[12.5px] font-bold text-white/90 block">
                {isRw ? 'Ayabikujwe' : 'Withdrawn'}
              </span>
              <span className="font-mono text-[15px] font-black block mt-0.5 tabular-nums">
                RWF {user.totalWithdrawn.toLocaleString()}
              </span>
            </div>
          </div>

          <div className="grid grid-cols-2 gap-3 pt-1">
            <button
              type="button"
              onClick={onOpenDeposit}
              className="min-h-[50px] rounded-full bg-white text-[#16a34a] hover:bg-[#f0fdf4] font-black text-[16px] flex items-center justify-center gap-2 shadow-sm cursor-pointer active:scale-95 transition-all"
            >
              <ArrowDownLeft className="w-5 h-5 stroke-[2.5]" />
              <span>{isRw ? 'Kubitsa' : 'Deposit'}</span>
            </button>
            <button
              type="button"
              onClick={onOpenWithdraw}
              className="min-h-[50px] rounded-full bg-[#14532d]/45 hover:bg-[#14532d]/65 border-2 border-white/60 text-white font-black text-[16px] flex items-center justify-center gap-2 cursor-pointer active:scale-95 transition-all"
            >
              <ArrowUpRight className="w-5 h-5 stroke-[2.5]" />
              <span>{isRw ? 'Kubikuza' : 'Withdraw'}</span>
            </button>
          </div>
        </div>
      </div>

      {/* Invite & Commission Shortcut Card (29% / 1% / 1%) */}
      <div className="px-4 pt-3.5">
        <div className="bg-white rounded-[24px] border-2 border-[#d1e7d8] p-4 shadow-2xs space-y-3">
          <div className="flex items-center justify-between gap-2 flex-wrap">
            <div>
              <span className="text-xs font-black uppercase tracking-wider text-[#16a34a] block">
                {isRw ? 'TUMIRA INSHUTI · 29% / 1% / 1%' : 'INVITE & EARN 29% / 1% / 1%'}
              </span>
              <p className="font-mono text-[18px] font-black text-[#0f172a] mt-0.5">
                {referralCode}
              </p>
            </div>
            <div className="flex items-center gap-2">
              <button
                type="button"
                onClick={handleCopyInvite}
                className="min-h-[44px] px-4 py-2 rounded-full bg-[#f0fdf4] border-2 border-[#16a34a] text-[#15803d] hover:bg-[#dcfce7] text-[13.5px] font-black flex items-center gap-1.5 cursor-pointer"
              >
                {copiedLink ? <Check className="w-4 h-4" /> : <Copy className="w-4 h-4" />}
                <span>{copiedLink ? (isRw ? 'Byakopiwe' : 'Copied') : isRw ? 'Kopiya Link' : 'Copy Link'}</span>
              </button>
              <button
                type="button"
                onClick={() => onNavigate?.('team')}
                className="min-h-[44px] px-4 py-2 rounded-full bg-[#16a34a] hover:bg-[#15803d] text-white text-[13.5px] font-black flex items-center gap-1.5 cursor-pointer"
              >
                <Users className="w-4 h-4" />
                <span>{isRw ? 'Itsinda' : 'Network'}</span>
              </button>
            </div>
          </div>
        </div>
      </div>

      {/* Transaction & Billing History Ledger */}
      <div className="px-4 pt-4 space-y-3">
        <div className="flex items-center justify-between">
          <h2 className="font-display text-[22px] font-black text-[#0f172a]">
            {isRw ? 'Inyemezabwishyu n’Ibyakozwe' : 'Billing History'}
          </h2>
          <button
            type="button"
            onClick={() => onNavigate?.('products')}
            className="text-sm font-black text-[#16a34a] flex items-center gap-1 hover:underline cursor-pointer"
          >
            <Store className="w-4 h-4" />
            <span>{isRw ? 'Gura VIP' : 'All Products'}</span>
          </button>
        </div>

        {/* Type Filter */}
        <div className="bg-white border-2 border-[#d1e7d8] rounded-2xl p-1.5 grid grid-cols-4 gap-1 text-[13px] font-extrabold">
          {(
            [
              { key: 'all', label: isRw ? 'Byose' : 'All' },
              { key: 'deposit', label: isRw ? 'Kubitsa' : 'Deposits' },
              { key: 'withdraw', label: isRw ? 'Kubikuza' : 'Withdrawals' },
              { key: 'other', label: isRw ? 'Inyungu' : 'Earnings' },
            ] as const
          ).map((t) => (
            <button
              key={t.key}
              type="button"
              onClick={() => setTypeFilter(t.key)}
              className={`min-h-[40px] py-2 px-1 rounded-xl transition-colors cursor-pointer ${
                typeFilter === t.key
                  ? 'bg-[#16a34a] text-white font-black'
                  : 'text-[#475569] hover:text-[#16a34a]'
              }`}
            >
              {t.label}
            </button>
          ))}
        </div>

        {/* Status Filter */}
        <div className="bg-white border-2 border-[#d1e7d8] rounded-2xl p-1.5 grid grid-cols-4 gap-1 text-[13px] font-extrabold">
          {(
            [
              { key: 'all', label: isRw ? 'Byose' : 'All' },
              { key: 'pending', label: isRw ? 'Bitegereje' : 'Pending' },
              { key: 'approved', label: isRw ? 'Byemejwe' : 'Approved' },
              { key: 'rejected', label: isRw ? 'Byanzwe' : 'Rejected' },
            ] as const
          ).map((s) => (
            <button
              key={s.key}
              type="button"
              onClick={() => setStatusFilter(s.key)}
              className={`min-h-[38px] py-1.5 px-1 rounded-xl transition-colors cursor-pointer ${
                statusFilter === s.key
                  ? 'bg-[#f0fdf4] text-[#15803d] border-2 border-[#16a34a] font-black'
                  : 'text-[#64748b]'
              }`}
            >
              {s.label}
            </button>
          ))}
        </div>

        {/* Ledger Cards */}
        {filteredItems.length === 0 ? (
          <div className="bg-white rounded-[24px] border-2 border-[#d1e7d8] overflow-hidden text-center shadow-2xs">
            <div className="w-full aspect-[16/8.5] bg-[#f0fdf4] overflow-hidden border-b border-[#d1e7d8]">
              <img
                src={walmartRedemptionCard}
                alt="Walmart Billing & Ledger"
                referrerPolicy="no-referrer"
                className="w-full h-full object-cover object-center"
              />
            </div>
            <div className="p-6 space-y-2">
              <p className="text-[16px] font-bold text-[#475569]">
                {isRw
                  ? 'Nta bikorwa by’amafaranga biraboneka muri iki cyiciro.'
                  : 'No billing records found in this filter yet.'}
              </p>
            </div>
          </div>
        ) : (
          <div className="space-y-2.5">
            {filteredItems.map((item) => (
              <div
                key={item.id}
                className="bg-white rounded-2xl border-2 border-[#d1e7d8] p-4 flex items-center justify-between gap-3"
              >
                <div className="min-w-0 space-y-1">
                  <p className="text-[15.5px] font-extrabold text-[#0f172a] truncate">
                    {item.title}
                  </p>
                  <p className="text-[13px] font-semibold text-[#64748b] truncate">
                    {item.subtitle} · {item.timestamp}
                  </p>
                  <div>{renderStatus(item.status)}</div>
                </div>
                <div className="text-right shrink-0">
                  <span
                    className={`font-mono text-[17px] font-black tabular-nums block ${
                      item.kind === 'withdraw' ? 'text-[#0f172a]' : 'text-[#16a34a]'
                    }`}
                  >
                    {item.kind === 'withdraw'
                      ? `-${Math.abs(item.amount).toLocaleString()}`
                      : `+${item.amount.toLocaleString()}`}{' '}
                    RWF
                  </span>
                </div>
              </div>
            ))}
          </div>
        )}
      </div>
    </div>
  );
};
