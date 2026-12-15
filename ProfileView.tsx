import React, { useState, useMemo, useEffect } from 'react';
import {
  Info,
  Headphones,
  FileCheck2,
  Download,
  CreditCard,
  Lock,
  Gift,
  Wallet,
  Banknote,
  ReceiptText,
  ChevronRight,
  Shield,
  X,
  CheckCircle2,
  Clock,
  XCircle,
  RotateCw,
  ShoppingBag,
  Store,
  UserPlus,
  Users,
  Send,
  Radio,
  MessageCircle,
  Power,
  CalendarCheck,
  TrendingUp,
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
import { DownloadAppModal } from './DownloadAppModal';
import {
  walmartMineLounge,
  walmartWelcomeArrival,
  walmartRedemptionCard,
} from '../assets/images';

interface ProfileViewProps {
  user: UserAccount;
  userToken?: string;
  activeProductsCount?: number;
  telegramGroup?: string;
  telegramChannel?: string;
  whatsappSupport?: string;
  transactions: Transaction[];
  rechargeRequests?: RechargeRequest[];
  withdrawRequests?: WithdrawRequest[];
  onOpenDeposit: () => void;
  onOpenWithdraw: () => void;
  onOpenLuckyWheel?: () => void;
  onOpenCheckIn?: () => void;
  onOpenSupport: () => void;
  onOpenLiveChat?: () => void;
  onOpenAdmin: () => void;
  onOpenAbout: () => void;
  onOpenFaq?: () => void;
  onOpenGiftCode?: () => void;
  onToggleLanguage?: () => void;
  onNavigateToProducts?: () => void;
  onNavigateToTasks?: () => void;
  onNavigate?: (tab: TabType) => void;
  onDailyCheckIn?: () => Promise<boolean>;
  onSavePayoutAccount?: (method: 'mtn' | 'airtel', phone: string, name: string) => Promise<boolean>;
  onLogout: () => void;
  openRecordsSignal?: number;
  language: Language;
}

type RecordStatusFilter = 'all' | 'pending' | 'approved' | 'rejected';
type RecordTypeFilter = 'all' | 'deposit' | 'withdraw' | 'other';

interface UnifiedRecordItem {
  id: string;
  kind: 'deposit' | 'withdraw' | 'other';
  title: string;
  subtitle: string;
  amount: number;
  netAmount?: number;
  fee?: number;
  method?: string;
  reference?: string;
  status: 'pending' | 'approved' | 'rejected';
  reviewedBy?: string;
  reviewedAt?: string;
  timestamp: string;
}

export const ProfileView: React.FC<ProfileViewProps> = ({
  user,
  userToken,
  activeProductsCount = 0,
  telegramGroup = 'https://t.me/walmart_group_chat',
  telegramChannel = 'https://t.me/walmart_channel',
  whatsappSupport = 'https://t.me/Walmart_support',
  transactions,
  rechargeRequests = [],
  withdrawRequests = [],
  onOpenDeposit,
  onOpenWithdraw,
  onOpenLuckyWheel,
  onOpenCheckIn,
  onOpenSupport,
  onOpenAdmin,
  onOpenAbout,
  onOpenGiftCode,
  onToggleLanguage,
  onNavigateToProducts,
  onNavigateToTasks,
  onNavigate,
  onDailyCheckIn,
  onSavePayoutAccount,
  onLogout,
  openRecordsSignal = 0,
  language,
}) => {
  const isRw = language === 'rw';
  const isAdminAccount = Boolean(user.isAdmin || user.phone === '0798751222');
  const freeSpins = Math.max(0, user.freeSpins || 0);

  const [activeModal, setActiveModal] = useState<
    'account_records' | 'bank_mgmt' | 'rules' | 'change_pwd' | 'download_app' | null
  >(null);
  const [recordFilter, setRecordFilter] = useState<RecordStatusFilter>('all');
  const [recordTypeFilter, setRecordTypeFilter] = useState<RecordTypeFilter>('all');
  const [toastMsg, setToastMsg] = useState<string | null>(null);

  useEffect(() => {
    if (openRecordsSignal > 0) {
      setRecordTypeFilter('all');
      setRecordFilter('all');
      setActiveModal('account_records');
    }
  }, [openRecordsSignal]);

  const [payoutMethod, setPayoutMethod] = useState<'mtn' | 'airtel'>(user.payoutMethod || 'mtn');
  const [payoutPhone, setPayoutPhone] = useState<string>(user.payoutPhone || user.phone || '');
  const [payoutName, setPayoutName] = useState<string>(user.payoutName || '');
  const [payoutError, setPayoutError] = useState<string | null>(null);
  const [payoutSaving, setPayoutSaving] = useState<boolean>(false);

  const [oldPassword, setOldPassword] = useState<string>('');
  const [newPassword, setNewPassword] = useState<string>('');
  const [confirmPassword, setConfirmPassword] = useState<string>('');
  const [pwdError, setPwdError] = useState<string | null>(null);
  const [pwdSaving, setPwdSaving] = useState<boolean>(false);

  const showToast = (msg: string) => {
    setToastMsg(msg);
    setTimeout(() => setToastMsg(null), 3500);
  };

  const mapTxStatus = (s: Transaction['status']): 'pending' | 'approved' | 'rejected' => {
    if (s === 'completed') return 'approved';
    if (s === 'rejected') return 'rejected';
    return 'pending';
  };

  const depositRecords = useMemo<UnifiedRecordItem[]>(() => {
    const list: UnifiedRecordItem[] = rechargeRequests.map((r) => ({
      id: r.id,
      kind: 'deposit',
      title: isRw
        ? `Kubitsa (${r.paymentMethod.toUpperCase()}: ${r.senderPhone})`
        : `Deposit (${r.paymentMethod.toUpperCase()}: ${r.senderPhone})`,
      subtitle: `${r.paymentMethod.toUpperCase()} · ${r.senderPhone}`,
      amount: r.amount,
      method: r.paymentMethod,
      reference: r.transactionId,
      status: r.status,
      reviewedBy: r.reviewedBy,
      reviewedAt: r.reviewedAt,
      timestamp: r.timestamp,
    }));

    const reqIds = new Set(list.map((r) => r.id));
    for (const tx of transactions) {
      if (tx.type !== 'deposit') continue;
      if (tx.requestId && reqIds.has(tx.requestId)) continue;
      list.push({
        id: tx.id,
        kind: 'deposit',
        title: tx.description,
        subtitle: 'Deposit',
        amount: tx.amount,
        reference: tx.txHash || tx.id,
        status: mapTxStatus(tx.status),
        reviewedBy: tx.reviewedBy,
        timestamp: tx.timestamp,
      });
    }
    return list;
  }, [rechargeRequests, transactions, isRw]);

  const withdrawRecords = useMemo<UnifiedRecordItem[]>(() => {
    const list: UnifiedRecordItem[] = withdrawRequests.map((w) => ({
      id: w.id,
      kind: 'withdraw',
      title: isRw
        ? `Kubikuza (${w.paymentMethod.toUpperCase()}: ${w.recipientPhone})`
        : `Withdraw (${w.paymentMethod.toUpperCase()}: ${w.recipientPhone})`,
      subtitle: `${w.paymentMethod.toUpperCase()} · ${w.recipientPhone}${w.recipientName ? ` · ${w.recipientName}` : ''}`,
      amount: w.amount,
      netAmount: w.netAmount,
      fee: w.fee,
      method: w.paymentMethod,
      reference: w.id,
      status: w.status,
      reviewedBy: w.reviewedBy,
      reviewedAt: w.reviewedAt,
      timestamp: w.timestamp,
    }));

    const reqIds = new Set(list.map((w) => w.id));
    for (const tx of transactions) {
      if (tx.type !== 'withdraw') continue;
      if (tx.requestId && reqIds.has(tx.requestId)) continue;
      list.push({
        id: tx.id,
        kind: 'withdraw',
        title: tx.description,
        subtitle: 'Withdraw',
        amount: tx.amount,
        reference: tx.txHash || tx.id,
        status: mapTxStatus(tx.status),
        reviewedBy: tx.reviewedBy,
        timestamp: tx.timestamp,
      });
    }
    return list;
  }, [withdrawRequests, transactions, isRw]);

  const allAccountRecords = useMemo<UnifiedRecordItem[]>(() => {
    const otherTxs: UnifiedRecordItem[] = transactions
      .filter((tx) => tx.type !== 'deposit' && tx.type !== 'withdraw')
      .map((tx) => ({
        id: tx.id,
        kind: 'other',
        title: tx.description,
        subtitle: tx.type.replace(/_/g, ' '),
        amount: tx.amount,
        reference: tx.txHash || tx.id,
        status: mapTxStatus(tx.status),
        reviewedBy: tx.reviewedBy,
        timestamp: tx.timestamp,
      }));

    return [...depositRecords, ...withdrawRecords, ...otherTxs];
  }, [depositRecords, withdrawRecords, transactions]);

  const handleChangePassword = async (e: React.FormEvent) => {
    e.preventDefault();
    setPwdError(null);
    if (!oldPassword.trim() || newPassword.trim().length < 4) {
      setPwdError(
        isRw
          ? 'Ijambo ry’ibanga rishya rigomba kugira byibuze inyuguti 4.'
          : 'New password must be at least 4 characters.'
      );
      return;
    }
    if (newPassword !== confirmPassword) {
      setPwdError(
        isRw ? 'Amagambo y’ibanga mashya ntabwo ahura.' : 'New passwords do not match.'
      );
      return;
    }

    setPwdSaving(true);
    try {
      const headers: Record<string, string> = { 'Content-Type': 'application/json' };
      if (userToken) {
        headers['Authorization'] = `Bearer ${userToken}`;
        headers['x-user-token'] = userToken;
      }
      const res = await fetch('/api/user/change-password', {
        method: 'POST',
        headers,
        body: JSON.stringify({
          userId: user.id,
          currentPassword: oldPassword,
          oldPassword,
          newPassword,
        }),
      });
      const isJson = (res.headers.get('content-type') || '').toLowerCase().includes('application/json');
      if (isJson) {
        const data = await res.json().catch(() => ({}));
        if (!res.ok) {
          setPwdError(
            data?.error || (isRw ? 'Ntibyakunze guhindura ijambo ry’ibanga.' : 'Password update failed.')
          );
          return;
        }
        setActiveModal(null);
        setOldPassword('');
        setNewPassword('');
        setConfirmPassword('');
        showToast(
          isRw ? 'Ijambo ry’ibanga ryahinduwe neza!' : 'Password updated successfully!'
        );
        return;
      }
      throw new Error('STATIC_HOST_FALLBACK');
    } catch {
      try {
        const currentStored = JSON.parse(localStorage.getItem('tv_user') || 'null');
        const expectedPwd = currentStored?.password || user.password;
        if (expectedPwd && expectedPwd !== oldPassword.trim()) {
          setPwdError(
            isRw ? 'Ijambo ry’ibanga rya kera ntabwo ari ryo.' : 'Current password is incorrect.'
          );
          return;
        }
        const nextPwd = newPassword.trim();
        if (currentStored && currentStored.id === user.id) {
          localStorage.setItem('tv_user', JSON.stringify({ ...currentStored, password: nextPwd }));
        }
        const allStored = JSON.parse(localStorage.getItem('tv_all_users') || '[]');
        if (Array.isArray(allStored)) {
          localStorage.setItem(
            'tv_all_users',
            JSON.stringify(
              allStored.map((u: UserAccount) =>
                u.id === user.id || u.phone === user.phone ? { ...u, password: nextPwd } : u
              )
            )
          );
        }
        for (const storageKey of ['walmart_saved_accounts_v1']) {
          const savedRaw = JSON.parse(localStorage.getItem(storageKey) || '[]');
          if (Array.isArray(savedRaw)) {
            localStorage.setItem(
              storageKey,
              JSON.stringify(
                savedRaw.map((acc: { phone?: string; password?: string; userSnapshot?: UserAccount }) =>
                  acc.phone === user.phone
                    ? {
                        ...acc,
                        password: nextPwd,
                        userSnapshot: acc.userSnapshot
                          ? { ...acc.userSnapshot, password: nextPwd }
                          : acc.userSnapshot,
                      }
                    : acc
                )
              )
            );
          }
        }
        setActiveModal(null);
        setOldPassword('');
        setNewPassword('');
        setConfirmPassword('');
        showToast(
          isRw ? 'Ijambo ry’ibanga ryahinduwe neza!' : 'Password updated successfully!'
        );
      } catch {
        setPwdError(isRw ? 'Ikibazo cya interineti.' : 'Network error. Please retry.');
      }
    } finally {
      setPwdSaving(false);
    }
  };

  const renderStatusMeta = (status: 'pending' | 'approved' | 'rejected') => {
    if (status === 'approved') {
      return (
        <span className="inline-flex items-center gap-1 px-3 py-1 rounded-full bg-[#16a34a] text-white text-xs font-black">
          <CheckCircle2 className="w-3.5 h-3.5 text-white" />
          <span>Approved</span>
        </span>
      );
    }
    if (status === 'rejected') {
      return (
        <span className="inline-flex items-center gap-1 px-3 py-1 rounded-full bg-rose-50 border border-rose-200 text-rose-700 text-xs font-black">
          <XCircle className="w-3.5 h-3.5" />
          <span>Rejected</span>
        </span>
      );
    }
    return (
      <span className="inline-flex items-center gap-1 px-3 py-1 rounded-full bg-[#f0fdf4] border border-[#bbf7d0] text-[#15803d] text-xs font-black">
        <Clock className="w-3.5 h-3.5" />
        <span>Pending</span>
      </span>
    );
  };

  type QuickActionItem = {
    key: string;
    label: string;
    icon: React.FC<{ className?: string }>;
    tileBg: string;
    iconColor: string;
    onClick?: () => void;
    href?: string;
  };

  const quickActions: QuickActionItem[] = [
    {
      key: 'deposit',
      label: isRw ? 'Kubitsa' : 'Deposit',
      icon: Wallet,
      tileBg: 'bg-amber-50 border-amber-200/80',
      iconColor: 'text-amber-600',
      onClick: onOpenDeposit,
    },
    {
      key: 'withdraw',
      label: isRw ? 'Kubikuza' : 'Withdraw',
      icon: Banknote,
      tileBg: 'bg-rose-50 border-rose-200/80',
      iconColor: 'text-rose-600',
      onClick: onOpenWithdraw,
    },
    {
      key: 'products',
      label: isRw ? 'Ibicuruzwa' : 'Products',
      icon: ShoppingBag,
      tileBg: 'bg-[#f0fdf4] border-[#bbf7d0]',
      iconColor: 'text-[#16a34a]',
      onClick: () => (onNavigate ? onNavigate('products') : onNavigateToProducts?.()),
    },
    {
      key: 'billing',
      label: isRw ? 'Billing' : 'Billing',
      icon: ReceiptText,
      tileBg: 'bg-[#f0fdf4] border-[#bbf7d0]',
      iconColor: 'text-[#15803d]',
      onClick: () => onNavigate?.('billing'),
    },
    {
      key: 'my_store',
      label: isRw ? 'Iduka Ryanjye' : 'My Store',
      icon: Store,
      tileBg: 'bg-[#f0fdf4] border-[#bbf7d0]',
      iconColor: 'text-[#16a34a]',
      onClick: () => (onNavigate ? onNavigate('tasks') : onNavigateToTasks?.()),
    },
    {
      key: 'network',
      label: isRw ? 'Network' : 'Network',
      icon: UserPlus,
      tileBg: 'bg-emerald-50 border-emerald-200',
      iconColor: 'text-emerald-700',
      onClick: () => onNavigate?.('team'),
    },
    {
      key: 'my_team',
      label: isRw ? 'Itsinda' : 'My Team',
      icon: Users,
      tileBg: 'bg-[#f0fdf4] border-[#bbf7d0]',
      iconColor: 'text-[#15803d]',
      onClick: () => onNavigate?.('team'),
    },
    {
      key: 'earnings',
      label: isRw ? 'Inyungu' : 'Earnings',
      icon: TrendingUp,
      tileBg: 'bg-[#f0fdf4] border-[#bbf7d0]',
      iconColor: 'text-[#16a34a]',
      onClick: () => {
        setRecordTypeFilter('other');
        setRecordFilter('all');
        setActiveModal('account_records');
      },
    },
    {
      key: 'bonuses',
      label: isRw ? 'Impano' : 'Bonuses',
      icon: Gift,
      tileBg: 'bg-[#f0fdf4] border-[#bbf7d0]',
      iconColor: 'text-[#15803d]',
      onClick: () => onOpenGiftCode && onOpenGiftCode(),
    },
    {
      key: 'wheel',
      label: isRw ? `Wheel (${freeSpins})` : `Wheel (${freeSpins})`,
      icon: RotateCw,
      tileBg: 'bg-amber-50 border-amber-200',
      iconColor: 'text-amber-600',
      onClick: () => onOpenLuckyWheel && onOpenLuckyWheel(),
    },
    {
      key: 'checkin',
      label: isRw ? 'Buri Munsi' : 'Check-in',
      icon: CalendarCheck,
      tileBg: 'bg-[#f0fdf4] border-[#bbf7d0]',
      iconColor: 'text-[#16a34a]',
      onClick: () => {
        if (onOpenCheckIn) {
          onOpenCheckIn();
        } else if (onDailyCheckIn) {
          void onDailyCheckIn();
        }
      },
    },
    {
      key: 'install_app',
      label: isRw ? 'Kuramo App' : 'Install App',
      icon: Download,
      tileBg: 'bg-slate-100 border-slate-200',
      iconColor: 'text-slate-700',
      onClick: () => setActiveModal('download_app'),
    },
    {
      key: 'tg_group',
      label: 'Telegram Group',
      icon: Send,
      tileBg: 'bg-[#f0fdf4] border-[#bbf7d0]',
      iconColor: 'text-[#16a34a]',
      href: telegramGroup || 'https://t.me/walmart_group_chat',
    },
    {
      key: 'whatsapp',
      label: isRw ? 'Ubufasha' : 'Support Desk',
      icon: MessageCircle,
      tileBg: 'bg-[#f0fdf4] border-[#bbf7d0]',
      iconColor: 'text-[#15803d]',
      onClick: onOpenSupport,
    },
    {
      key: 'tg_channel',
      label: 'Telegram',
      icon: Radio,
      tileBg: 'bg-[#f0fdf4] border-[#bbf7d0]',
      iconColor: 'text-[#16a34a]',
      href: telegramChannel || 'https://t.me/walmart_channel',
    },
    {
      key: 'bind_momo',
      label: isRw ? 'Konti MoMo' : 'Bind MoMo',
      icon: CreditCard,
      tileBg: 'bg-[#f0fdf4] border-[#bbf7d0]',
      iconColor: 'text-[#16a34a]',
      onClick: () => {
        setPayoutMethod(user.payoutMethod || 'mtn');
        setPayoutPhone(user.payoutPhone || user.phone || '');
        setPayoutName(user.payoutName || '');
        setPayoutError(null);
        setActiveModal('bank_mgmt');
      },
    },
    {
      key: 'change_pwd',
      label: isRw ? 'Hindura Pwd' : 'Password',
      icon: Lock,
      tileBg: 'bg-slate-100 border-slate-200',
      iconColor: 'text-slate-700',
      onClick: () => {
        setOldPassword('');
        setNewPassword('');
        setConfirmPassword('');
        setPwdError(null);
        setActiveModal('change_pwd');
      },
    },
    {
      key: 'about',
      label: isRw ? 'Ibyerekeye' : 'About & Rules',
      icon: Info,
      tileBg: 'bg-[#f0fdf4] border-[#bbf7d0]',
      iconColor: 'text-[#15803d]',
      onClick: () => setActiveModal('rules'),
    },
    {
      key: 'logout',
      label: isRw ? 'Sohoka' : 'Log out',
      icon: Power,
      tileBg: 'bg-rose-50 border-rose-200',
      iconColor: 'text-rose-600',
      onClick: onLogout,
    },
  ];

  return (
    <div className="min-h-screen bg-[#f4f9f5] pb-28 max-w-md md:max-w-4xl mx-auto">
      <MemberTopBar
        language={language}
        isAdmin={isAdminAccount}
        onCardAction={() => onNavigate?.('billing')}
        onNavigate={onNavigate}
        onOpenDeposit={onOpenDeposit}
        onOpenWithdraw={onOpenWithdraw}
        onOpenAbout={onOpenAbout}
        onOpenSupport={onOpenSupport}
        onOpenRecords={() => {
          setRecordTypeFilter('all');
          setRecordFilter('all');
          setActiveModal('account_records');
        }}
        onToggleLanguage={onToggleLanguage}
        onOpenAdmin={onOpenAdmin}
        onOpenDownloadApp={() => setActiveModal('download_app')}
        onLogout={onLogout}
      />

      {toastMsg && (
        <div className="fixed top-12 left-1/2 -translate-x-1/2 z-50 bg-gradient-to-r from-[#16a34a] to-[#15803d] text-white text-[15px] font-black px-5 py-3.5 rounded-full shadow-xl flex items-center gap-2">
          <CheckCircle2 className="w-5 h-5 text-white shrink-0" />
          <span>{toastMsg}</span>
        </div>
      )}

      {/* Wallet | Me Segmented Toggle */}
      <div className="px-4 pt-3.5">
        <div className="bg-[#15803d] p-1.5 rounded-2xl grid grid-cols-2 gap-1.5 shadow-sm">
          <button
            type="button"
            onClick={() => onNavigate?.('billing')}
            className="min-h-[48px] rounded-xl text-white/95 hover:text-white font-display text-[17px] font-black flex items-center justify-center gap-2 cursor-pointer transition-colors"
          >
            <Wallet className="w-4.5 h-4.5 text-[#bbf7d0]" />
            <span>Wallet</span>
          </button>
          <button
            type="button"
            onClick={() => onNavigate?.('profile')}
            className="min-h-[48px] rounded-xl bg-white text-[#15803d] font-display text-[17px] font-black shadow-xs flex items-center justify-center gap-2 cursor-pointer"
          >
            <span>Me</span>
          </button>
        </div>
      </div>

      {/* 2-Column Summary Banner (My Products | My Income) */}
      <div className="px-4 pt-3.5">
        <div className="rounded-3xl bg-gradient-to-r from-[#15803d] via-[#16a34a] to-[#22c55e] text-white grid grid-cols-2 shadow-md overflow-hidden">
          <button
            type="button"
            onClick={() => onNavigate?.('tasks')}
            className="p-4.5 text-center border-r border-white/20 hover:bg-white/5 transition-colors cursor-pointer"
          >
            <div className="flex items-center justify-center gap-1.5 text-[13px] font-black text-white/90 uppercase tracking-wide">
              <Store className="w-4 h-4" />
              <span>{isRw ? 'Ibicuruzwa Byanjye' : 'My Products'}</span>
            </div>
            <span className="font-mono text-[28px] font-black block mt-1 tabular-nums">
              {activeProductsCount}
            </span>
          </button>
          <button
            type="button"
            onClick={() => onNavigate?.('billing')}
            className="p-4.5 text-center hover:bg-white/5 transition-colors cursor-pointer"
          >
            <div className="flex items-center justify-center gap-1.5 text-[13px] font-black text-white/90 uppercase tracking-wide">
              <Wallet className="w-4 h-4" />
              <span>{isRw ? 'Inyungu Yanjye' : 'My Income'}</span>
            </div>
            <span className="font-mono text-[24px] md:text-[28px] font-black block mt-1 tabular-nums">
              RWF {user.totalIncome.toLocaleString()}
            </span>
          </button>
        </div>
      </div>

      {/* Member Info & Balance Strip */}
      <div className="px-4 pt-3.5">
        <div className="bg-white rounded-3xl border border-[#d1e7d8] px-4.5 py-3.5 flex items-center justify-between gap-2 shadow-2xs">
          <div>
            <span className="font-mono text-[17px] font-black text-[#0f172a] block">
              {user.phone} · <span className="text-[#16a34a]">VIP{user.vipLevel}</span>
            </span>
            <span className="text-[14px] font-bold text-[#475569]">
              {isRw ? 'Amafaranga ufite:' : 'Wallet balance:'}{' '}
              <strong className="font-mono text-[15.5px] font-black text-[#16a34a]">
                RWF {user.balance.toLocaleString()}
              </strong>
            </span>
          </div>
          <div className="flex items-center gap-2 shrink-0">
            {isAdminAccount && (
              <button
                type="button"
                onClick={onOpenAdmin}
                className="px-4 py-2.5 rounded-full bg-[#16a34a] hover:bg-[#15803d] text-white text-[13px] font-black flex items-center gap-1.5 cursor-pointer"
              >
                <Shield className="w-4 h-4" />
                <span>Admin</span>
              </button>
            )}
            <button
              type="button"
              onClick={onOpenSupport}
              aria-label="Customer Service"
              className="w-10 h-10 rounded-full bg-[#f0fdf4] border border-[#bbf7d0] text-[#16a34a] flex items-center justify-center cursor-pointer"
            >
              <Headphones className="w-5 h-5" />
            </button>
          </div>
        </div>
      </div>

      {/* Clean Unique Walmart Mine Showcase Photo */}
      <div className="px-4 pt-3.5">
        <div className="rounded-3xl overflow-hidden border border-[#d1e7d8] bg-white shadow-sm">
          <div className="w-full aspect-[16/9] overflow-hidden bg-[#f0fdf4]">
            <img
              src={walmartMineLounge}
              alt="Walmart Member Hub"
              referrerPolicy="no-referrer"
              loading="eager"
              decoding="async"
              className="w-full h-full object-cover object-center"
            />
          </div>
          <div className="px-4 py-3 bg-white border-t border-[#d1e7d8] flex items-center justify-between gap-2">
            <span className="text-[13px] font-black uppercase tracking-[0.14em] text-[#16a34a]">
              WALMART · MEMBER HUB
            </span>
            <span className="text-[13px] font-extrabold text-[#15803d] truncate">
              {isRw ? 'Konti ya Walmart' : 'Green Retail & Delivery Hub'}
            </span>
          </div>
        </div>
      </div>

      {/* Clean White Quick Actions Grid ("SHORTCUTS") */}
      <div className="px-4 pt-3.5">
        <div className="bg-white rounded-3xl border border-[#d1e7d8] p-4.5 shadow-sm space-y-4">
          <div className="flex items-center justify-between px-1">
            <h2 className="font-display text-[19px] font-black text-[#0f172a]">
              {isRw ? 'Ibikorwa Byihuse' : 'Quick Actions'}
            </h2>
            <span className="text-[11.5px] font-black tracking-[0.18em] text-[#16a34a] uppercase">
              SHORTCUTS
            </span>
          </div>

          <div className="grid grid-cols-3 md:grid-cols-5 gap-y-4 gap-x-2 text-center">
            {quickActions.map((item) => {
              const Icon = item.icon;
              if (item.href) {
                return (
                  <a
                    key={item.key}
                    href={item.href}
                    target="_blank"
                    rel="noreferrer"
                    className="flex flex-col items-center justify-start gap-2 py-1 active:scale-95 transition-transform"
                  >
                    <div
                      className={`w-13 h-13 rounded-2xl border ${item.tileBg} flex items-center justify-center shadow-2xs`}
                    >
                      <Icon className={`w-5.5 h-5.5 ${item.iconColor} stroke-[2.2]`} />
                    </div>
                    <span className="text-[13px] font-black text-[#0f172a] leading-tight px-0.5">
                      {item.label}
                    </span>
                  </a>
                );
              }
              return (
                <button
                  key={item.key}
                  type="button"
                  onClick={item.onClick}
                  className="flex flex-col items-center justify-start gap-2 py-1 cursor-pointer active:scale-95 transition-transform"
                >
                  <div
                    className={`w-13 h-13 rounded-2xl border ${item.tileBg} flex items-center justify-center shadow-2xs`}
                  >
                    <Icon className={`w-5.5 h-5.5 ${item.iconColor} stroke-[2.2]`} />
                  </div>
                  <span className="text-[13px] font-black text-[#0f172a] leading-tight px-0.5">
                    {item.label}
                  </span>
                </button>
              );
            })}
          </div>
        </div>
      </div>

      {/* Bottom About Us & Support Strip */}
      <div className="px-4 mt-4">
        <button
          type="button"
          onClick={onOpenAbout}
          className="w-full py-4 px-5 rounded-3xl bg-white border border-[#d1e7d8] flex items-center justify-between text-[#15803d] hover:bg-[#f0fdf4] cursor-pointer"
        >
          <span className="text-[15.5px] font-black flex items-center gap-2.5">
            <FileCheck2 className="w-5 h-5 text-[#16a34a]" />
            <span>{isRw ? 'Ibyerekeye Walmart & Amategeko' : 'About Walmart & Official Rules'}</span>
          </span>
          <ChevronRight className="w-5 h-5 text-[#16a34a]" />
        </button>
      </div>

      {/* MODAL: Account Records */}
      {activeModal === 'account_records' && (
        <div className="fixed inset-0 z-50 bg-slate-900/65 backdrop-blur-xs flex items-end sm:items-center justify-center p-0 sm:p-4 animate-in fade-in">
          <div className="w-full max-w-md bg-white rounded-t-3xl sm:rounded-3xl max-h-[85vh] flex flex-col overflow-hidden shadow-2xl border-t-4 sm:border-2 border-[#16a34a]">
            <div className="p-4.5 border-b border-[#d1e7d8] flex items-center justify-between bg-gradient-to-r from-[#16a34a] to-[#15803d] text-white">
              <h3 className="font-display font-black text-[20px]">
                {isRw ? 'Ibyakozwe (Record)' : 'Account Record'}
              </h3>
              <button
                type="button"
                onClick={() => setActiveModal(null)}
                className="w-9 h-9 rounded-full flex items-center justify-center text-white hover:bg-white/15 cursor-pointer"
              >
                <X className="w-5 h-5" />
              </button>
            </div>

            <div className="px-4 pt-3 space-y-2">
              <div className="flex items-center gap-1 p-1 bg-[#f4f9f5] border border-[#d1e7d8] rounded-xl">
                {(
                  [
                    { key: 'all', label: isRw ? 'Byose' : 'All' },
                    { key: 'deposit', label: `Deposit (${depositRecords.length})` },
                    { key: 'withdraw', label: `Withdraw (${withdrawRecords.length})` },
                    { key: 'other', label: isRw ? 'Inyungu' : 'Earnings' },
                  ] as const
                ).map((tab) => (
                  <button
                    key={tab.key}
                    type="button"
                    onClick={() => setRecordTypeFilter(tab.key)}
                    className={`flex-1 py-2.5 px-1 rounded-lg text-[12.5px] font-black transition-colors cursor-pointer ${
                      recordTypeFilter === tab.key
                        ? 'bg-[#16a34a] text-white'
                        : 'text-[#475569]'
                    }`}
                  >
                    {tab.label}
                  </button>
                ))}
              </div>

              <div className="flex items-center gap-1 p-1 bg-[#f4f9f5] border border-[#d1e7d8] rounded-xl">
                {(
                  [
                    { key: 'all', label: isRw ? 'Byose' : 'All' },
                    { key: 'pending', label: 'Pending' },
                    { key: 'approved', label: 'Approved' },
                    { key: 'rejected', label: 'Rejected' },
                  ] as const
                ).map((tab) => (
                  <button
                    key={tab.key}
                    type="button"
                    onClick={() => setRecordFilter(tab.key)}
                    className={`flex-1 py-2 px-1 rounded-lg text-[12.5px] font-black transition-colors cursor-pointer ${
                      recordFilter === tab.key
                        ? 'bg-white text-[#15803d] shadow-2xs border border-[#bbf7d0]'
                        : 'text-[#475569]'
                    }`}
                  >
                    {tab.label}
                  </button>
                ))}
              </div>
            </div>

            <div className="p-4 overflow-y-auto space-y-2.5 flex-1">
              {(() => {
                const visibleItems = allAccountRecords.filter(
                  (item) =>
                    (recordTypeFilter === 'all' || item.kind === recordTypeFilter) &&
                    (recordFilter === 'all' || item.status === recordFilter)
                );
                if (visibleItems.length === 0) {
                  return (
                    <div className="py-6 text-center space-y-3">
                      <div className="rounded-2xl overflow-hidden border border-[#d1e7d8] bg-[#f0fdf4] aspect-[16/8.5] max-w-xs mx-auto">
                        <img
                          src={walmartRedemptionCard}
                          alt="Walmart Account Ledger"
                          referrerPolicy="no-referrer"
                          className="w-full h-full object-cover object-center"
                        />
                      </div>
                      <p className="text-[#64748b] text-[16px] font-extrabold">
                        {isRw ? 'Nta byakozwe biri muri iki cyiciro.' : 'No records found.'}
                      </p>
                    </div>
                  );
                }
                return visibleItems.map((item) => (
                  <div
                    key={`${item.kind}-${item.id}`}
                    className="p-3.5 rounded-2xl border border-[#d1e7d8] bg-white space-y-2"
                  >
                    <div className="flex items-center justify-between gap-2">
                      <span className="text-[15px] font-black text-[#0f172a] truncate">
                        {item.title}
                      </span>
                      <span
                        className={`font-mono text-[17px] font-black shrink-0 tabular-nums ${
                          item.kind === 'withdraw' ? 'text-[#0f172a]' : 'text-[#16a34a]'
                        }`}
                      >
                        {item.kind === 'withdraw'
                          ? `-${Math.abs(item.amount).toLocaleString()}`
                          : `+${item.amount.toLocaleString()}`}{' '}
                        RWF
                      </span>
                    </div>
                    <div className="flex items-center justify-between gap-2">
                      {renderStatusMeta(item.status)}
                      <span className="text-xs font-mono font-semibold text-[#64748b]">
                        {item.reviewedAt || item.timestamp}
                      </span>
                    </div>
                  </div>
                ));
              })()}
            </div>
          </div>
        </div>
      )}

      {/* MODAL: Regulation */}
      {activeModal === 'rules' && (
        <div className="fixed inset-0 z-50 bg-slate-900/65 backdrop-blur-xs flex items-end sm:items-center justify-center p-0 sm:p-4 animate-in fade-in">
          <div className="w-full max-w-md bg-white rounded-t-3xl sm:rounded-3xl max-h-[85vh] flex flex-col overflow-hidden shadow-2xl border-t-4 sm:border-2 border-[#16a34a]">
            <div className="p-4.5 border-b border-[#d1e7d8] flex items-center justify-between bg-gradient-to-r from-[#16a34a] to-[#15803d] text-white">
              <h3 className="font-display font-black text-[20px]">
                {isRw ? 'Amategeko ya Walmart' : 'Walmart Regulation'}
              </h3>
              <button
                type="button"
                onClick={() => setActiveModal(null)}
                className="w-9 h-9 rounded-full flex items-center justify-center text-white hover:bg-white/15 cursor-pointer"
              >
                <X className="w-5 h-5" />
              </button>
            </div>
            <div className="p-5 overflow-y-auto space-y-3.5 text-[16px] font-semibold text-[#334155] leading-relaxed">
              <div className="rounded-2xl overflow-hidden border border-[#d1e7d8] bg-[#f0fdf4] aspect-[16/9]">
                <img
                  src={walmartWelcomeArrival}
                  alt="Walmart VIP Member Privileges"
                  referrerPolicy="no-referrer"
                  className="w-full h-full object-cover object-center"
                />
              </div>
              <p>
                <strong className="text-[#16a34a]">1. {isRw ? 'Gutangira & Kubitsa:' : 'Starter & Recharge:'}</strong>{' '}
                {isRw
                  ? 'Kubitsa bitangira kuri RWF 1,000. Walmart ikora ibijyanye n’ubucuruzi n’imodoka zitwara ibicuruzwa guhera kuri VIP1 (RWF 3,500 -> +500 RWF/munsi · iminsi 365) kugeza kuri VIP10 (iminsi 365).'
                  : 'Minimum deposit is RWF 1,000. Walmart smart supercenters & fulfillment units start from VIP1 (RWF 3,500 -> +500 RWF/day · 365 days) up to VIP10 (365-day cycles).'}
              </p>
              <p>
                <strong className="text-[#15803d]">2. {isRw ? 'Impano & Lucky Wheel:' : 'Bonuses & Lucky Wheel:'}</strong>{' '}
                {isRw
                  ? 'Impano yo kwiyandikisha ni RWF 1,750 + amahirwe 2 ya Lucky Wheel; Daily Check-in ni RWF 100 buri munsi.'
                  : 'Welcome bonus is RWF 1,750 plus 2 Lucky Wheel spins, and daily check-in bonus is RWF 100.'}
              </p>
              <p>
                <strong className="text-[#16a34a]">3. {isRw ? 'Inyungu ya buri munsi:' : 'Daily Return:'}</strong>{' '}
                {isRw
                  ? 'Inyungu ya buri munsi yinjira buri masaha 24 kandi ushobora kugura ibikorwa byinshi bya Walmart icyarimwe.'
                  : 'Daily returns credit automatically every 24 hours. Multiple Walmart store kiosks and delivery units can be owned simultaneously.'}
              </p>
              <p>
                <strong className="text-[#15803d]">4. {isRw ? 'Kubikuza & Itsinda:' : 'Withdrawals & Team:'}</strong>{' '}
                {isRw
                  ? 'Kubikuza bitangira kuri RWF 1,000 kugeza kuri 5,000,000 (ikiguzi 4%) 24/7. Komisiyo y’itsinda ni 29% (L1), 1% (L2), 1% (L3).'
                  : 'Minimum withdrawal RWF 1,000 up to RWF 5,000,000 (4% fee) 24/7. Team commission: 29% L1, 1% L2, 1% L3.'}
              </p>
            </div>
          </div>
        </div>
      )}

      {/* MODAL: Bind Bank Card */}
      {activeModal === 'bank_mgmt' && (
        <div className="fixed inset-0 z-50 bg-slate-900/65 backdrop-blur-xs flex items-end sm:items-center justify-center p-0 sm:p-4 animate-in fade-in">
          <div className="w-full max-w-md bg-white rounded-t-3xl sm:rounded-3xl max-h-[85vh] flex flex-col overflow-hidden shadow-2xl border-t-4 sm:border-2 border-[#16a34a]">
            <div className="p-4.5 border-b border-[#d1e7d8] flex items-center justify-between bg-gradient-to-r from-[#16a34a] to-[#15803d] text-white">
              <h3 className="font-display font-black text-[20px]">
                {isRw ? 'Konti ya MoMo (Bind MoMo)' : 'Bind MoMo Account'}
              </h3>
              <button
                type="button"
                onClick={() => setActiveModal(null)}
                className="w-9 h-9 rounded-full flex items-center justify-center text-white hover:bg-white/15 cursor-pointer"
              >
                <X className="w-5 h-5" />
              </button>
            </div>

            <form
              onSubmit={async (e) => {
                e.preventDefault();
                setPayoutError(null);
                let cleanPhone = payoutPhone.trim().replace(/[\s\-()]+/g, '');
                if (cleanPhone.startsWith('+250')) cleanPhone = '0' + cleanPhone.slice(4);
                else if (cleanPhone.startsWith('250') && cleanPhone.length >= 12)
                  cleanPhone = '0' + cleanPhone.slice(3);
                else if (cleanPhone.length === 9 && cleanPhone.startsWith('7'))
                  cleanPhone = '0' + cleanPhone;

                if (!/^07[2389]\d{7}$/.test(cleanPhone)) {
                  setPayoutError(
                    isRw
                      ? 'Shyiramo numero ya MoMo / Airtel nyayo (078XXXXXXX).'
                      : 'Please enter a valid 10-digit Mobile Money number.'
                  );
                  return;
                }
                if (payoutName.trim().length < 2) {
                  setPayoutError(
                    isRw ? 'Shyiramo amazina ya nyir’iyi numero.' : 'Please enter holder name.'
                  );
                  return;
                }
                setPayoutSaving(true);
                const ok = onSavePayoutAccount
                  ? await onSavePayoutAccount(payoutMethod, cleanPhone, payoutName.trim())
                  : true;
                setPayoutSaving(false);
                if (ok) {
                  setActiveModal(null);
                  showToast(
                    isRw
                      ? `Konti yawe (${cleanPhone}) yabitswe neza!`
                      : `MoMo account (${cleanPhone}) bound successfully!`
                  );
                } else {
                  setPayoutError(isRw ? 'Ntibyakunze kubika konti.' : 'Failed to save account.');
                }
              }}
              className="p-5 overflow-y-auto space-y-4"
            >
              <div className="grid grid-cols-2 gap-2.5">
                <button
                  type="button"
                  onClick={() => setPayoutMethod('mtn')}
                  className={`py-3.5 rounded-xl border-2 text-[14.5px] font-black cursor-pointer ${
                    payoutMethod === 'mtn'
                      ? 'border-[#16a34a] bg-[#16a34a] text-white'
                      : 'border-[#d1e7d8] bg-white text-[#334155]'
                  }`}
                >
                  MTN MoMo (078/079)
                </button>
                <button
                  type="button"
                  onClick={() => setPayoutMethod('airtel')}
                  className={`py-3.5 rounded-xl border-2 text-[14.5px] font-black cursor-pointer ${
                    payoutMethod === 'airtel'
                      ? 'border-[#15803d] bg-[#15803d] text-white'
                      : 'border-[#d1e7d8] bg-white text-[#334155]'
                  }`}
                >
                  Airtel Money (072/073)
                </button>
              </div>

              <div>
                <label className="block text-[15px] font-black text-[#0f172a] mb-1.5">
                  {isRw ? 'Numero yakiriraho amafaranga' : 'Receiving phone number'}
                </label>
                <input
                  type="tel"
                  value={payoutPhone}
                  onChange={(e) => setPayoutPhone(e.target.value)}
                  placeholder="078XXXXXXX"
                  className="w-full h-[54px] px-4 rounded-xl border-2 border-[#d1e7d8] text-[18px] font-mono font-extrabold text-[#0f172a] focus:outline-none focus:border-[#16a34a]"
                  required
                />
              </div>

              <div>
                <label className="block text-[15px] font-black text-[#0f172a] mb-1.5">
                  {isRw ? "Amazina ya nyir'iyi numero" : 'Account holder name'}
                </label>
                <input
                  type="text"
                  value={payoutName}
                  onChange={(e) => setPayoutName(e.target.value)}
                  placeholder={isRw ? 'Urugero: Jean Claude Mugabo' : 'e.g. Jean Claude Mugabo'}
                  className="w-full h-[54px] px-4 rounded-xl border-2 border-[#d1e7d8] text-[17px] font-extrabold text-[#0f172a] focus:outline-none focus:border-[#16a34a]"
                  required
                />
              </div>

              {payoutError && (
                <div className="p-3.5 bg-rose-50 border border-rose-200 rounded-xl text-rose-700 text-sm font-bold">
                  {payoutError}
                </div>
              )}

              <button
                type="submit"
                disabled={payoutSaving}
                className="w-full h-[54px] rounded-full bg-[#16a34a] hover:bg-[#15803d] text-white font-black text-[17px] cursor-pointer disabled:opacity-60 shadow-md"
              >
                {payoutSaving
                  ? isRw
                    ? 'Birabikwa...'
                    : 'Saving...'
                  : isRw
                    ? 'Bika Konti'
                    : 'Save Account'}
              </button>
            </form>
          </div>
        </div>
      )}

      {/* MODAL: Change Password */}
      {activeModal === 'change_pwd' && (
        <div className="fixed inset-0 z-50 bg-slate-900/65 backdrop-blur-xs flex items-end sm:items-center justify-center p-0 sm:p-4 animate-in fade-in">
          <div className="w-full max-w-md bg-white rounded-t-3xl sm:rounded-3xl overflow-hidden shadow-2xl border-t-4 sm:border-2 border-[#16a34a]">
            <div className="p-4.5 border-b border-[#d1e7d8] flex items-center justify-between bg-gradient-to-r from-[#16a34a] to-[#15803d] text-white">
              <h3 className="font-display font-black text-[20px]">
                {isRw ? 'Hindura Ijambo ry’Ibanga' : 'Change Password'}
              </h3>
              <button
                type="button"
                onClick={() => setActiveModal(null)}
                className="w-9 h-9 rounded-full flex items-center justify-center text-white hover:bg-white/15 cursor-pointer"
              >
                <X className="w-5 h-5" />
              </button>
            </div>

            <form onSubmit={handleChangePassword} className="p-5 space-y-4">
              <div>
                <label className="block text-[15px] font-black text-[#0f172a] mb-1.5">
                  {isRw ? 'Ijambo ry’ibanga risanzwe' : 'Current Password'}
                </label>
                <input
                  type="password"
                  value={oldPassword}
                  onChange={(e) => setOldPassword(e.target.value)}
                  className="w-full h-[54px] px-4 rounded-xl border-2 border-[#d1e7d8] text-[17px] font-extrabold text-[#0f172a] focus:outline-none focus:border-[#16a34a]"
                  required
                />
              </div>

              <div>
                <label className="block text-[15px] font-black text-[#0f172a] mb-1.5">
                  {isRw ? 'Ijambo ry’ibanga rishya' : 'New Password'}
                </label>
                <input
                  type="password"
                  value={newPassword}
                  onChange={(e) => setNewPassword(e.target.value)}
                  className="w-full h-[54px] px-4 rounded-xl border-2 border-[#d1e7d8] text-[17px] font-extrabold text-[#0f172a] focus:outline-none focus:border-[#16a34a]"
                  required
                />
              </div>

              <div>
                <label className="block text-[15px] font-black text-[#0f172a] mb-1.5">
                  {isRw ? 'Ongera wandike iryo jambo' : 'Confirm New Password'}
                </label>
                <input
                  type="password"
                  value={confirmPassword}
                  onChange={(e) => setConfirmPassword(e.target.value)}
                  className="w-full h-[54px] px-4 rounded-xl border-2 border-[#d1e7d8] text-[17px] font-extrabold text-[#0f172a] focus:outline-none focus:border-[#16a34a]"
                  required
                />
              </div>

              {pwdError && (
                <div className="p-3.5 bg-rose-50 border border-rose-200 rounded-xl text-rose-700 text-sm font-bold">
                  {pwdError}
                </div>
              )}

              <button
                type="submit"
                disabled={pwdSaving}
                className="w-full h-[54px] rounded-full bg-[#16a34a] hover:bg-[#15803d] text-white font-black text-[17px] cursor-pointer disabled:opacity-60 shadow-md"
              >
                {pwdSaving
                  ? isRw
                    ? 'Birabikwa...'
                    : 'Updating...'
                  : isRw
                    ? 'Emeza Guhindura'
                    : 'Update Password'}
              </button>
            </form>
          </div>
        </div>
      )}

      {/* MODAL: Download APP */}
      <DownloadAppModal
        isOpen={activeModal === 'download_app'}
        onClose={() => setActiveModal(null)}
      />
    </div>
  );
};
