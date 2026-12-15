import React, { useState, useEffect } from 'react';
import {
  ShieldCheck,
  ArrowDownToLine,
  ArrowUpFromLine,
  Users,
  Layers,
  Settings,
  Tag,
  CheckCircle2,
  XCircle,
  Clock,
  TrendingUp,
  Search,
  PlusCircle,
  Copy,
  Check,
  Trash2,
  Sparkles,
  Save,
  LogOut,
  Gift,
  RefreshCw,
  Database,
  Upload,
  AlertTriangle,
  Download,
  Zap,
  Activity,
  KeyRound,
  Send,
  Globe,
} from 'lucide-react';
import {
  UserAccount,
  RechargeRequest,
  WithdrawRequest,
  VIPProduct,
  AdminSettings,
  RedemptionCode,
  InvestmentRecord,
  Transaction,
  DatabaseBackupPayload,
  GatewayLogEntry,
  AutomationStats,
  Language,
} from '../types';

interface AdminPanelProps {
  adminUser: UserAccount;
  adminToken?: string | null;
  userToken?: string | null;
  allUsers: UserAccount[];
  investments?: InvestmentRecord[];
  transactions?: Transaction[];
  rechargeRequests: RechargeRequest[];
  withdrawRequests: WithdrawRequest[];
  products: VIPProduct[];
  adminSettings: AdminSettings;
  redemptionCodes: RedemptionCode[];
  gatewayLogs?: GatewayLogEntry[];
  automationStats?: AutomationStats | null;
  onAddRedemptionCode: (newCode: RedemptionCode) => void;
  onToggleRedemptionCode: (codeId: string) => void;
  onDeleteRedemptionCode: (codeId: string) => void;
  onApproveRecharge: (requestId: string) => void;
  onRejectRecharge: (requestId: string) => void;
  onApproveWithdraw: (requestId: string) => void;
  onRejectWithdraw: (requestId: string) => void;
  onPayWithdrawViaIntouch?: (
    requestId: string,
    provider?: 'intouch' | 'paypack'
  ) => Promise<{ ok?: boolean; outcome?: string; message?: string; error?: string }>;
  onManualCreditUser: (userId: string, amount: number) => void;
  onUpdateUserVip: (userId: string, newVip: number) => void;
  onToggleUserBan: (userId: string) => void;
  onUpdateSettings: (
    newSettings: Partial<AdminSettings> & {
      intouchPartnerPassword?: string;
      paypackClientSecret?: string;
      paypackWebhookSecret?: string;
    }
  ) => Promise<void> | void;
  onTestIntouch?: (
    provider?: 'intouch' | 'paypack'
  ) => Promise<{ ok: boolean; message?: string; error?: string }>;
  onSyncIntouch?: () => Promise<{ checked?: number; approved?: number; rejected?: number }>;
  onRunAutoProfits?: () => Promise<{ paidUsers?: number; totalPayouts?: number }>;
  onClearGatewayLogs?: () => Promise<void>;
  onUpdateProductDailyIncome: (productId: string, newDaily: number) => void;
  onRefreshAdmin?: () => Promise<void> | void;
  onImportBackupState?: (backup: DatabaseBackupPayload) => Promise<{ importedUsers: number } | void>;
  onClearAllRecords?: () => Promise<void> | void;
  onResetAllAccounts?: () => Promise<void> | void;
  onExitAdmin: () => void;
  onLogout: () => void;
  language: Language;
}

type AdminTab =
  | 'overview'
  | 'automation'
  | 'recharges'
  | 'withdrawals'
  | 'users'
  | 'vips'
  | 'giftcodes'
  | 'settings';

export const AdminPanel: React.FC<AdminPanelProps> = ({
  adminToken,
  userToken,
  allUsers,
  investments = [],
  transactions = [],
  rechargeRequests,
  withdrawRequests,
  products,
  adminSettings,
  redemptionCodes,
  gatewayLogs = [],
  automationStats = null,
  onAddRedemptionCode,
  onToggleRedemptionCode,
  onDeleteRedemptionCode,
  onApproveRecharge,
  onRejectRecharge,
  onApproveWithdraw,
  onRejectWithdraw,
  onPayWithdrawViaIntouch,
  onManualCreditUser,
  onUpdateUserVip,
  onToggleUserBan,
  onUpdateSettings,
  onTestIntouch,
  onSyncIntouch,
  onRunAutoProfits,
  onClearGatewayLogs,
  onUpdateProductDailyIncome,
  onRefreshAdmin,
  onImportBackupState,
  onClearAllRecords,
  onResetAllAccounts,
  onExitAdmin,
  onLogout,
  language,
}) => {
  const isRw = language === 'rw';
  const [adminTab, setAdminTab] = useState<AdminTab>('overview');
  const [rechargeFilter, setRechargeFilter] = useState<'all' | 'pending' | 'approved' | 'rejected'>('all');
  const [withdrawFilter, setWithdrawFilter] = useState<'all' | 'pending' | 'approved' | 'rejected'>('all');
  const [isRefreshing, setIsRefreshing] = useState<boolean>(false);
  const [backupStatus, setBackupStatus] = useState<string | null>(null);
  const [isBackupBusy, setIsBackupBusy] = useState<boolean>(false);
  const [confirmClearRecords, setConfirmClearRecords] = useState<boolean>(false);
  const [isClearingRecords, setIsClearingRecords] = useState<boolean>(false);
  const [clearRecordsMsg, setClearRecordsMsg] = useState<string | null>(null);
  const [confirmResetStep, setConfirmResetStep] = useState<boolean>(false);
  const [isResettingAccounts, setIsResettingAccounts] = useState<boolean>(false);
  const [resetSuccessMsg, setResetSuccessMsg] = useState<string | null>(null);

  // Gift Codes state
  const [newCodeName, setNewCodeName] = useState<string>('');
  const [newCodeAmount, setNewCodeAmount] = useState<string>('1750');
  const [newCodeMaxUses, setNewCodeMaxUses] = useState<string>('100');
  const [newCodeDescRw, setNewCodeDescRw] = useState<string>('');
  const [codeSuccessMsg, setCodeSuccessMsg] = useState<string | null>(null);
  const [copiedCodeId, setCopiedCodeId] = useState<string | null>(null);

  // Settings state (MTN & Airtel payment numbers)
  const [mtnNumberInput, setMtnNumberInput] = useState<string>(adminSettings.mtnNumber);
  const [airtelNumberInput, setAirtelNumberInput] = useState<string>(adminSettings.airtelNumber);
  const [broadcastInput, setBroadcastInput] = useState<string>(adminSettings.broadcastMessage);
  const [minDepositInput, setMinDepositInput] = useState<string>(adminSettings.minDeposit.toString());
  const [minWithdrawInput, setMinWithdrawInput] = useState<string>(adminSettings.minWithdrawal.toString());
  const [withdrawFeeInput, setWithdrawFeeInput] = useState<string>(
    String(adminSettings.withdrawalFeePercent ?? 4)
  );
  const [telegramGroupInput, setTelegramGroupInput] = useState<string>(
    adminSettings.telegramGroup || 'https://t.me/walmart_group_chat'
  );
  const [telegramChannelInput, setTelegramChannelInput] = useState<string>(
    adminSettings.telegramChannel || 'https://t.me/walmart_channel'
  );
  const [telegramSupportInput, setTelegramSupportInput] = useState<string>(
    adminSettings.telegramSupport || 'https://t.me/Walmart_support'
  );
  const [settingsSaved, setSettingsSaved] = useState<boolean>(false);

  // Paypack, IntouchPay & Automation Controls state
  const [gatewayModeInput, setGatewayModeInput] = useState<'manual' | 'intouch_auto' | 'paypack_auto'>(
    adminSettings.paymentGatewayMode === 'paypack_auto'
      ? 'paypack_auto'
      : adminSettings.paymentGatewayMode === 'intouch_auto'
        ? 'intouch_auto'
        : 'manual'
  );
  const [paypackClientIdInput, setPaypackClientIdInput] = useState<string>(
    adminSettings.paypackClientId || ''
  );
  const [paypackSecretInput, setPaypackSecretInput] = useState<string>('');
  const [paypackWebhookSecretInput, setPaypackWebhookSecretInput] = useState<string>('');
  const [intouchUserInput, setIntouchUserInput] = useState<string>(adminSettings.intouchUsername || '');
  const [intouchAccountInput, setIntouchAccountInput] = useState<string>(adminSettings.intouchAccountNo || '');
  const [intouchPassInput, setIntouchPassInput] = useState<string>('');
  const [intouchCallbackInput, setIntouchCallbackInput] = useState<string>(
    adminSettings.intouchCallbackUrl || ''
  );
  const [autoApproveInput, setAutoApproveInput] = useState<boolean>(
    adminSettings.autoApproveIntouchDeposits !== false
  );
  const [autoDisburseInput, setAutoDisburseInput] = useState<boolean>(
    Boolean(adminSettings.autoDisburseIntouchWithdrawals)
  );
  const [autoProfitInput, setAutoProfitInput] = useState<boolean>(
    adminSettings.autoDailyProfitEnabled !== false
  );
  const [pollSecondsInput, setPollSecondsInput] = useState<string>(
    String(adminSettings.autoPollPendingSeconds || 20)
  );
  const [isSavingAuto, setIsSavingAuto] = useState<boolean>(false);
  const [isTestingIntouch, setIsTestingIntouch] = useState<boolean>(false);
  const [isTestingPaypack, setIsTestingPaypack] = useState<boolean>(false);
  const [isSyncingIntouch, setIsSyncingIntouch] = useState<boolean>(false);
  const [isRunningProfits, setIsRunningProfits] = useState<boolean>(false);
  const [payingWithdrawId, setPayingWithdrawId] = useState<string | null>(null);
  const [withdrawActionFeedback, setWithdrawActionFeedback] = useState<{
    tone: 'success' | 'error';
    text: string;
  } | null>(null);
  const [intouchFeedback, setIntouchFeedback] = useState<{
    tone: 'success' | 'error' | 'info';
    text: string;
  } | null>(null);
  const [copiedWebhook, setCopiedWebhook] = useState<boolean>(false);
  const [copiedPaypackWebhook, setCopiedPaypackWebhook] = useState<boolean>(false);

  useEffect(() => {
    setGatewayModeInput(
      adminSettings.paymentGatewayMode === 'paypack_auto'
        ? 'paypack_auto'
        : adminSettings.paymentGatewayMode === 'intouch_auto'
          ? 'intouch_auto'
          : 'manual'
    );
    if (adminSettings.paypackClientId !== undefined) {
      setPaypackClientIdInput(adminSettings.paypackClientId);
    }
    if (adminSettings.intouchUsername !== undefined) {
      setIntouchUserInput(adminSettings.intouchUsername);
    }
    if (adminSettings.intouchAccountNo !== undefined) {
      setIntouchAccountInput(adminSettings.intouchAccountNo);
    }
    if (adminSettings.intouchCallbackUrl !== undefined) {
      setIntouchCallbackInput(adminSettings.intouchCallbackUrl);
    }
    setAutoApproveInput(adminSettings.autoApproveIntouchDeposits !== false);
    setAutoDisburseInput(Boolean(adminSettings.autoDisburseIntouchWithdrawals));
    setAutoProfitInput(adminSettings.autoDailyProfitEnabled !== false);
    setPollSecondsInput(String(adminSettings.autoPollPendingSeconds || 20));
  }, [
    adminSettings.paymentGatewayMode,
    adminSettings.paypackClientId,
    adminSettings.intouchUsername,
    adminSettings.intouchAccountNo,
    adminSettings.intouchCallbackUrl,
    adminSettings.autoApproveIntouchDeposits,
    adminSettings.autoDisburseIntouchWithdrawals,
    adminSettings.autoDailyProfitEnabled,
    adminSettings.autoPollPendingSeconds,
  ]);

  const [confirmClearTabRecords, setConfirmClearTabRecords] = useState<'recharges' | 'withdrawals' | null>(null);
  const [deleteCodeConfirmId, setDeleteCodeConfirmId] = useState<string | null>(null);
  const [vipDailyInputs, setVipDailyInputs] = useState<Record<string, string>>({});
  const [savedVipId, setSavedVipId] = useState<string | null>(null);

  // User search
  const [searchUser, setSearchUser] = useState<string>('');
  const [creditAmountInput, setCreditAmountInput] = useState<Record<string, string>>({});
  const [copiedZipLink, setCopiedZipLink] = useState<boolean>(false);

  const handleManualRefresh = async () => {
    if (!onRefreshAdmin) return;
    setIsRefreshing(true);
    try {
      await onRefreshAdmin();
    } finally {
      setTimeout(() => setIsRefreshing(false), 400);
    }
  };

  const handleDownloadBackupJson = async () => {
    setIsBackupBusy(true);
    setBackupStatus(null);
    try {
      let backupObj: DatabaseBackupPayload = {
        exportedAt: new Date().toISOString(),
        users: allUsers,
        investments,
        transactions,
        recharges: rechargeRequests,
        withdrawals: withdrawRequests,
        redemptionCodes,
        settings: adminSettings,
      };
      const headers: Record<string, string> = {};
      if (adminToken) headers['x-admin-token'] = adminToken;
      if (userToken) {
        headers['Authorization'] = `Bearer ${userToken}`;
        headers['x-user-token'] = userToken;
      }
      if (adminToken || userToken) {
        const res = await fetch('/api/admin/backup-json', { headers }).catch(() => null);
        if (res && res.ok) {
          backupObj = (await res.json()) as DatabaseBackupPayload;
        }
      }
      const blob = new Blob([JSON.stringify(backupObj, null, 2)], {
        type: 'application/json;charset=utf-8',
      });
      const url = URL.createObjectURL(blob);
      const a = document.createElement('a');
      a.href = url;
      a.download = `walmart-backup-${new Date().toISOString().split('T')[0]}.json`;
      document.body.appendChild(a);
      a.click();
      document.body.removeChild(a);
      URL.revokeObjectURL(url);
      setBackupStatus(
        isRw
          ? `Backup yabitswe neza (${backupObj.users.length} abakoresha, ${(backupObj.investments || []).length} VIPs)!`
          : `Downloaded backup (${backupObj.users.length} users, ${(backupObj.investments || []).length} VIPs)!`
      );
    } catch (err) {
      setBackupStatus(
        err instanceof Error
          ? err.message
          : isRw
            ? 'Ntibyakunze kubika backup.'
            : 'Failed to download backup.'
      );
    } finally {
      setIsBackupBusy(false);
    }
  };

  const handleRestoreBackupFile = async (e: React.ChangeEvent<HTMLInputElement>) => {
    const file = e.target.files?.[0];
    e.target.value = '';
    if (!file || !onImportBackupState) return;
    setIsBackupBusy(true);
    setBackupStatus(null);
    try {
      const text = await file.text();
      const parsed = JSON.parse(text) as DatabaseBackupPayload;
      if (!parsed || !Array.isArray(parsed.users)) {
        throw new Error(
          isRw ? 'Dosiye ya backup ntabwo yuzuye.' : 'Invalid backup JSON file format.'
        );
      }
      const imported = await onImportBackupState(parsed);
      setBackupStatus(
        isRw
          ? `Amakuru yagaruwe neza (${parsed.users.length} abakoresha, ${imported?.importedUsers ?? 0} bashya bongeweho)!`
          : `Restored from backup (${parsed.users.length} users, ${imported?.importedUsers ?? 0} added)!`
      );
    } catch (err) {
      setBackupStatus(
        err instanceof Error
          ? err.message
          : isRw
            ? 'Ntibyakunze kugarura dosiye ya backup.'
            : 'Backup restore failed.'
      );
    } finally {
      setIsBackupBusy(false);
    }
  };

  const pendingRecharges = rechargeRequests.filter((r) => r.status === 'pending');
  const approvedRecharges = rechargeRequests.filter((r) => r.status === 'approved');
  const rejectedRecharges = rechargeRequests.filter((r) => r.status === 'rejected');
  const visibleRecharges = (
    rechargeFilter === 'all'
      ? [...pendingRecharges, ...approvedRecharges, ...rejectedRecharges]
      : rechargeRequests.filter((r) => r.status === rechargeFilter)
  );

  const pendingWithdrawals = withdrawRequests.filter((w) => w.status === 'pending');
  const approvedWithdrawals = withdrawRequests.filter((w) => w.status === 'approved');
  const rejectedWithdrawals = withdrawRequests.filter((w) => w.status === 'rejected');
  const visibleWithdrawals = (
    withdrawFilter === 'all'
      ? [...pendingWithdrawals, ...approvedWithdrawals, ...rejectedWithdrawals]
      : withdrawRequests.filter((w) => w.status === withdrawFilter)
  );

  const totalRechargeVol = approvedRecharges.reduce((a, b) => a + b.amount, 0);
  const totalWithdrawVol = approvedWithdrawals.reduce((a, b) => a + b.amount, 0);

  const handleCreateCode = (e: React.FormEvent) => {
    e.preventDefault();
    const cleanCode = newCodeName.trim().toUpperCase();
    const parsedAmount = parseInt(newCodeAmount, 10);
    const parsedMaxUses = parseInt(newCodeMaxUses, 10);

    if (!cleanCode || isNaN(parsedAmount) || parsedAmount <= 0) return;

    const newCode: RedemptionCode = {
      id: `code-${Date.now()}`,
      code: cleanCode,
      amount: parsedAmount,
      maxUses: parsedMaxUses > 0 ? parsedMaxUses : undefined,
      usedCount: 0,
      isActive: true,
      descriptionRw: newCodeDescRw.trim() || "Kode y'impano y'ubuyobozi bwa Walmart",
      descriptionEn: 'Official Walmart gift code',
      createdAt: new Date().toISOString().split('T')[0],
    };

    onAddRedemptionCode(newCode);
    setCodeSuccessMsg(
      isRw ? `Kode "${cleanCode}" yashyizweho neza!` : `Code "${cleanCode}" created successfully!`
    );
    setNewCodeName('');
    setTimeout(() => setCodeSuccessMsg(null), 4000);
  };

  const handleGenerateRandomCode = () => {
    const chars = 'ABCDEFGHJKLMNPQRSTUVWXYZ23456789';
    let result = 'WALMART-';
    for (let i = 0; i < 6; i++) {
      result += chars.charAt(Math.floor(Math.random() * chars.length));
    }
    setNewCodeName(result);
  };

  const handleCopyCode = async (codeStr: string, id: string) => {
    try {
      await navigator.clipboard.writeText(codeStr);
    } catch {
      const textarea = document.createElement('textarea');
      textarea.value = codeStr;
      textarea.style.position = 'fixed';
      textarea.style.opacity = '0';
      document.body.appendChild(textarea);
      textarea.select();
      try {
        document.execCommand('copy');
      } catch {
        // ignore
      }
      document.body.removeChild(textarea);
    }
    setCopiedCodeId(id);
    setTimeout(() => setCopiedCodeId(null), 2000);
  };

  const handleSaveSettings = (e: React.FormEvent) => {
    e.preventDefault();
    const parsedFee = Number(withdrawFeeInput);
    onUpdateSettings({
      mtnNumber: mtnNumberInput.trim(),
      airtelNumber: airtelNumberInput.trim(),
      broadcastMessage: broadcastInput.trim(),
      minDeposit: parseInt(minDepositInput, 10) || 1000,
      minWithdrawal: parseInt(minWithdrawInput, 10) || 1000,
      withdrawalFeePercent: !Number.isNaN(parsedFee) ? Math.min(100, Math.max(0, parsedFee)) : 4,
      telegramGroup: telegramGroupInput.trim() || 'https://t.me/walmart_group_chat',
      telegramChannel: telegramChannelInput.trim() || 'https://t.me/walmart_channel',
      telegramSupport: telegramSupportInput.trim() || 'https://t.me/Walmart_support',
    });
    setSettingsSaved(true);
    setTimeout(() => setSettingsSaved(false), 3000);
  };

  const buildExportUrl = (type: 'full' | 'dist' | 'netlify' | 'github') => {
    const params = new URLSearchParams({ type });
    if (adminToken) params.set('adminToken', adminToken);
    if (userToken) params.set('token', userToken);
    return `/api/admin/export-zip?${params.toString()}`;
  };

  const handleDownloadExportZip = async (type: 'full' | 'dist' | 'netlify' | 'github', filename: string) => {
    const url = buildExportUrl(type);
    try {
      const res = await fetch(url);
      if (!res.ok) throw new Error('Download failed');
      const blob = await res.blob();
      const blobUrl = URL.createObjectURL(blob);
      const a = document.createElement('a');
      a.href = blobUrl;
      a.download = filename;
      document.body.appendChild(a);
      a.click();
      document.body.removeChild(a);
      window.setTimeout(() => URL.revokeObjectURL(blobUrl), 4000);
    } catch {
      const a = document.createElement('a');
      a.href = url;
      a.download = filename;
      document.body.appendChild(a);
      a.click();
      document.body.removeChild(a);
    }
  };

  const handleCopyExportLink = async (type: 'full' | 'dist' | 'netlify' | 'github') => {
    const fullUrl = `${window.location.origin}${buildExportUrl(type)}`;
    try {
      await navigator.clipboard.writeText(fullUrl);
    } catch {
      const textarea = document.createElement('textarea');
      textarea.value = fullUrl;
      textarea.style.position = 'fixed';
      textarea.style.opacity = '0';
      document.body.appendChild(textarea);
      textarea.focus();
      textarea.select();
      try {
        document.execCommand('copy');
      } catch {
        // ignore
      }
      document.body.removeChild(textarea);
    }
    setCopiedZipLink(true);
    setTimeout(() => setCopiedZipLink(false), 2500);
  };

  const filteredUsers = allUsers.filter((u) => {
    const q = searchUser.trim().toLowerCase();
    if (!q) return true;
    return (
      u.phone.toLowerCase().includes(q) ||
      (u.referralCode || '').toLowerCase().includes(q) ||
      (u.referredBy || '').toLowerCase().includes(q) ||
      (u.payoutPhone || '').toLowerCase().includes(q)
    );
  });

  return (
    <div className="min-h-screen bg-[#f1f7f4] text-[#0f172a] pb-20 font-['Plus_Jakarta_Sans',sans-serif] font-bold">
      {/* Top Header */}
      <header className="sticky top-0 z-40 bg-white/95 backdrop-blur-md border-b border-[#d1e7dd] px-4 py-3.5 shadow-sm">
        <div className="max-w-5xl mx-auto flex items-center justify-between">
          <div className="flex items-center gap-3">
            <div className="w-11 h-11 rounded-2xl bg-gradient-to-br from-[#059669] to-[#047857] text-white flex items-center justify-center font-black shadow-lg shadow-[#059669]/20 border border-[#a7f3d0]">
              <ShieldCheck className="w-6 h-6" />
            </div>
            <div>
              <h1 className="font-['Outfit'] font-black text-[#0f172a] text-lg sm:text-xl leading-tight">
                Walmart Admin Console
              </h1>
              <p className="text-xs font-extrabold text-[#059669]">
                {isRw ? "Ibiro Bikuru by'Ubuyobozi bwa Walmart" : 'Walmart Official Management Console'}
              </p>
            </div>
          </div>

          <div className="flex items-center gap-2">
            {onRefreshAdmin && (
              <button
                type="button"
                onClick={handleManualRefresh}
                className="px-3 py-2 rounded-xl bg-[#ecfdf5] hover:bg-[#d1fae5] text-[#059669] border border-[#a7f3d0] text-xs font-black flex items-center gap-1.5 transition-colors cursor-pointer"
                title={isRw ? 'Vugurura amakuru' : 'Refresh Live Data'}
              >
                <RefreshCw className={`w-4 h-4 ${isRefreshing ? 'animate-spin' : ''}`} />
                <span className="hidden sm:inline">{isRw ? 'Vugurura' : 'Refresh'}</span>
              </button>
            )}
            <button
              type="button"
              onClick={onExitAdmin}
              className="px-3.5 py-2 rounded-xl bg-gradient-to-r from-[#059669] to-[#047857] hover:from-[#047857] hover:to-[#065f46] text-white text-xs font-black uppercase tracking-wider shadow-md transition-colors cursor-pointer"
            >
              {isRw ? 'Subira muri App' : 'Exit to App'}
            </button>
            <button
              type="button"
              onClick={onLogout}
              className="p-2 rounded-xl bg-rose-50 text-rose-600 hover:bg-rose-100 border border-rose-200 transition-colors cursor-pointer"
              title="Logout"
            >
              <LogOut className="w-4 h-4" />
            </button>
          </div>
        </div>
      </header>

      {/* Main Container */}
      <main className="max-w-5xl mx-auto px-4 pt-5 space-y-5">
        {/* Navigation Tabs */}
        <div className="flex gap-2 overflow-x-auto pb-1 no-scrollbar">
          {[
            { id: 'overview' as AdminTab, label: isRw ? 'Inshamake' : 'Overview', icon: TrendingUp, badge: null as number | null },
            {
              id: 'automation' as AdminTab,
              label: 'Paypack & Intouch',
              icon: Zap,
              badge: gatewayLogs.length > 0 ? gatewayLogs.length : null,
            },
            {
              id: 'recharges' as AdminTab,
              label: isRw ? 'Kubitsa (Deposits)' : 'Deposits',
              icon: ArrowDownToLine,
              badge: pendingRecharges.length > 0 ? pendingRecharges.length : null,
            },
            {
              id: 'withdrawals' as AdminTab,
              label: isRw ? 'Kubikuza (Withdrawals)' : 'Withdrawals',
              icon: ArrowUpFromLine,
              badge: pendingWithdrawals.length > 0 ? pendingWithdrawals.length : null,
            },
            {
              id: 'users' as AdminTab,
              label: isRw ? 'Abakoresha' : 'Users',
              icon: Users,
              badge: allUsers.length,
            },
            { id: 'vips' as AdminTab, label: isRw ? 'VIPs Tasks' : 'VIP Tasks', icon: Layers, badge: null as number | null },
            {
              id: 'giftcodes' as AdminTab,
              label: isRw ? "Kode z'Impano" : 'Gift Codes',
              icon: Tag,
              badge: redemptionCodes.filter((c) => c.isActive).length > 0 ? redemptionCodes.filter((c) => c.isActive).length : null,
            },
            { id: 'settings' as AdminTab, label: isRw ? 'Ibyicaro & Numero' : 'Settings', icon: Settings, badge: null as number | null },
          ].map((tab) => {
            const Icon = tab.icon;
            const isActive = adminTab === tab.id;
            return (
              <button
                key={tab.id}
                type="button"
                onClick={() => {
                  setAdminTab(tab.id);
                  if (onRefreshAdmin && (tab.id === 'overview' || tab.id === 'automation' || tab.id === 'users' || tab.id === 'recharges' || tab.id === 'withdrawals')) {
                    void onRefreshAdmin();
                  }
                }}
                  className={`flex items-center gap-2 px-4 py-2.5 rounded-2xl text-sm font-black whitespace-nowrap transition-all cursor-pointer border ${
                    isActive
                      ? 'bg-gradient-to-r from-[#059669] to-[#047857] text-white border-[#059669] shadow-md shadow-[#059669]/20'
                      : 'bg-white text-[#334155] hover:bg-[#ecfdf5] hover:text-[#059669] border-[#d1e7dd]'
                  }`}
                >
                  <Icon className="w-4 h-4" />
                  <span>{tab.label}</span>
                  {tab.badge !== null && (
                    <span
                      className={`ml-1 px-2 py-0.5 rounded-full text-xs font-black ${
                        isActive ? 'bg-white text-[#059669]' : 'bg-[#047857] text-white'
                      }`}
                    >
                      {tab.badge}
                    </span>
                  )}
                </button>
              );
            })}
          </div>

          {/* TAB 1: OVERVIEW */}
          {adminTab === 'overview' && (
            <div className="space-y-4 animate-in fade-in duration-200">
              {/* Quick Metrics */}
              <div className="grid grid-cols-2 sm:grid-cols-4 gap-3.5">
                <div className="p-4 rounded-3xl bg-white border border-[#d1e7dd] shadow-sm space-y-1">
                  <span className="text-xs text-[#475569] uppercase font-black block">
                    {isRw ? 'Amafaranga Yinjiye (Deposits)' : 'Total Deposits'}
                  </span>
                  <span className="font-mono font-black text-xl text-[#059669] tabular-nums">
                    RWF {totalRechargeVol.toLocaleString()}
                  </span>
                </div>
                <div className="p-4 rounded-3xl bg-white border border-[#d1e7dd] shadow-sm space-y-1">
                  <span className="text-xs text-[#475569] uppercase font-black block">
                    {isRw ? 'Ayasohotse (Withdrawals)' : 'Total Withdrawals'}
                  </span>
                  <span className="font-mono font-black text-xl text-[#047857] tabular-nums">
                    RWF {totalWithdrawVol.toLocaleString()}
                  </span>
                </div>
                <button
                  type="button"
                  onClick={() => setAdminTab('users')}
                  className="p-4 rounded-3xl bg-white border border-[#d1e7dd] hover:border-[#059669] shadow-sm space-y-1 text-left cursor-pointer transition-colors"
                >
                  <span className="text-xs text-[#475569] uppercase font-black block">
                    {isRw ? 'Abanyamuryango Bose' : 'Total Registered'}
                  </span>
                  <span className="font-mono font-black text-xl text-[#047857] tabular-nums">
                    {allUsers.length} {isRw ? 'abantu' : 'users'}
                  </span>
                </button>
                <div className="p-4 rounded-3xl bg-white border border-[#d1e7dd] shadow-sm space-y-1">
                  <span className="text-xs text-[#475569] uppercase font-black block">
                    {isRw ? 'Kode Zikora Ubu' : 'Active Gift Codes'}
                  </span>
                  <span className="font-mono font-black text-xl text-[#059669] tabular-nums">
                    {redemptionCodes.filter((c) => c.isActive).length} {isRw ? 'kode' : 'codes'}
                  </span>
                </div>
              </div>

              {/* Active Payment Gateway Display Banner */}
              <div className="p-5 rounded-3xl bg-gradient-to-r from-[#059669] via-[#047857] to-[#065f46] text-white border border-[#a7f3d0] flex flex-col sm:flex-row sm:items-center justify-between gap-4 shadow-lg">
                <div>
                  <span className="text-xs font-black uppercase text-[#059669] bg-white px-3 py-1 rounded-full">
                    {isRw ? 'Numero za MoMo & Airtel Zikora Ubu' : 'Live Deposit Gateway Accounts'}
                  </span>
                  <div className="flex flex-wrap items-center gap-5 mt-3">
                    <div>
                      <span className="text-xs text-[#d1fae5] block font-extrabold">MTN MoMo:</span>
                      <span className="font-mono font-black text-lg text-white tabular-nums">
                        {adminSettings.mtnNumber}
                      </span>
                    </div>
                    <div className="w-px h-9 bg-white/30 hidden sm:block" />
                    <div>
                      <span className="text-xs text-[#d1fae5] block font-extrabold">Airtel Money:</span>
                      <span className="font-mono font-black text-lg text-white tabular-nums">
                        {adminSettings.airtelNumber}
                      </span>
                    </div>
                  </div>
                </div>

              <button
                type="button"
                onClick={() => setAdminTab('settings')}
                className="px-4 py-2 rounded-xl bg-white hover:bg-[#ecfdf5] text-[#059669] text-xs font-black self-start sm:self-center transition-colors cursor-pointer"
              >
                {isRw ? 'Hindura Numero' : 'Edit Numbers'}
              </button>
            </div>

            {/* Latest Registered Members Preview */}
            <div className="p-5 rounded-3xl bg-white border border-[#d1e7dd] shadow-sm space-y-3">
              <div className="flex items-center justify-between gap-2">
                <div className="flex items-center gap-2">
                  <Users className="w-5 h-5 text-[#059669]" />
                  <span className="text-sm font-black uppercase text-[#0f172a] tracking-wider">
                    {isRw ? 'Abiyandikishije Vuba' : 'Latest Registered Members'}
                  </span>
                </div>
                <button
                  type="button"
                  onClick={() => setAdminTab('users')}
                  className="text-xs font-black text-[#059669] hover:underline cursor-pointer"
                >
                  {isRw ? `Reba Bose (${allUsers.length})` : `View All (${allUsers.length})`}
                </button>
              </div>
              <div className="space-y-2">
                {allUsers.slice(0, 5).map((u) => (
                  <div
                    key={u.id}
                    className="flex items-center justify-between gap-2 p-3 rounded-2xl bg-[#f1f7f4] border border-[#d1e7dd]"
                  >
                    <div className="min-w-0">
                      <div className="flex items-center gap-2 flex-wrap">
                        <span className="font-mono font-black text-sm text-[#0f172a]">{u.phone}</span>
                        <span className="text-[11px] font-black px-2 py-0.5 rounded-full bg-[#059669] text-white">
                          VIP {u.vipLevel}
                        </span>
                        {u.isAdmin && (
                          <span className="text-[11px] font-black px-2 py-0.5 rounded-full bg-[#047857] text-white">
                            Admin
                          </span>
                        )}
                      </div>
                      <p className="text-[11px] font-mono text-[#475569] mt-0.5 truncate">
                        Ref: {u.referralCode}
                        {u.referredBy ? ` · Invited by: ${u.referredBy}` : ''}
                        {u.createdAt ? ` · ${u.createdAt}` : ''}
                      </p>
                    </div>
                    <span className="font-mono font-black text-sm text-[#059669] shrink-0 tabular-nums">
                      RWF {u.balance.toLocaleString()}
                    </span>
                  </div>
                ))}
              </div>
            </div>

            {/* Server Persistent Database & JSON Backup Banner (No Firebase) */}
            <div className="p-5 rounded-3xl bg-white border border-[#d1e7dd] shadow-sm flex flex-col sm:flex-row sm:items-center justify-between gap-3">
              <div className="space-y-1">
                <div className="flex items-center gap-2 flex-wrap">
                  <Database className="w-5 h-5 text-[#059669]" />
                  <span className="text-sm font-black uppercase text-[#0f172a] tracking-wider">
                    {isRw ? 'Server Database & Backup (JSON)' : 'Server Database & JSON Backup'}
                  </span>
                  <span className="text-xs font-black bg-[#ecfdf5] text-[#059669] px-2.5 py-0.5 rounded-full border border-[#a7f3d0]">
                    {allUsers.length} {isRw ? 'Abakoresha babitswe' : 'Registered Users'}
                  </span>
                </div>
                <p className="text-sm font-bold text-[#475569] leading-relaxed">
                  {isRw
                    ? 'Abantu bose biyandikishije, amafaranga yabo, kubitsa no kubikuza bibikwa ako kanya kuri server ya Walmart. Ushobora no kubika cyangwa kugarura backup ya JSON.'
                    : 'All registered members, balances, deposits, withdrawals, and VIPs are saved automatically on the Walmart server. Download or restore a JSON backup anytime.'}
                </p>
                {backupStatus && (
                  <p className="text-xs font-black text-[#059669] pt-1 break-words">{backupStatus}</p>
                )}
              </div>
              <div className="flex flex-wrap items-center gap-2 shrink-0">
                {onImportBackupState && (
                  <label className="px-4 py-2.5 rounded-xl bg-white hover:bg-[#ecfdf5] border-2 border-[#059669] text-[#059669] font-black text-xs uppercase tracking-wider transition-colors shrink-0 cursor-pointer flex items-center gap-1.5">
                    <Upload className="w-4 h-4" />
                    <span>{isRw ? 'Garura JSON' : 'Restore JSON'}</span>
                    <input
                      type="file"
                      accept="application/json,.json"
                      disabled={isBackupBusy}
                      onChange={handleRestoreBackupFile}
                      className="hidden"
                    />
                  </label>
                )}
                <button
                  type="button"
                  onClick={() => void handleDownloadBackupJson()}
                  disabled={isBackupBusy}
                  className="px-4 py-2.5 rounded-xl bg-[#059669] hover:bg-[#047857] text-white font-black text-xs uppercase tracking-wider transition-colors shrink-0 disabled:opacity-60 cursor-pointer flex items-center gap-1.5"
                >
                  <Download className="w-4 h-4" />
                  <span>
                    {isBackupBusy
                      ? isRw
                        ? 'Birakorwa...'
                        : 'Working...'
                      : isRw
                        ? 'Bika Backup (.json)'
                        : 'Backup (.json)'}
                  </span>
                </button>
              </div>
            </div>

            {/* Clear All Deposit / Withdraw / Transaction Records */}
            {onClearAllRecords && (
              <div className="p-5 rounded-3xl bg-white border border-[#d1e7dd] shadow-sm flex flex-col sm:flex-row sm:items-center justify-between gap-3">
                <div className="space-y-1">
                  <div className="flex items-center gap-2">
                    <Trash2 className="w-5 h-5 text-[#047857]" />
                    <span className="text-sm font-black uppercase text-[#0f172a] tracking-wider">
                      {isRw ? 'Siba Records Zose (Deposit & Withdraw)' : 'Clear All Transaction Records'}
                    </span>
                  </div>
                  <p className="text-sm font-bold text-[#475569] leading-relaxed">
                    {isRw
                      ? 'Siba records zose zo kubitsa (Deposits), kubikuza (Withdrawals) n’ibyakozwe muri Mine kugira ngo habe isuku (Abakoresha baraguma).'
                      : 'Clear all deposit, withdrawal, and account history records cleanly while preserving member accounts.'}
                  </p>
                  {clearRecordsMsg && (
                    <p className="text-xs font-black text-[#059669] pt-1">{clearRecordsMsg}</p>
                  )}
                </div>

                {!confirmClearRecords ? (
                  <button
                    type="button"
                    onClick={() => setConfirmClearRecords(true)}
                    className="px-4 py-2.5 rounded-xl bg-[#ecfdf5] hover:bg-[#d1fae5] border border-[#059669] text-[#059669] font-black text-xs uppercase tracking-wider transition-colors shrink-0 cursor-pointer"
                  >
                    {isRw ? 'Siba Records' : 'Clear Records'}
                  </button>
                ) : (
                  <div className="flex items-center gap-2 shrink-0">
                    <button
                      type="button"
                      onClick={() => setConfirmClearRecords(false)}
                      disabled={isClearingRecords}
                      className="px-3 py-2 rounded-xl bg-[#f1f7f4] border border-[#d1e7dd] text-[#334155] font-black text-xs cursor-pointer"
                    >
                      {isRw ? 'Hagarika' : 'Cancel'}
                    </button>
                    <button
                      type="button"
                      disabled={isClearingRecords}
                      onClick={async () => {
                        setIsClearingRecords(true);
                        try {
                          await onClearAllRecords();
                          setConfirmClearRecords(false);
                          setClearRecordsMsg(
                            isRw
                              ? 'Records zose zasibwe! Ubu harimo isuku.'
                              : 'All deposit & withdrawal records cleared cleanly.'
                          );
                          setTimeout(() => setClearRecordsMsg(null), 5000);
                        } finally {
                          setIsClearingRecords(false);
                        }
                      }}
                      className="px-3.5 py-2 rounded-xl bg-[#047857] hover:bg-[#065f46] text-white font-black text-xs uppercase tracking-wider transition-colors disabled:opacity-60 cursor-pointer"
                    >
                      {isClearingRecords
                        ? isRw
                          ? 'Biri gusibwa...'
                          : 'Clearing...'
                        : isRw
                          ? 'Emeza Gusiba'
                          : 'Confirm Clear'}
                    </button>
                  </div>
                )}
              </div>
            )}

            {/* Fresh Reset / Siba Konti Zose */}
            {onResetAllAccounts && (
              <div className="p-5 rounded-3xl bg-rose-50 border border-rose-300 flex flex-col sm:flex-row sm:items-center justify-between gap-3">
                <div className="space-y-1">
                  <div className="flex items-center gap-2">
                    <AlertTriangle className="w-5 h-5 text-rose-600" />
                    <span className="text-sm font-black uppercase text-rose-800 tracking-wider">
                      {isRw ? 'Tangiza Website Bundi Bushya (Fresh Reset)' : 'Wipe All Member Accounts'}
                    </span>
                  </div>
                  <p className="text-sm font-bold text-rose-700 leading-relaxed">
                    {isRw
                      ? 'Siba konti zose zabiyandikishije, ubusabe bwo kubitsa/kubikuza n’ibikorwa byose kugira ngo website itangire bundi bushya (Konti ya Admin yo irasigara).'
                      : 'Delete all registered member accounts, deposits, withdrawals, and investments to start fresh (Admin account is preserved).'}
                  </p>
                  {resetSuccessMsg && (
                    <p className="text-xs font-black text-rose-700 pt-1">{resetSuccessMsg}</p>
                  )}
                </div>

                {!confirmResetStep ? (
                  <button
                    type="button"
                    onClick={() => setConfirmResetStep(true)}
                    className="px-4 py-2.5 rounded-xl bg-rose-600 hover:bg-rose-700 text-white font-black text-xs uppercase tracking-wider transition-colors shrink-0 cursor-pointer"
                  >
                    {isRw ? 'Siba Konti Zose' : 'Reset All Accounts'}
                  </button>
                ) : (
                  <div className="flex items-center gap-2 shrink-0">
                    <button
                      type="button"
                      onClick={() => setConfirmResetStep(false)}
                      disabled={isResettingAccounts}
                      className="px-3 py-2 rounded-xl bg-white border border-rose-300 text-rose-700 font-black text-xs cursor-pointer"
                    >
                      {isRw ? 'Hagarika' : 'Cancel'}
                    </button>
                    <button
                      type="button"
                      disabled={isResettingAccounts}
                      onClick={async () => {
                        setIsResettingAccounts(true);
                        try {
                          await onResetAllAccounts();
                          setConfirmResetStep(false);
                          setResetSuccessMsg(
                            isRw
                              ? 'Konti zose zasibwe! Website yatangiye bundi bushya.'
                              : 'All member accounts wiped! Website is now fresh.'
                          );
                          setTimeout(() => setResetSuccessMsg(null), 5000);
                        } finally {
                          setIsResettingAccounts(false);
                        }
                      }}
                      className="px-3.5 py-2 rounded-xl bg-rose-700 hover:bg-rose-800 text-white font-black text-xs uppercase tracking-wider transition-colors disabled:opacity-60 cursor-pointer"
                    >
                      {isResettingAccounts
                        ? isRw
                          ? 'Biri gusibwa...'
                          : 'Wiping...'
                        : isRw
                          ? 'Emeza Gusiba'
                          : 'Confirm Wipe'}
                    </button>
                  </div>
                )}
              </div>
            )}

            {/* Export / Download Publish-Ready ZIP */}
            <div className="p-5 rounded-3xl bg-white border-2 border-[#059669] space-y-3 shadow-sm">
              <div className="space-y-1">
                <div className="flex items-center gap-2 text-[#0f172a]">
                  <Download className="w-5 h-5 text-[#059669]" />
                  <h4 className="font-['Outfit'] font-black text-base uppercase">
                    {isRw ? 'Kuramo ZIP yo Gukora Publish Ahandi' : 'Download Publish-Ready Business ZIP'}
                  </h4>
                </div>
                <p className="text-xs font-bold text-[#475569]">
                  {isRw
                    ? 'Kuramo code yose yiteguye gukora nta kosa (Server + Frontend + dist) cyangwa Static Build gusa.'
                    : 'Download the complete zero-error full-stack business package or the compiled static dist build.'}
                </p>
              </div>

              {!adminToken && !userToken && (
                <div className="p-3 rounded-2xl bg-[#ecfdf5] border border-[#059669] text-xs font-black text-[#059669]">
                  {isRw
                    ? 'Sohoka wongere winjire nka Admin (0798751222) kugira ngo ubone uburenganzira bwo gukuramo ZIP.'
                    : 'Please log out and sign in again as Admin (0798751222) to activate ZIP download.'}
                </div>
              )}

              <div className="grid grid-cols-1 sm:grid-cols-2 gap-3">
                <button
                  type="button"
                  onClick={() => void handleDownloadExportZip('github', 'walmart-github-render.zip')}
                  className="py-3.5 px-4 rounded-2xl bg-gradient-to-r from-[#059669] to-[#047857] hover:from-[#047857] hover:to-[#065f46] text-white font-black text-xs uppercase tracking-wider shadow-md flex items-center justify-center gap-2 transition-colors text-center cursor-pointer"
                >
                  <Download className="w-4 h-4 shrink-0" />
                  <span>{isRw ? 'GitHub -> Render Slim ZIP' : 'GitHub -> Render ZIP'}</span>
                </button>
                <button
                  type="button"
                  onClick={() => void handleDownloadExportZip('dist', 'dist.zip')}
                  className="py-3.5 px-4 rounded-2xl bg-[#ecfdf5] hover:bg-[#d1fae5] border-2 border-[#059669] text-[#059669] font-black text-xs uppercase tracking-wider flex items-center justify-center gap-2 transition-colors text-center cursor-pointer"
                >
                  <Download className="w-4 h-4 shrink-0" />
                  <span>{isRw ? 'Netlify Drop (dist.zip)' : 'Netlify Drop (dist.zip)'}</span>
                </button>
                <button
                  type="button"
                  onClick={() => void handleDownloadExportZip('netlify', 'walmart-netlify.zip')}
                  className="py-3.5 px-4 rounded-2xl bg-[#ecfdf5] hover:bg-[#d1fae5] border border-[#a7f3d0] text-[#047857] font-black text-xs uppercase tracking-wider flex items-center justify-center gap-2 transition-colors text-center cursor-pointer"
                >
                  <Download className="w-4 h-4 shrink-0" />
                  <span>{isRw ? 'Netlify Git (walmart-netlify.zip)' : 'Netlify Git ZIP'}</span>
                </button>
                <button
                  type="button"
                  onClick={() => void handleDownloadExportZip('full', 'walmart-business-publish.zip')}
                  className="py-3.5 px-4 rounded-2xl bg-[#f1f7f4] hover:bg-[#e2ece7] border border-[#d1e7dd] text-[#0f172a] font-black text-xs uppercase tracking-wider flex items-center justify-center gap-2 transition-colors text-center cursor-pointer"
                >
                  <Download className="w-4 h-4 shrink-0" />
                  <span>{isRw ? 'Render Full ZIP' : 'Render Full ZIP'}</span>
                </button>
              </div>

              <button
                type="button"
                onClick={() => void handleCopyExportLink('dist')}
                className="w-full py-2.5 px-4 rounded-xl bg-[#f1f7f4] hover:bg-[#ecfdf5] border border-[#d1e7dd] text-[#334155] font-black text-xs flex items-center justify-center gap-2 transition-colors cursor-pointer"
              >
                {copiedZipLink ? (
                  <>
                    <Check className="w-4 h-4 text-[#059669]" />
                    <span>{isRw ? 'Link ya dist.zip yakopewe!' : 'dist.zip Link Copied!'}</span>
                  </>
                ) : (
                  <>
                    <Copy className="w-4 h-4 text-[#059669]" />
                    <span>{isRw ? 'Koporora Link ya dist.zip (uyifungure muri Chrome)' : 'Copy dist.zip Direct Link'}</span>
                  </>
                )}
              </button>
            </div>
          </div>
        )}

        {/* TAB 1.5: PAYPACK & INTOUCHPAY AUTOMATIC GATEWAY ENGINE */}
        {adminTab === 'automation' && (() => {
          const liveWebhookUrl =
            typeof window !== 'undefined'
              ? `${window.location.origin}/api/intouch/callback`
              : '/api/intouch/callback';
          const livePaypackWebhookUrl =
            typeof window !== 'undefined'
              ? `${window.location.origin}/api/paypack/callback`
              : '/api/paypack/callback';
          const isPaypackReady = Boolean(
            automationStats?.paypackConfigured ??
              (Boolean(paypackClientIdInput.trim()) &&
                Boolean(adminSettings.paypackClientSecretSet || paypackSecretInput.trim()))
          );
          const isIntouchReady = Boolean(
            automationStats?.intouchConfigured ??
              (Boolean(intouchUserInput.trim()) &&
                Boolean(intouchAccountInput.trim()) &&
                Boolean(adminSettings.intouchPartnerPasswordSet || intouchPassInput.trim()))
          );
          const isGatewayReady =
            gatewayModeInput === 'paypack_auto'
              ? isPaypackReady
              : gatewayModeInput === 'intouch_auto'
                ? isIntouchReady
                : Boolean(automationStats?.gatewayConfigured ?? (isPaypackReady || isIntouchReady));
          const pendingIntouchCount =
            automationStats?.pendingIntouchDeposits ??
            rechargeRequests.filter(
              (r) => r.status === 'pending' && (r.gateway === 'intouch' || r.gateway === 'paypack')
            ).length;
          const autoApprovedCount =
            automationStats?.totalAutoDepositsApproved ??
            rechargeRequests.filter(
              (r) => r.status === 'approved' && (r.reviewedBy === 'IntouchPay Auto' || r.reviewedBy === 'Paypack Auto')
            ).length;
          const autoPaidCount =
            automationStats?.totalAutoWithdrawalsPaid ??
            withdrawRequests.filter(
              (w) =>
                w.status === 'approved' &&
                (w.reviewedBy?.includes('IntouchPay') || w.reviewedBy?.includes('Paypack'))
            ).length;

          const handleSaveAutomation = async (e: React.FormEvent) => {
            e.preventDefault();
            setIsSavingAuto(true);
            setIntouchFeedback(null);
            try {
              const payload: Partial<AdminSettings> & {
                intouchPartnerPassword?: string;
                paypackClientSecret?: string;
                paypackWebhookSecret?: string;
              } = {
                paymentGatewayMode: gatewayModeInput,
                paypackClientId: paypackClientIdInput.trim(),
                intouchUsername: intouchUserInput.trim(),
                intouchAccountNo: intouchAccountInput.trim(),
                intouchCallbackUrl: intouchCallbackInput.trim(),
                autoApproveIntouchDeposits: autoApproveInput,
                autoDisburseIntouchWithdrawals: autoDisburseInput,
                autoDailyProfitEnabled: autoProfitInput,
                autoPollPendingSeconds: Math.max(10, Math.min(300, parseInt(pollSecondsInput, 10) || 20)),
              };
              if (paypackSecretInput.trim()) {
                payload.paypackClientSecret = paypackSecretInput.trim();
              }
              if (paypackWebhookSecretInput.trim()) {
                payload.paypackWebhookSecret = paypackWebhookSecretInput.trim();
              }
              if (intouchPassInput.trim()) {
                payload.intouchPartnerPassword = intouchPassInput.trim();
              }
              await onUpdateSettings(payload);
              setPaypackSecretInput('');
              setPaypackWebhookSecretInput('');
              setIntouchPassInput('');
              setIntouchFeedback({
                tone: 'success',
                text: isRw
                  ? 'Igenamiterere rya Paypack, IntouchPay na Automation ryabitswe neza!'
                  : 'Paypack, IntouchPay & Automation configuration saved cleanly!',
              });
            } catch (err) {
              setIntouchFeedback({
                tone: 'error',
                text: err instanceof Error ? err.message : 'Failed to save configuration.',
              });
            } finally {
              setIsSavingAuto(false);
            }
          };

          const handleRunPaypackTest = async () => {
            if (!onTestIntouch) return;
            setIsTestingPaypack(true);
            setIntouchFeedback(null);
            try {
              const res = await onTestIntouch('paypack');
              setIntouchFeedback({
                tone: res.ok ? 'success' : 'error',
                text: res.ok
                  ? res.message || 'Paypack Rwanda API verified & ready!'
                  : res.error || 'Paypack check failed.',
              });
            } finally {
              setIsTestingPaypack(false);
            }
          };

          const handleRunTest = async () => {
            if (!onTestIntouch) return;
            setIsTestingIntouch(true);
            setIntouchFeedback(null);
            try {
              const res = await onTestIntouch('intouch');
              setIntouchFeedback({
                tone: res.ok ? 'success' : 'error',
                text: res.ok
                  ? res.message || 'IntouchPay verified & reachable!'
                  : res.error || 'IntouchPay check failed.',
              });
            } finally {
              setIsTestingIntouch(false);
            }
          };

          const handleRunSync = async () => {
            if (!onSyncIntouch) return;
            setIsSyncingIntouch(true);
            setIntouchFeedback(null);
            try {
              const res = await onSyncIntouch();
              setIntouchFeedback({
                tone: 'info',
                text: isRw
                  ? `Hagenzuwe ${res?.checked ?? 0} · Hemejwe ${res?.approved ?? 0} · Hanzwe ${res?.rejected ?? 0}`
                  : `Checked ${res?.checked ?? 0} pending · Approved ${res?.approved ?? 0} · Rejected ${res?.rejected ?? 0}`,
              });
            } finally {
              setIsSyncingIntouch(false);
            }
          };

          const handleTriggerProfits = async () => {
            if (!onRunAutoProfits) return;
            setIsRunningProfits(true);
            setIntouchFeedback(null);
            try {
              const res = await onRunAutoProfits();
              setIntouchFeedback({
                tone: 'success',
                text: isRw
                  ? `Inyungu za VIP zagenzuwe: zishyuwe kuri ${res?.paidUsers ?? 0} abanyamuryango (${res?.totalPayouts ?? 0} cycles).`
                  : `24h Profit Engine checked: credited ${res?.totalPayouts ?? 0} cycle(s) across ${res?.paidUsers ?? 0} member(s).`,
              });
            } finally {
              setIsRunningProfits(false);
            }
          };

          return (
            <div className="space-y-4 animate-in fade-in duration-200">
              {/* Top Automation Status Strip */}
              <div className="p-5 rounded-3xl bg-gradient-to-r from-[#059669] via-[#047857] to-[#065f46] text-white border border-[#a7f3d0] shadow-lg space-y-3">
                <div className="flex flex-wrap items-center justify-between gap-3">
                  <div className="flex items-center gap-3">
                    <div className="w-11 h-11 rounded-2xl bg-white text-[#059669] flex items-center justify-center shadow-sm">
                      <Zap className="w-6 h-6" />
                    </div>
                    <div>
                      <h3 className="font-['Outfit'] font-black text-lg text-white uppercase leading-tight">
                        {isRw ? 'Paypack & IntouchPay Auto Engine' : 'Paypack & IntouchPay Payment Engine'}
                      </h3>
                      <p className="text-xs font-bold text-[#d1fae5]">
                        {isRw
                          ? 'Hitamo Paypack Rwanda (byihuse, nta mpapuro zikomeye) cyangwa IntouchPay kugira ngo kubitsa no kubikuza bikore automatic 24/7.'
                          : 'Switch cleanly between Paypack Rwanda and IntouchPay so MoMo/Airtel deposits, payouts, and 24h VIP profits run 24/7.'}
                      </p>
                    </div>
                  </div>
                  <span
                    className={`px-3.5 py-1.5 rounded-full text-xs font-black uppercase ${
                      (gatewayModeInput === 'paypack_auto' || gatewayModeInput === 'intouch_auto') && isGatewayReady
                        ? 'bg-white text-[#059669]'
                        : 'bg-white/20 text-white border border-white/30'
                    }`}
                  >
                    {gatewayModeInput === 'paypack_auto' && isPaypackReady
                      ? 'LIVE · PAYPACK 24/7'
                      : gatewayModeInput === 'intouch_auto' && isIntouchReady
                        ? 'LIVE · INTOUCH 24/7'
                        : isGatewayReady
                          ? 'CREDENTIALS SAVED'
                          : 'SETUP REQUIRED'}
                  </span>
                </div>

                <div className="grid grid-cols-2 sm:grid-cols-4 gap-2.5 pt-1">
                  <div className="p-3 rounded-2xl bg-white/15 border border-white/20">
                    <span className="text-[11px] font-bold text-[#d1fae5] block uppercase">Active Engine</span>
                    <span className="font-mono font-black text-sm text-white">
                      {gatewayModeInput === 'paypack_auto'
                        ? isPaypackReady
                          ? 'Paypack Ready'
                          : 'Paypack Setup'
                        : gatewayModeInput === 'intouch_auto'
                          ? isIntouchReady
                            ? 'Intouch Ready'
                            : 'Intouch Setup'
                          : 'Manual MoMo'}
                    </span>
                  </div>
                  <div className="p-3 rounded-2xl bg-white/15 border border-white/20">
                    <span className="text-[11px] font-bold text-[#d1fae5] block uppercase">Pending Auto</span>
                    <span className="font-mono font-black text-base text-white tabular-nums">
                      {pendingIntouchCount}
                    </span>
                  </div>
                  <div className="p-3 rounded-2xl bg-white/15 border border-white/20">
                    <span className="text-[11px] font-bold text-[#d1fae5] block uppercase">Auto Deposits</span>
                    <span className="font-mono font-black text-base text-white tabular-nums">
                      {autoApprovedCount}
                    </span>
                  </div>
                  <div className="p-3 rounded-2xl bg-white/15 border border-white/20">
                    <span className="text-[11px] font-bold text-[#d1fae5] block uppercase">Auto Payouts</span>
                    <span className="font-mono font-black text-base text-white tabular-nums">
                      {autoPaidCount}
                    </span>
                  </div>
                </div>
              </div>

              {intouchFeedback && (
                <div
                  className={`p-3.5 rounded-2xl text-xs font-black flex items-center gap-2 border ${
                    intouchFeedback.tone === 'success'
                      ? 'bg-[#059669] text-white border-[#047857]'
                      : intouchFeedback.tone === 'error'
                        ? 'bg-rose-50 text-rose-700 border-rose-300'
                        : 'bg-[#ecfdf5] text-[#047857] border-[#a7f3d0]'
                  }`}
                >
                  <Activity className="w-4 h-4 shrink-0" />
                  <span>{intouchFeedback.text}</span>
                </div>
              )}

              <form onSubmit={handleSaveAutomation} className="space-y-4">
                {/* Payment Mode Selector (3 Modes) */}
                <div className="p-5 rounded-3xl bg-white border border-[#d1e7dd] shadow-sm space-y-3">
                  <span className="text-xs font-black uppercase text-[#059669] tracking-wider block">
                    {isRw ? '1. Uburyo bwo Kwishyura Bukoreshwa' : '1. Active Payment Mode'}
                  </span>
                  <div className="grid grid-cols-1 sm:grid-cols-3 gap-3">
                    <button
                      type="button"
                      onClick={() => setGatewayModeInput('manual')}
                      className={`p-4 rounded-2xl border-2 text-left transition-all cursor-pointer ${
                        gatewayModeInput === 'manual'
                          ? 'bg-[#ecfdf5] border-[#059669] text-[#0f172a]'
                          : 'bg-[#f8fafc] border-[#d1e7dd] text-[#475569] hover:bg-[#ecfdf5]'
                      }`}
                    >
                      <span className="font-black text-sm block">Manual MoMo Approval</span>
                      <span className="text-xs font-bold opacity-80 mt-0.5 block">
                        {isRw
                          ? 'Abakoresha bakoresha kubitsa bisanzwe, wowe ukemeza muri Admin.'
                          : 'Users submit deposit requests and Admin verifies manually.'}
                      </span>
                    </button>
                    <button
                      type="button"
                      onClick={() => setGatewayModeInput('paypack_auto')}
                      className={`p-4 rounded-2xl border-2 text-left transition-all cursor-pointer ${
                        gatewayModeInput === 'paypack_auto'
                          ? 'bg-gradient-to-r from-[#059669] to-[#047857] border-[#059669] text-white shadow-md'
                          : 'bg-[#f8fafc] border-[#d1e7dd] text-[#475569] hover:bg-[#ecfdf5]'
                      }`}
                    >
                      <span className="font-black text-sm flex items-center gap-1.5">
                        <Zap className="w-4 h-4" />
                        <span>Paypack Automatic 24/7</span>
                      </span>
                      <span className="text-xs font-bold opacity-90 mt-0.5 block">
                        {isRw
                          ? 'Byihuse Rwanda: MoMo PIN Prompt ako kanya, kubikuza automatic (Client ID + Secret gusa).'
                          : 'Instant Rwanda Cashin/Cashout via Client ID & Secret + Webhook.'}
                      </span>
                    </button>
                    <button
                      type="button"
                      onClick={() => setGatewayModeInput('intouch_auto')}
                      className={`p-4 rounded-2xl border-2 text-left transition-all cursor-pointer ${
                        gatewayModeInput === 'intouch_auto'
                          ? 'bg-gradient-to-r from-[#059669] to-[#047857] border-[#059669] text-white shadow-md'
                          : 'bg-[#f8fafc] border-[#d1e7dd] text-[#475569] hover:bg-[#ecfdf5]'
                      }`}
                    >
                      <span className="font-black text-sm flex items-center gap-1.5">
                        <Zap className="w-4 h-4" />
                        <span>IntouchPay Automatic 24/7</span>
                      </span>
                      <span className="text-xs font-bold opacity-90 mt-0.5 block">
                        {isRw
                          ? 'IntouchPay Rwanda STK Push + Webhook & auto-disbursement.'
                          : 'Direct IntouchPay STK Push + instant callback & background auto-sync.'}
                      </span>
                    </button>
                  </div>
                </div>

                {/* 2A. Paypack Rwanda API Credentials */}
                <div className="p-5 rounded-3xl bg-white border-2 border-[#a7f3d0] shadow-sm space-y-4">
                  <div className="flex flex-wrap items-center justify-between gap-2">
                    <div className="flex items-center gap-2">
                      <Zap className="w-5 h-5 text-[#059669]" />
                      <h4 className="font-['Outfit'] font-black text-base uppercase text-[#0f172a]">
                        {isRw ? '2A. Amakuru ya Paypack Rwanda API' : '2A. Paypack Rwanda API Credentials'}
                      </h4>
                    </div>
                    <div className="flex flex-wrap items-center gap-1.5">
                      {adminSettings.paypackClientSecretSet && (
                        <span className="px-2.5 py-1 rounded-full bg-[#ecfdf5] border border-[#a7f3d0] text-[#059669] text-xs font-black">
                          Client Secret Saved
                        </span>
                      )}
                      {adminSettings.paypackWebhookSecretSet && (
                        <span className="px-2.5 py-1 rounded-full bg-[#ecfdf5] border border-[#a7f3d0] text-[#047857] text-xs font-black">
                          Webhook Secret Saved
                        </span>
                      )}
                    </div>
                  </div>

                  <div className="grid grid-cols-1 sm:grid-cols-3 gap-3">
                    <div>
                      <label className="text-xs font-black text-[#475569] block mb-1">
                        Paypack Client ID:
                      </label>
                      <input
                        type="text"
                        value={paypackClientIdInput}
                        onChange={(e) => setPaypackClientIdInput(e.target.value)}
                        placeholder="e.g. f3940254-xxxx-xxxx..."
                        className="w-full px-3.5 py-2.5 rounded-xl bg-[#f1f7f4] border border-[#d1e7dd] font-mono font-bold text-[#0f172a] text-sm focus:outline-none focus:border-[#059669]"
                      />
                    </div>

                    <div>
                      <label className="text-xs font-black text-[#475569] block mb-1">
                        Paypack Client Secret:
                      </label>
                      <input
                        type="password"
                        value={paypackSecretInput}
                        onChange={(e) => setPaypackSecretInput(e.target.value)}
                        placeholder={
                          adminSettings.paypackClientSecretSet
                            ? '•••••••• (leave blank to keep)'
                            : 'Enter Paypack Client Secret'
                        }
                        className="w-full px-3.5 py-2.5 rounded-xl bg-[#f1f7f4] border border-[#d1e7dd] font-mono font-bold text-[#0f172a] text-sm focus:outline-none focus:border-[#059669]"
                      />
                    </div>

                    <div>
                      <label className="text-xs font-black text-[#475569] block mb-1">
                        Paypack Webhook Secret (Optional):
                      </label>
                      <input
                        type="password"
                        value={paypackWebhookSecretInput}
                        onChange={(e) => setPaypackWebhookSecretInput(e.target.value)}
                        placeholder={
                          adminSettings.paypackWebhookSecretSet
                            ? '•••••••• (leave blank to keep)'
                            : 'From Paypack Webhooks tab'
                        }
                        className="w-full px-3.5 py-2.5 rounded-xl bg-[#f1f7f4] border border-[#d1e7dd] font-mono font-bold text-[#0f172a] text-sm focus:outline-none focus:border-[#059669]"
                      />
                    </div>
                  </div>

                  {/* Paypack Webhook URL Copy Strip */}
                  <div className="p-3.5 rounded-2xl bg-[#ecfdf5] border border-[#a7f3d0] flex flex-wrap items-center justify-between gap-2">
                    <div className="min-w-0">
                      <span className="text-[11px] font-black uppercase text-[#047857] flex items-center gap-1">
                        <Globe className="w-3.5 h-3.5" />
                        <span>Live Paypack Webhook URL (Paste in developers.paypack.rw):</span>
                      </span>
                      <span className="font-mono font-black text-xs text-[#0f172a] break-all block mt-0.5">
                        {livePaypackWebhookUrl}
                      </span>
                    </div>
                    <button
                      type="button"
                      onClick={() => {
                        void navigator.clipboard?.writeText(livePaypackWebhookUrl);
                        setCopiedPaypackWebhook(true);
                        setTimeout(() => setCopiedPaypackWebhook(false), 2000);
                      }}
                      className="px-3 py-1.5 rounded-xl bg-[#059669] hover:bg-[#047857] text-white text-xs font-black flex items-center gap-1.5 shrink-0 cursor-pointer"
                    >
                      {copiedPaypackWebhook ? <Check className="w-3.5 h-3.5" /> : <Copy className="w-3.5 h-3.5" />}
                      <span>{copiedPaypackWebhook ? 'Copied' : 'Copy Paypack URL'}</span>
                    </button>
                  </div>
                </div>

                {/* 2B. IntouchPay API Credentials */}
                <div className="p-5 rounded-3xl bg-white border border-[#d1e7dd] shadow-sm space-y-4">
                  <div className="flex flex-wrap items-center justify-between gap-2">
                    <div className="flex items-center gap-2">
                      <KeyRound className="w-5 h-5 text-[#059669]" />
                      <h4 className="font-['Outfit'] font-black text-base uppercase text-[#0f172a]">
                        {isRw ? '2B. Amakuru ya Konti ya IntouchPay API' : '2B. IntouchPay API Credentials'}
                      </h4>
                    </div>
                    {adminSettings.intouchPartnerPasswordSet && (
                      <span className="px-2.5 py-1 rounded-full bg-[#ecfdf5] border border-[#a7f3d0] text-[#059669] text-xs font-black">
                        Partner Password Saved on Server
                      </span>
                    )}
                  </div>

                  <div className="grid grid-cols-1 sm:grid-cols-2 gap-3">
                    <div>
                      <label className="text-xs font-black text-[#475569] block mb-1">
                        IntouchPay Username:
                      </label>
                      <input
                        type="text"
                        value={intouchUserInput}
                        onChange={(e) => setIntouchUserInput(e.target.value)}
                        placeholder="e.g. walmart_rw"
                        className="w-full px-3.5 py-2.5 rounded-xl bg-[#f1f7f4] border border-[#d1e7dd] font-mono font-bold text-[#0f172a] text-sm focus:outline-none focus:border-[#059669]"
                      />
                    </div>

                    <div>
                      <label className="text-xs font-black text-[#475569] block mb-1">
                        IntouchPay Account No:
                      </label>
                      <input
                        type="text"
                        value={intouchAccountInput}
                        onChange={(e) => setIntouchAccountInput(e.target.value)}
                        placeholder="0793002388"
                        className="w-full px-3.5 py-2.5 rounded-xl bg-[#f1f7f4] border border-[#d1e7dd] font-mono font-bold text-[#0f172a] text-sm focus:outline-none focus:border-[#059669]"
                      />
                    </div>

                    <div>
                      <label className="text-xs font-black text-[#475569] block mb-1">
                        Partner Password / Secret:
                      </label>
                      <input
                        type="password"
                        value={intouchPassInput}
                        onChange={(e) => setIntouchPassInput(e.target.value)}
                        placeholder={
                          adminSettings.intouchPartnerPasswordSet
                            ? '•••••••• (leave blank to keep current)'
                            : 'Enter IntouchPay Partner Password'
                        }
                        className="w-full px-3.5 py-2.5 rounded-xl bg-[#f1f7f4] border border-[#d1e7dd] font-mono font-bold text-[#0f172a] text-sm focus:outline-none focus:border-[#059669]"
                      />
                    </div>

                    <div>
                      <label className="text-xs font-black text-[#475569] block mb-1">
                        Callback URL (Optional override):
                      </label>
                      <input
                        type="url"
                        value={intouchCallbackInput}
                        onChange={(e) => setIntouchCallbackInput(e.target.value)}
                        placeholder={liveWebhookUrl}
                        className="w-full px-3.5 py-2.5 rounded-xl bg-[#f1f7f4] border border-[#d1e7dd] font-mono font-bold text-[#0f172a] text-xs focus:outline-none focus:border-[#059669]"
                      />
                    </div>
                  </div>

                  {/* Webhook URL Copy Strip */}
                  <div className="p-3.5 rounded-2xl bg-[#ecfdf5] border border-[#a7f3d0] flex flex-wrap items-center justify-between gap-2">
                    <div className="min-w-0">
                      <span className="text-[11px] font-black uppercase text-[#047857] flex items-center gap-1">
                        <Globe className="w-3.5 h-3.5" />
                        <span>Live IntouchPay Webhook URL (Set in IntouchPay Portal):</span>
                      </span>
                      <span className="font-mono font-black text-xs text-[#0f172a] break-all block mt-0.5">
                        {liveWebhookUrl}
                      </span>
                    </div>
                    <button
                      type="button"
                      onClick={() => {
                        void navigator.clipboard?.writeText(liveWebhookUrl);
                        setCopiedWebhook(true);
                        setTimeout(() => setCopiedWebhook(false), 2000);
                      }}
                      className="px-3 py-1.5 rounded-xl bg-[#059669] hover:bg-[#047857] text-white text-xs font-black flex items-center gap-1.5 shrink-0 cursor-pointer"
                    >
                      {copiedWebhook ? <Check className="w-3.5 h-3.5" /> : <Copy className="w-3.5 h-3.5" />}
                      <span>{copiedWebhook ? 'Copied' : 'Copy URL'}</span>
                    </button>
                  </div>
                </div>

                {/* Automation Rules & Schedules */}
                <div className="p-5 rounded-3xl bg-white border border-[#d1e7dd] shadow-sm space-y-3">
                  <h4 className="font-['Outfit'] font-black text-base uppercase text-[#0f172a]">
                    {isRw ? '3. Amategeko yo Gukora Automatic' : '3. Automation Rules & Background Engine'}
                  </h4>

                  <div className="grid grid-cols-1 sm:grid-cols-2 gap-3">
                    <label className="p-3.5 rounded-2xl bg-[#f1f7f4] border border-[#d1e7dd] flex items-center justify-between gap-3 cursor-pointer">
                      <div>
                        <span className="text-sm font-black text-[#0f172a] block">
                          Auto-Approve Gateway Deposits
                        </span>
                        <span className="text-xs font-bold text-[#475569]">
                          Credit user balance instantly when Paypack or IntouchPay confirms payment
                        </span>
                      </div>
                      <input
                        type="checkbox"
                        checked={autoApproveInput}
                        onChange={(e) => setAutoApproveInput(e.target.checked)}
                        className="w-5 h-5 accent-[#059669] cursor-pointer shrink-0"
                      />
                    </label>

                    <label className="p-3.5 rounded-2xl bg-[#f1f7f4] border border-[#d1e7dd] flex items-center justify-between gap-3 cursor-pointer">
                      <div>
                        <span className="text-sm font-black text-[#0f172a] block">
                          Auto-Disburse Withdrawals
                        </span>
                        <span className="text-xs font-bold text-[#475569]">
                          Send MoMo payouts automatically on user withdraw request
                        </span>
                      </div>
                      <input
                        type="checkbox"
                        checked={autoDisburseInput}
                        onChange={(e) => setAutoDisburseInput(e.target.checked)}
                        className="w-5 h-5 accent-[#059669] cursor-pointer shrink-0"
                      />
                    </label>

                    <label className="p-3.5 rounded-2xl bg-[#f1f7f4] border border-[#d1e7dd] flex items-center justify-between gap-3 cursor-pointer">
                      <div>
                        <span className="text-sm font-black text-[#0f172a] block">
                          Auto 24h VIP Profit Engine
                        </span>
                        <span className="text-xs font-bold text-[#475569]">
                          Automatically credit daily VIP returns every 24 hours
                        </span>
                      </div>
                      <input
                        type="checkbox"
                        checked={autoProfitInput}
                        onChange={(e) => setAutoProfitInput(e.target.checked)}
                        className="w-5 h-5 accent-[#059669] cursor-pointer shrink-0"
                      />
                    </label>

                    <div className="p-3.5 rounded-2xl bg-[#f1f7f4] border border-[#d1e7dd] flex items-center justify-between gap-3">
                      <div>
                        <span className="text-sm font-black text-[#0f172a] block">
                          Auto-Poll Interval (sec)
                        </span>
                        <span className="text-xs font-bold text-[#475569]">
                          Background check frequency (min 10s)
                        </span>
                      </div>
                      <input
                        type="number"
                        min={10}
                        max={300}
                        value={pollSecondsInput}
                        onChange={(e) => setPollSecondsInput(e.target.value)}
                        className="w-20 px-2.5 py-1.5 rounded-xl bg-white border border-[#d1e7dd] font-mono font-black text-[#059669] text-sm text-center focus:outline-none focus:border-[#059669]"
                      />
                    </div>
                  </div>

                  {/* Save + Action Buttons */}
                  <div className="grid grid-cols-1 sm:grid-cols-2 lg:grid-cols-5 gap-2.5 pt-2">
                    <button
                      type="submit"
                      disabled={isSavingAuto}
                      className="py-3 px-4 rounded-2xl bg-gradient-to-r from-[#059669] to-[#047857] hover:from-[#047857] hover:to-[#065f46] text-white font-black text-xs uppercase tracking-wider shadow-md flex items-center justify-center gap-1.5 cursor-pointer disabled:opacity-60"
                    >
                      <Save className="w-4 h-4" />
                      <span>{isSavingAuto ? 'Saving...' : 'Save Config'}</span>
                    </button>

                    <button
                      type="button"
                      disabled={isTestingPaypack || !onTestIntouch}
                      onClick={() => void handleRunPaypackTest()}
                      className="py-3 px-4 rounded-2xl bg-[#059669] hover:bg-[#047857] text-white font-black text-xs uppercase tracking-wider flex items-center justify-center gap-1.5 cursor-pointer disabled:opacity-60"
                    >
                      <Zap className={`w-4 h-4 ${isTestingPaypack ? 'animate-spin' : ''}`} />
                      <span>{isTestingPaypack ? 'Testing...' : 'Test Paypack'}</span>
                    </button>

                    <button
                      type="button"
                      disabled={isTestingIntouch || !onTestIntouch}
                      onClick={() => void handleRunTest()}
                      className="py-3 px-4 rounded-2xl bg-[#ecfdf5] hover:bg-[#d1fae5] border-2 border-[#059669] text-[#059669] font-black text-xs uppercase tracking-wider flex items-center justify-center gap-1.5 cursor-pointer disabled:opacity-60"
                    >
                      <Activity className={`w-4 h-4 ${isTestingIntouch ? 'animate-spin' : ''}`} />
                      <span>{isTestingIntouch ? 'Testing...' : 'Test IntouchPay'}</span>
                    </button>

                    <button
                      type="button"
                      disabled={isSyncingIntouch || !onSyncIntouch}
                      onClick={() => void handleRunSync()}
                      className="py-3 px-4 rounded-2xl bg-[#ecfdf5] hover:bg-[#d1fae5] border border-[#a7f3d0] text-[#047857] font-black text-xs uppercase tracking-wider flex items-center justify-center gap-1.5 cursor-pointer disabled:opacity-60"
                    >
                      <RefreshCw className={`w-4 h-4 ${isSyncingIntouch ? 'animate-spin' : ''}`} />
                      <span>{isSyncingIntouch ? 'Syncing...' : 'Sync Pending'}</span>
                    </button>

                    <button
                      type="button"
                      disabled={isRunningProfits || !onRunAutoProfits}
                      onClick={() => void handleTriggerProfits()}
                      className="py-3 px-4 rounded-2xl bg-[#0f172a] hover:bg-[#1e293b] text-white font-black text-xs uppercase tracking-wider flex items-center justify-center gap-1.5 cursor-pointer disabled:opacity-60"
                    >
                      <Zap className="w-4 h-4 text-[#4ade80]" />
                      <span>{isRunningProfits ? 'Running...' : 'Run 24h Profits'}</span>
                    </button>
                  </div>
                </div>
              </form>

              {/* Gateway & Automation Live Log */}
              <div className="p-5 rounded-3xl bg-white border border-[#d1e7dd] shadow-sm space-y-3">
                <div className="flex items-center justify-between gap-2">
                  <div className="flex items-center gap-2">
                    <Activity className="w-5 h-5 text-[#059669]" />
                    <h4 className="font-['Outfit'] font-black text-base uppercase text-[#0f172a]">
                      Gateway &amp; Automation Log ({gatewayLogs.length})
                    </h4>
                  </div>
                  {onClearGatewayLogs && gatewayLogs.length > 0 && (
                    <button
                      type="button"
                      onClick={() => void onClearGatewayLogs()}
                      className="px-3 py-1.5 rounded-xl bg-rose-50 hover:bg-rose-100 border border-rose-300 text-rose-700 text-xs font-black flex items-center gap-1 cursor-pointer"
                    >
                      <Trash2 className="w-3.5 h-3.5" />
                      <span>Clear Logs</span>
                    </button>
                  )}
                </div>

                {gatewayLogs.length === 0 ? (
                  <div className="p-6 rounded-2xl bg-[#f1f7f4] border border-[#d1e7dd] text-center text-xs font-bold text-[#475569]">
                    No gateway events recorded yet. Save IntouchPay credentials or trigger a test/sync above.
                  </div>
                ) : (
                  <div className="space-y-2 max-h-96 overflow-y-auto pr-1">
                    {gatewayLogs.map((log) => (
                      <div
                        key={log.id}
                        className="p-3 rounded-2xl bg-[#f8fafc] border border-[#d1e7dd] flex flex-wrap items-start justify-between gap-2"
                      >
                        <div className="min-w-0 space-y-0.5">
                          <div className="flex items-center gap-2 flex-wrap">
                            <span
                              className={`px-2 py-0.5 rounded-full text-[10px] font-black uppercase ${
                                log.status === 'success'
                                  ? 'bg-[#059669] text-white'
                                  : log.status === 'error'
                                    ? 'bg-rose-600 text-white'
                                    : log.status === 'pending'
                                      ? 'bg-amber-100 text-amber-800 border border-amber-300'
                                      : 'bg-[#ecfdf5] text-[#047857] border border-[#a7f3d0]'
                              }`}
                            >
                              {log.event}
                            </span>
                            {log.reference && (
                              <span className="font-mono text-xs font-black text-[#0f172a]">
                                {log.reference}
                              </span>
                            )}
                            {typeof log.amount === 'number' && log.amount > 0 && (
                              <span className="font-mono text-xs font-black text-[#059669]">
                                RWF {log.amount.toLocaleString()}
                              </span>
                            )}
                          </div>
                          <p className="text-xs font-bold text-[#334155] break-words">{log.message}</p>
                        </div>
                        <span className="text-[11px] font-mono font-bold text-[#64748b] shrink-0">
                          {log.timestamp}
                        </span>
                      </div>
                    ))}
                  </div>
                )}
              </div>
            </div>
          );
        })()}

        {/* TAB 2: RECHARGES / KUBITSA QUEUE & RECORDS */}
        {adminTab === 'recharges' && (
          <div className="space-y-4 animate-in fade-in duration-200">
            <div className="flex flex-wrap items-center justify-between gap-2">
              <h3 className="font-['Outfit'] font-black text-base uppercase text-[#0f172a]">
                {isRw ? 'Kubitsa (Deposits · Pending / Approved / Rejected)' : 'Deposit Requests & Records'}
              </h3>
              {onClearAllRecords && rechargeRequests.length > 0 && (
                confirmClearTabRecords === 'recharges' ? (
                  <div className="flex items-center gap-1.5">
                    <button
                      type="button"
                      onClick={() => setConfirmClearTabRecords(null)}
                      className="px-3 py-1.5 rounded-xl bg-white border border-[#d1e7dd] text-[#334155] text-xs font-black cursor-pointer"
                    >
                      {isRw ? 'Hagarika' : 'Cancel'}
                    </button>
                    <button
                      type="button"
                      onClick={() => {
                        setConfirmClearTabRecords(null);
                        void onClearAllRecords();
                      }}
                      className="px-3 py-1.5 rounded-xl bg-rose-600 hover:bg-rose-700 text-white text-xs font-black cursor-pointer"
                    >
                      {isRw ? 'Emeza Gusiba' : 'Confirm Clear'}
                    </button>
                  </div>
                ) : (
                  <button
                    type="button"
                    onClick={() => setConfirmClearTabRecords('recharges')}
                    className="px-3 py-1.5 rounded-xl bg-rose-50 hover:bg-rose-100 border border-rose-300 text-rose-700 text-xs font-black flex items-center gap-1.5 cursor-pointer"
                  >
                    <Trash2 className="w-3.5 h-3.5" />
                    <span>{isRw ? 'Siba Records' : 'Clear Records'}</span>
                  </button>
                )
              )}
            </div>

            <div className="flex items-center gap-1.5 p-1.5 bg-white border border-[#d1e7dd] rounded-2xl">
              {(
                [
                  { key: 'all', label: `${isRw ? 'Byose' : 'All'} (${rechargeRequests.length})` },
                  { key: 'pending', label: `Pending (${pendingRecharges.length})` },
                  { key: 'approved', label: `Approved (${approvedRecharges.length})` },
                  { key: 'rejected', label: `Rejected (${rejectedRecharges.length})` },
                ] as const
              ).map((tab) => (
                <button
                  key={tab.key}
                  type="button"
                  onClick={() => setRechargeFilter(tab.key)}
                  className={`flex-1 py-2 px-2 rounded-xl text-xs font-black transition-colors whitespace-nowrap truncate cursor-pointer tabular-nums ${
                    rechargeFilter === tab.key
                      ? 'bg-[#059669] text-white'
                      : 'text-[#475569] hover:bg-[#ecfdf5]'
                  }`}
                >
                  {tab.label}
                </button>
              ))}
            </div>

            {visibleRecharges.length === 0 ? (
              <div className="p-8 rounded-3xl bg-white border border-[#d1e7dd] text-center text-sm font-black text-[#475569]">
                {isRw ? 'Nta busabe bwo kubitsa buri muri iki cyiciro.' : 'No deposit records in this filter.'}
              </div>
            ) : (
              <div className="space-y-3">
                {visibleRecharges.map((req) => (
                  <div
                    key={req.id}
                    className="p-4 rounded-3xl bg-white border border-[#d1e7dd] shadow-sm space-y-3"
                  >
                    <div className="flex items-start justify-between">
                      <div>
                        <div className="flex items-center gap-2 flex-wrap">
                          <span className="text-xs font-black uppercase px-2.5 py-0.5 rounded-full bg-[#ecfdf5] text-[#059669] border border-[#a7f3d0]">
                            {req.paymentMethod.toUpperCase()}
                          </span>
                          {req.gateway === 'paypack' && (
                            <span className="text-[11px] font-black uppercase px-2.5 py-0.5 rounded-full bg-[#047857] text-white">
                              Paypack
                            </span>
                          )}
                          {req.gateway === 'intouch' && (
                            <span className="text-[11px] font-black uppercase px-2.5 py-0.5 rounded-full bg-[#059669] text-white">
                              IntouchPay
                            </span>
                          )}
                          <span className="font-mono font-black text-base text-[#0f172a]">
                            {req.senderPhone}
                          </span>
                        </div>
                        <span className="text-xs font-bold text-[#475569] block mt-1.5">
                          Konti: <span className="font-mono font-black">{req.userPhone}</span> • Ref:{' '}
                          <span className="font-mono text-[#047857] font-black">{req.transactionId}</span>
                        </span>
                        {req.gatewayMessage && (
                          <span className="text-xs font-bold text-[#059669] block mt-0.5">
                            {req.gatewayStatus ? `[${req.gatewayStatus}] ` : ''}{req.gatewayMessage}
                          </span>
                        )}
                      </div>

                      <div className="text-right">
                        <span className="font-mono font-black text-lg text-[#059669] block tabular-nums">
                          +RWF {req.amount.toLocaleString()}
                        </span>
                        <span className="text-xs text-[#64748b] font-mono font-bold">
                          {req.timestamp}
                        </span>
                      </div>
                    </div>

                    <div className="pt-2.5 border-t border-[#f1f7f4] flex flex-wrap items-center justify-between gap-2">
                      {req.status === 'approved' ? (
                        <span className="inline-flex items-center gap-1.5 px-3 py-1 rounded-full bg-[#059669] text-white text-xs font-black">
                          <CheckCircle2 className="w-4 h-4" />
                          <span>
                            {isRw ? 'Byemejwe na Admin (Approved)' : 'Approved by Admin'}
                            {req.reviewedAt ? ` · ${req.reviewedAt}` : ''}
                          </span>
                        </span>
                      ) : req.status === 'rejected' ? (
                        <span className="inline-flex items-center gap-1.5 px-3 py-1 rounded-full bg-rose-50 text-rose-700 border border-rose-300 text-xs font-black">
                          <XCircle className="w-4 h-4" />
                          <span>
                            {isRw ? 'Byanzwe na Admin (Rejected)' : 'Rejected by Admin'}
                            {req.reviewedAt ? ` · ${req.reviewedAt}` : ''}
                          </span>
                        </span>
                      ) : (
                        <span className="inline-flex items-center gap-1.5 px-3 py-1 rounded-full bg-[#ecfdf5] text-[#047857] border border-[#a7f3d0] text-xs font-black">
                          <Clock className="w-4 h-4" />
                          <span>{isRw ? 'Bitegereje (Pending)' : 'Pending'}</span>
                        </span>
                      )}

                      {req.status === 'pending' && (
                        <div className="flex items-center gap-2">
                          <button
                            type="button"
                            onClick={() => onRejectRecharge(req.id)}
                            className="px-3.5 py-2 rounded-xl bg-rose-50 hover:bg-rose-100 text-rose-700 border border-rose-300 text-xs font-black transition-colors cursor-pointer"
                          >
                            {isRw ? 'Hakana (Reject)' : 'Reject'}
                          </button>
                          <button
                            type="button"
                            onClick={() => onApproveRecharge(req.id)}
                            className="px-4 py-2 rounded-xl bg-[#059669] hover:bg-[#047857] text-white text-xs font-black uppercase tracking-wider shadow-md transition-colors cursor-pointer"
                          >
                            {isRw ? 'Emeza & Ongeraho (Approve)' : 'Approve & Credit'}
                          </button>
                        </div>
                      )}
                    </div>
                  </div>
                ))}
              </div>
            )}
          </div>
        )}

        {/* TAB 3: WITHDRAWALS / KUBIKUZA QUEUE & RECORDS */}
        {adminTab === 'withdrawals' && (
          <div className="space-y-4 animate-in fade-in duration-200">
            <div className="flex flex-wrap items-center justify-between gap-2">
              <h3 className="font-['Outfit'] font-black text-base uppercase text-[#0f172a]">
                {isRw ? 'Kubikuza (Withdrawals · Pending / Approved / Rejected)' : 'Withdrawal Requests & Records'}
              </h3>
              {onClearAllRecords && withdrawRequests.length > 0 && (
                confirmClearTabRecords === 'withdrawals' ? (
                  <div className="flex items-center gap-1.5">
                    <button
                      type="button"
                      onClick={() => setConfirmClearTabRecords(null)}
                      className="px-3 py-1.5 rounded-xl bg-white border border-[#d1e7dd] text-[#334155] text-xs font-black cursor-pointer"
                    >
                      {isRw ? 'Hagarika' : 'Cancel'}
                    </button>
                    <button
                      type="button"
                      onClick={() => {
                        setConfirmClearTabRecords(null);
                        void onClearAllRecords();
                      }}
                      className="px-3 py-1.5 rounded-xl bg-rose-600 hover:bg-rose-700 text-white text-xs font-black cursor-pointer"
                    >
                      {isRw ? 'Emeza Gusiba' : 'Confirm Clear'}
                    </button>
                  </div>
                ) : (
                  <button
                    type="button"
                    onClick={() => setConfirmClearTabRecords('withdrawals')}
                    className="px-3 py-1.5 rounded-xl bg-rose-50 hover:bg-rose-100 border border-rose-300 text-rose-700 text-xs font-black flex items-center gap-1.5 cursor-pointer"
                  >
                    <Trash2 className="w-3.5 h-3.5" />
                    <span>{isRw ? 'Siba Records' : 'Clear Records'}</span>
                  </button>
                )
              )}
            </div>

            <div className="flex items-center gap-1.5 p-1.5 bg-white border border-[#d1e7dd] rounded-2xl">
              {(
                [
                  { key: 'all', label: `${isRw ? 'Byose' : 'All'} (${withdrawRequests.length})` },
                  { key: 'pending', label: `Pending (${pendingWithdrawals.length})` },
                  { key: 'approved', label: `Approved (${approvedWithdrawals.length})` },
                  { key: 'rejected', label: `Rejected (${rejectedWithdrawals.length})` },
                ] as const
              ).map((tab) => (
                <button
                  key={tab.key}
                  type="button"
                  onClick={() => setWithdrawFilter(tab.key)}
                  className={`flex-1 py-2 px-2 rounded-xl text-xs font-black transition-colors whitespace-nowrap truncate cursor-pointer tabular-nums ${
                    withdrawFilter === tab.key
                      ? 'bg-[#047857] text-white'
                      : 'text-[#475569] hover:bg-[#ecfdf5]'
                  }`}
                >
                  {tab.label}
                </button>
              ))}
            </div>

            {withdrawActionFeedback && (
              <div
                className={`p-3 rounded-2xl text-xs font-black border ${
                  withdrawActionFeedback.tone === 'success'
                    ? 'bg-[#059669] text-white border-[#047857]'
                    : 'bg-rose-50 text-rose-700 border-rose-300'
                }`}
              >
                {withdrawActionFeedback.text}
              </div>
            )}

            {visibleWithdrawals.length === 0 ? (
              <div className="p-8 rounded-3xl bg-white border border-[#d1e7dd] text-center text-sm font-black text-[#475569]">
                {isRw ? 'Nta busabe bwo kubikuza buri muri iki cyiciro.' : 'No withdrawal records in this filter.'}
              </div>
            ) : (
              <div className="space-y-3">
                {visibleWithdrawals.map((w) => (
                  <div
                    key={w.id}
                    className="p-4 rounded-3xl bg-white border border-[#d1e7dd] shadow-sm space-y-3"
                  >
                    <div className="flex items-start justify-between">
                      <div>
                        <div className="flex items-center gap-2 flex-wrap">
                          <span className="text-xs font-black uppercase px-2.5 py-0.5 rounded-full bg-[#ecfdf5] text-[#047857] border border-[#a7f3d0]">
                            {w.paymentMethod.toUpperCase()}
                          </span>
                          {w.gateway === 'paypack' && (
                            <span className="text-[11px] font-black uppercase px-2.5 py-0.5 rounded-full bg-[#047857] text-white">
                              Paypack
                            </span>
                          )}
                          {w.gateway === 'intouch' && (
                            <span className="text-[11px] font-black uppercase px-2.5 py-0.5 rounded-full bg-[#059669] text-white">
                              IntouchPay
                            </span>
                          )}
                          <span className="font-mono font-black text-base text-[#0f172a]">
                            {w.recipientPhone}
                          </span>
                        </div>
                        <span className="text-sm text-[#0f172a] font-black block mt-1">
                          {w.recipientName}
                        </span>
                        <span className="text-xs font-bold text-[#475569]">
                          Konti: <span className="font-mono font-black">{w.userPhone}</span>
                        </span>
                        {w.gatewayMessage && (
                          <span className="text-xs font-bold text-[#059669] block mt-0.5">
                            {w.gatewayStatus ? `[${w.gatewayStatus}] ` : ''}{w.gatewayMessage}
                          </span>
                        )}
                      </div>

                      <div className="text-right">
                        <span className="text-xs font-bold text-[#475569] block tabular-nums">
                          Watse: RWF {w.amount.toLocaleString()} (-{w.fee.toLocaleString()})
                        </span>
                        <span className="font-mono font-black text-lg text-[#047857] block tabular-nums">
                          Ayoherezwa: RWF {w.netAmount.toLocaleString()}
                        </span>
                        <span className="text-xs text-[#64748b] font-mono font-bold">
                          {w.timestamp}
                        </span>
                      </div>
                    </div>

                    <div className="pt-2.5 border-t border-[#f1f7f4] flex flex-wrap items-center justify-between gap-2">
                      {w.status === 'approved' ? (
                        <span className="inline-flex items-center gap-1.5 px-3 py-1 rounded-full bg-[#059669] text-white text-xs font-black">
                          <CheckCircle2 className="w-4 h-4" />
                          <span>
                            {w.reviewedBy ? `${w.reviewedBy}` : isRw ? 'Byemejwe na Admin' : 'Approved by Admin'}
                            {w.reviewedAt ? ` · ${w.reviewedAt}` : ''}
                          </span>
                        </span>
                      ) : w.status === 'rejected' ? (
                        <span className="inline-flex items-center gap-1.5 px-3 py-1 rounded-full bg-rose-50 text-rose-700 border border-rose-300 text-xs font-black">
                          <XCircle className="w-4 h-4" />
                          <span>
                            {isRw ? 'Byanzwe (Rejected)' : 'Rejected'}
                            {w.reviewedAt ? ` · ${w.reviewedAt}` : ''}
                          </span>
                        </span>
                      ) : (
                        <span className="inline-flex items-center gap-1.5 px-3 py-1 rounded-full bg-[#ecfdf5] text-[#047857] border border-[#a7f3d0] text-xs font-black">
                          <Clock className="w-4 h-4" />
                          <span>{isRw ? 'Bitegereje (Pending)' : 'Pending'}</span>
                        </span>
                      )}

                      {w.status === 'pending' && (
                        <div className="flex flex-wrap items-center gap-2">
                          <button
                            type="button"
                            onClick={() => onRejectWithdraw(w.id)}
                            className="px-3.5 py-2 rounded-xl bg-rose-50 hover:bg-rose-100 text-rose-700 border border-rose-300 text-xs font-black transition-colors cursor-pointer"
                          >
                            {isRw ? 'Hakana & Subiza' : 'Reject & Refund'}
                          </button>
                          {onPayWithdrawViaIntouch && (() => {
                            const activeAutoProvider: 'paypack' | 'intouch' =
                              adminSettings.paymentGatewayMode === 'paypack_auto' ||
                              w.gateway === 'paypack'
                                ? 'paypack'
                                : 'intouch';
                            const providerLabel =
                              activeAutoProvider === 'paypack' ? 'Paypack' : 'IntouchPay';
                            return (
                              <button
                                type="button"
                                disabled={payingWithdrawId === w.id}
                                onClick={async () => {
                                  setPayingWithdrawId(w.id);
                                  setWithdrawActionFeedback(null);
                                  try {
                                    const res = await onPayWithdrawViaIntouch(w.id, activeAutoProvider);
                                    setWithdrawActionFeedback({
                                      tone: res?.ok ? 'success' : 'error',
                                      text: res?.ok
                                        ? res.message ||
                                          `Sent RWF ${w.netAmount.toLocaleString()} via ${providerLabel}.`
                                        : res?.error || `${providerLabel} payout failed.`,
                                    });
                                  } finally {
                                    setPayingWithdrawId(null);
                                  }
                                }}
                                className="px-3.5 py-2 rounded-xl bg-[#047857] hover:bg-[#065f46] text-white text-xs font-black uppercase tracking-wider shadow-md transition-colors cursor-pointer disabled:opacity-60 flex items-center gap-1.5"
                              >
                                <Send className="w-3.5 h-3.5" />
                                <span>
                                  {payingWithdrawId === w.id
                                    ? 'Sending...'
                                    : `Pay via ${providerLabel}`}
                                </span>
                              </button>
                            );
                          })()}
                          <button
                            type="button"
                            onClick={() => onApproveWithdraw(w.id)}
                            className="px-4 py-2 rounded-xl bg-[#059669] hover:bg-[#047857] text-white text-xs font-black uppercase tracking-wider shadow-md transition-colors cursor-pointer"
                          >
                            {isRw ? 'Emeza (Manual)' : 'Mark Paid'}
                          </button>
                        </div>
                      )}
                    </div>
                  </div>
                ))}
              </div>
            )}
          </div>
        )}

        {/* TAB 4: USERS MANAGEMENT */}
        {adminTab === 'users' && (
          <div className="space-y-4 animate-in fade-in duration-200">
            <div className="flex flex-wrap items-center justify-between gap-3">
              <div>
                <h3 className="font-['Outfit'] font-black text-base uppercase text-[#0f172a]">
                  {isRw ? 'Gucunga Abanyamuryango' : 'Member Directory'} ({filteredUsers.length})
                </h3>
                <p className="text-xs font-bold text-[#475569]">
                  {isRw
                    ? 'Buri wese wiyandikishije ahita agaragara hano hamwe n’amakuru ye yose.'
                    : 'Every newly registered user appears here automatically with full account details.'}
                </p>
              </div>
              <div className="relative w-56 sm:w-64">
                <input
                  type="text"
                  value={searchUser}
                  onChange={(e) => setSearchUser(e.target.value)}
                  placeholder={isRw ? 'Shakisha numero cyangwa ref...' : 'Search phone or ref...'}
                  className="w-full pl-9 pr-3 py-2 rounded-xl bg-white border border-[#d1e7dd] text-sm font-bold text-[#0f172a] placeholder:text-[#64748b] focus:outline-none focus:border-[#059669]"
                />
                <Search className="w-4 h-4 text-[#059669] absolute left-3 top-1/2 -translate-y-1/2" />
              </div>
            </div>

            <div className="space-y-3">
              {filteredUsers.map((u) => {
                const creditVal = creditAmountInput[u.id] || '';
                const userActiveVips = investments.filter(
                  (inv) => inv.userId === u.id && inv.status === 'active'
                ).length;
                const totalTeam =
                  (u.teamCountLevel1 || 0) + (u.teamCountLevel2 || 0) + (u.teamCountLevel3 || 0);
                return (
                  <div
                    key={u.id}
                    className="p-4 rounded-3xl bg-white border border-[#d1e7dd] shadow-sm space-y-3"
                  >
                    <div className="flex flex-col sm:flex-row sm:items-center justify-between gap-2">
                      <div className="flex items-center gap-3">
                        <div className="w-11 h-11 rounded-2xl bg-[#ecfdf5] text-[#059669] border border-[#a7f3d0] flex items-center justify-center font-black shrink-0">
                          <Users className="w-5 h-5" />
                        </div>
                        <div>
                          <div className="flex items-center gap-2 flex-wrap">
                            <span className="font-mono font-black text-base text-[#0f172a]">
                              {u.phone}
                            </span>
                            <span className="text-xs font-black uppercase px-2.5 py-0.5 rounded-full bg-[#059669] text-white">
                              VIP {u.vipLevel}
                            </span>
                            {u.isAdmin && (
                              <span className="text-xs font-black uppercase px-2.5 py-0.5 rounded-full bg-[#047857] text-white">
                                Admin
                              </span>
                            )}
                            {u.isBanned && (
                              <span className="text-xs font-black uppercase px-2.5 py-0.5 rounded-full bg-rose-600 text-white">
                                Banned
                              </span>
                            )}
                          </div>
                          <div className="text-xs font-bold text-[#475569] font-mono flex flex-wrap items-center gap-x-2.5 gap-y-0.5 mt-0.5">
                            <span>Ref: {u.referralCode}</span>
                            {u.referredBy && (
                              <span className="text-[#059669]">Invited by: {u.referredBy}</span>
                            )}
                            <span>Team: {totalTeam} (L1:{u.teamCountLevel1 || 0})</span>
                            {u.createdAt && <span>Joined: {u.createdAt}</span>}
                          </div>
                        </div>
                      </div>

                      <div className="flex items-center gap-3 text-left sm:text-right">
                        <div>
                          <span className="text-xs text-[#475569] block uppercase font-black">
                            {isRw ? 'Amafaranga Ariho' : 'Balance'}
                          </span>
                          <span className="font-mono font-black text-[#059669] text-lg tabular-nums">
                            RWF {u.balance.toLocaleString()}
                          </span>
                        </div>
                      </div>
                    </div>

                    {/* Member Metrics Row */}
                    <div className="grid grid-cols-2 sm:grid-cols-4 gap-2 pt-2 border-t border-[#f1f7f4]">
                      <div className="p-2 rounded-xl bg-[#f1f7f4] border border-[#d1e7dd]">
                        <span className="text-[11px] font-bold text-[#475569] block">
                          {isRw ? 'Yabikije (Deposits)' : 'Total Deposited'}
                        </span>
                        <span className="font-mono font-black text-xs text-[#059669] tabular-nums">
                          RWF {(u.totalRecharged || 0).toLocaleString()}
                        </span>
                      </div>
                      <div className="p-2 rounded-xl bg-[#f1f7f4] border border-[#d1e7dd]">
                        <span className="text-[11px] font-bold text-[#475569] block">
                          {isRw ? 'Inyungu Yose' : 'Total Income'}
                        </span>
                        <span className="font-mono font-black text-xs text-[#047857] tabular-nums">
                          RWF {(u.totalIncome || 0).toLocaleString()}
                        </span>
                      </div>
                      <div className="p-2 rounded-xl bg-[#f1f7f4] border border-[#d1e7dd]">
                        <span className="text-[11px] font-bold text-[#475569] block">
                          {isRw ? 'Yabikuje (Withdrawn)' : 'Total Withdrawn'}
                        </span>
                        <span className="font-mono font-black text-xs text-[#0f172a] tabular-nums">
                          RWF {(u.totalWithdrawn || 0).toLocaleString()}
                        </span>
                      </div>
                      <div className="p-2 rounded-xl bg-[#f1f7f4] border border-[#d1e7dd]">
                        <span className="text-[11px] font-bold text-[#475569] block">
                          {isRw ? 'VIPs Zikora / Payout' : 'Active VIPs / Payout'}
                        </span>
                        <span className="font-mono font-black text-xs text-[#0f172a] truncate block">
                          {userActiveVips} VIP{u.payoutPhone ? ` · ${u.payoutMethod?.toUpperCase()} ${u.payoutPhone}` : ''}
                        </span>
                      </div>
                    </div>

                    {/* Quick Admin Actions on User */}
                    <div className="pt-2.5 border-t border-[#f1f7f4] flex flex-wrap items-center justify-between gap-2">
                      {/* Manual Balance Credit */}
                      <div className="flex items-center gap-1.5">
                        <input
                          type="number"
                          placeholder="RWF amount"
                          value={creditVal}
                          onChange={(e) =>
                            setCreditAmountInput({ ...creditAmountInput, [u.id]: e.target.value })
                          }
                          className="w-28 px-2.5 py-1.5 rounded-lg bg-[#f1f7f4] border border-[#d1e7dd] text-xs font-mono font-black text-[#0f172a] focus:outline-none focus:border-[#059669]"
                        />
                        <button
                          type="button"
                          onClick={() => {
                            const amt = parseInt(creditVal, 10);
                            if (!isNaN(amt) && amt !== 0) {
                              onManualCreditUser(u.id, amt);
                              setCreditAmountInput({ ...creditAmountInput, [u.id]: '' });
                            }
                          }}
                          className="px-3 py-1.5 rounded-lg bg-[#059669] hover:bg-[#047857] text-white font-black text-xs uppercase cursor-pointer"
                        >
                          + Credit
                        </button>
                      </div>

                      {/* VIP changer */}
                      <div className="flex items-center gap-1.5 text-xs">
                        <span className="text-[#475569] font-black text-xs">VIP:</span>
                        <select
                          value={u.vipLevel}
                          onChange={(e) => onUpdateUserVip(u.id, parseInt(e.target.value, 10))}
                          className="px-2.5 py-1.5 rounded-lg bg-[#ecfdf5] border border-[#a7f3d0] text-[#047857] text-xs font-black"
                        >
                          {[0, 1, 2, 3, 4, 5, 6, 7, 8, 9, 10].map((lvl) => (
                            <option key={lvl} value={lvl}>
                              VIP {lvl}
                            </option>
                          ))}
                        </select>
                      </div>

                      {/* Ban toggle */}
                      <button
                        type="button"
                        onClick={() => onToggleUserBan(u.id)}
                        className={`px-3 py-1.5 rounded-lg text-xs font-black border transition-colors cursor-pointer ${
                          u.isBanned
                            ? 'bg-[#059669] text-white border-[#059669]'
                            : 'bg-rose-50 text-rose-700 border-rose-300'
                        }`}
                      >
                        {u.isBanned ? 'Unban' : 'Freeze/Ban'}
                      </button>
                    </div>
                  </div>
                );
              })}
            </div>
          </div>
        )}

        {/* TAB 5: VIP TASKS & PACKAGES */}
        {adminTab === 'vips' && (
          <div className="space-y-4 animate-in fade-in duration-200">
            <h3 className="font-['Outfit'] font-black text-base uppercase text-[#0f172a]">
              {isRw ? 'Guhindura Inyungu za VIP 1 kugeza kuri 10' : 'Configure VIP 1–10 Return Rates'}
            </h3>

            <div className="grid grid-cols-1 sm:grid-cols-2 gap-3.5">
              {products.map((p) => (
                <div
                  key={p.id}
                  className="p-4 rounded-3xl bg-white border border-[#d1e7dd] shadow-sm space-y-3"
                >
                  <div className="flex items-center justify-between gap-2">
                    <span className="text-sm font-black text-[#0f172a] uppercase">
                      VIP {p.vipLevel} - {p.nameRw}
                    </span>
                    <span className="font-mono font-black text-xs text-[#047857] bg-[#ecfdf5] px-2.5 py-0.5 rounded-full border border-[#a7f3d0] tabular-nums">
                      RWF {p.price.toLocaleString()}
                    </span>
                  </div>

                  <div>
                    <label className="text-xs font-extrabold text-[#475569] block mb-1">
                      {isRw ? 'Inyungu ya buri munsi (RWF):' : 'Daily return (RWF):'}
                    </label>
                    <div className="flex items-center gap-2">
                      <input
                        type="number"
                        value={vipDailyInputs[p.id] ?? String(p.dailyIncome)}
                        onChange={(e) =>
                          setVipDailyInputs((prev) => ({ ...prev, [p.id]: e.target.value }))
                        }
                        className="flex-1 px-3 py-2 rounded-xl bg-[#f1f7f4] border border-[#d1e7dd] font-mono font-black text-[#059669] text-sm focus:outline-none focus:border-[#059669]"
                      />
                      <button
                        type="button"
                        onClick={() => {
                          const raw = vipDailyInputs[p.id] ?? String(p.dailyIncome);
                          const val = parseInt(raw, 10);
                          if (!isNaN(val) && val > 0) {
                            onUpdateProductDailyIncome(p.id, val);
                            setSavedVipId(p.id);
                            setTimeout(() => setSavedVipId((cur) => (cur === p.id ? null : cur)), 2000);
                          }
                        }}
                        className="px-3.5 py-2 rounded-xl bg-gradient-to-r from-[#059669] to-[#047857] hover:from-[#047857] hover:to-[#065f46] text-white font-black text-xs uppercase cursor-pointer flex items-center gap-1 shrink-0"
                      >
                        {savedVipId === p.id ? (
                          <>
                            <Check className="w-4 h-4" />
                            <span>{isRw ? 'Byabitswe' : 'Saved'}</span>
                          </>
                        ) : (
                          <>
                            <Save className="w-4 h-4" />
                            <span>{isRw ? 'Bika' : 'Save'}</span>
                          </>
                        )}
                      </button>
                    </div>
                  </div>
                </div>
              ))}
            </div>
          </div>
        )}

        {/* TAB 6: GIFT CODES (COMPANY REDEMPTION CODES) */}
        {adminTab === 'giftcodes' && (
          <div className="space-y-4 animate-in fade-in duration-200">
            {/* Header Banner */}
            <div className="p-5 rounded-3xl bg-gradient-to-r from-[#059669] to-[#047857] text-white border border-[#a7f3d0] flex flex-col sm:flex-row sm:items-center justify-between gap-3 shadow-lg">
              <div className="flex items-start gap-3">
                <div className="w-12 h-12 rounded-2xl bg-white flex items-center justify-center shrink-0 shadow-md text-[#059669] font-black">
                  <Gift className="w-6 h-6" />
                </div>
                <div>
                  <div className="flex items-center gap-2 flex-wrap">
                    <h3 className="font-black text-base sm:text-lg text-white font-['Outfit'] uppercase">
                      {isRw ? "Kode z'Impano za Walmart" : 'Walmart Official Gift Codes'}
                    </h3>
                    <span className="text-[11px] font-black px-2.5 py-0.5 rounded-full bg-white text-[#059669] uppercase">
                      Company Direct
                    </span>
                  </div>
                  <p className="text-xs font-bold text-[#d1fae5] mt-1 max-w-xl leading-relaxed">
                    {isRw
                      ? "Izi nizo kode zonyine zemewe kandi zikora kuri system. Buri kode mukoze hano niyo izajya icungurwa n'abanyamuryango ba Walmart."
                      : 'These are the official company-issued gift codes. Only codes created here are valid and redeemable by members.'}
                  </p>
                </div>
              </div>

              <div className="flex sm:flex-col items-center sm:items-end justify-between border-t sm:border-t-0 pt-2 sm:pt-0 border-white/20 gap-1 text-xs">
                <span className="text-[#d1fae5] text-xs font-extrabold">{isRw ? 'Kode Zikora:' : 'Active Codes:'}</span>
                <span className="text-lg font-black text-white font-mono">
                  {redemptionCodes.filter((c) => c.isActive).length} / {redemptionCodes.length}
                </span>
              </div>
            </div>

            {/* Creation Form Card */}
            <div className="p-5 rounded-3xl bg-white border border-[#d1e7dd] space-y-4 shadow-sm">
              <div className="flex items-center justify-between">
                <div className="flex items-center gap-2">
                  <PlusCircle className="w-5 h-5 text-[#059669]" />
                  <h4 className="font-black text-base text-[#0f172a] font-['Outfit'] uppercase tracking-wider">
                    {isRw ? 'Kora Kode Nshya ya Company' : 'Generate New Company Gift Code'}
                  </h4>
                </div>
                <button
                  type="button"
                  onClick={handleGenerateRandomCode}
                  className="px-3 py-1.5 rounded-xl bg-[#ecfdf5] hover:bg-[#d1fae5] text-[#059669] border border-[#059669] text-xs font-black flex items-center gap-1.5 transition-colors cursor-pointer"
                >
                  <Sparkles className="w-3.5 h-3.5 text-[#059669]" />
                  <span>{isRw ? 'Kora Yikora (Random)' : 'Generate Random'}</span>
                </button>
              </div>

              {codeSuccessMsg && (
                <div className="p-3.5 rounded-2xl bg-[#ecfdf5] border border-[#059669] text-[#059669] text-xs font-black flex items-center gap-2 animate-in zoom-in-95">
                  <CheckCircle2 className="w-4 h-4 text-[#059669] shrink-0" />
                  <span>{codeSuccessMsg}</span>
                </div>
              )}

              <form onSubmit={handleCreateCode} className="space-y-3.5">
                <div className="grid grid-cols-1 sm:grid-cols-3 gap-3">
                  <div>
                    <label className="text-xs font-black text-[#475569] block mb-1 uppercase tracking-wider">
                      {isRw ? 'Izina rya Kode:' : 'Code String:'}
                    </label>
                    <div className="relative">
                      <input
                        type="text"
                        value={newCodeName}
                        onChange={(e) => setNewCodeName(e.target.value.toUpperCase())}
                        placeholder="WALMART-2026"
                        className="w-full pl-3 pr-8 py-2.5 rounded-xl bg-[#f1f7f4] border border-[#d1e7dd] text-[#0f172a] font-mono font-black text-sm uppercase tracking-wider focus:outline-none focus:border-[#059669]"
                        required
                      />
                      <Tag className="w-4 h-4 text-[#059669] absolute right-2.5 top-1/2 -translate-y-1/2" />
                    </div>
                  </div>

                  <div>
                    <label className="text-xs font-black text-[#475569] block mb-1 uppercase tracking-wider">
                      {isRw ? 'Amafaranga (RWF):' : 'Amount (RWF):'}
                    </label>
                    <input
                      type="number"
                      value={newCodeAmount}
                      onChange={(e) => setNewCodeAmount(e.target.value)}
                      placeholder="2000"
                      min="100"
                      step="100"
                      className="w-full px-3 py-2.5 rounded-xl bg-[#f1f7f4] border border-[#d1e7dd] text-[#059669] font-mono font-black text-sm focus:outline-none focus:border-[#059669]"
                      required
                    />
                  </div>

                  <div>
                    <label className="text-xs font-black text-[#475569] block mb-1 uppercase tracking-wider">
                      {isRw ? "Umubare w'abayikoresha:" : 'Max Redemptions:'}
                    </label>
                    <input
                      type="number"
                      value={newCodeMaxUses}
                      onChange={(e) => setNewCodeMaxUses(e.target.value)}
                      placeholder="100"
                      min="1"
                      className="w-full px-3 py-2.5 rounded-xl bg-[#f1f7f4] border border-[#d1e7dd] text-[#0f172a] font-mono font-black text-sm focus:outline-none focus:border-[#059669]"
                      required
                    />
                  </div>
                </div>

                <div className="flex items-center gap-2 flex-wrap text-xs">
                  <span className="text-[#475569] font-black uppercase mr-1">{isRw ? 'Amahitamo:' : 'Presets:'}</span>
                  {[500, 1000, 2000, 4000, 5000, 10000].map((preset) => (
                    <button
                      key={preset}
                      type="button"
                      onClick={() => setNewCodeAmount(preset.toString())}
                      className={`px-2.5 py-1 rounded-lg border text-xs font-mono font-black transition-colors cursor-pointer ${
                        newCodeAmount === preset.toString()
                          ? 'bg-[#059669] text-white border-[#059669]'
                          : 'bg-[#f1f7f4] text-[#334155] border-[#d1e7dd]'
                      }`}
                    >
                      {preset.toLocaleString()} RWF
                    </button>
                  ))}
                </div>

                <div>
                  <label className="text-xs font-black text-[#475569] block mb-1 uppercase tracking-wider">
                    {isRw ? "Ubusobanuro bw'Iki gikorwa (Description):" : 'Campaign Description:'}
                  </label>
                  <input
                    type="text"
                    value={newCodeDescRw}
                    onChange={(e) => setNewCodeDescRw(e.target.value)}
                    placeholder={isRw ? "urugero: Impano y'abanyamuryango ba Telegram" : 'e.g. Weekend VIP Community Gift'}
                    className="w-full px-3 py-2.5 rounded-xl bg-[#f1f7f4] border border-[#d1e7dd] text-[#0f172a] font-bold text-sm focus:outline-none focus:border-[#059669]"
                  />
                </div>

                <button
                  type="submit"
                  className="w-full py-3.5 rounded-2xl bg-gradient-to-r from-[#059669] to-[#047857] hover:from-[#047857] hover:to-[#065f46] text-white font-black text-sm uppercase tracking-wider shadow-lg shadow-[#059669]/15 flex items-center justify-center gap-2 active:scale-98 transition-all cursor-pointer"
                >
                  <PlusCircle className="w-5 h-5" />
                  <span>{isRw ? 'EMEZA & TANGIZA IYI KODE YA COMPANY' : 'CREATE & LAUNCH COMPANY CODE'}</span>
                </button>
              </form>
            </div>

            {/* List */}
            <div className="p-5 rounded-3xl bg-white border border-[#d1e7dd] space-y-3 shadow-sm">
              <div className="flex items-center justify-between">
                <div className="flex items-center gap-2">
                  <Tag className="w-5 h-5 text-[#059669]" />
                  <h4 className="font-black text-base text-[#0f172a] font-['Outfit'] uppercase">
                    {isRw ? 'Urutonde rwa Kode za Company Ziriho' : 'Company Gift Codes Directory'}
                  </h4>
                </div>
                <span className="text-xs text-[#475569] font-mono font-black">
                  {redemptionCodes.length} {isRw ? 'zose' : 'total'}
                </span>
              </div>

              {redemptionCodes.length === 0 ? (
                <div className="p-8 rounded-2xl bg-[#f1f7f4] border border-[#d1e7dd] text-center space-y-2">
                  <Gift className="w-9 h-9 text-[#059669] mx-auto" />
                  <p className="text-sm font-black text-[#0f172a]">
                    {isRw ? 'Nta kode ya company irashyirwaho ubu.' : 'No company gift codes currently exist.'}
                  </p>
                  <p className="text-xs font-bold text-[#475569] max-w-sm mx-auto">
                    {isRw
                      ? 'Uzuza imbonerahamwe iri hejuru maze ukore kode nshya abanyamuryango bazajya bahabwa.'
                      : 'Use the form above to generate fresh official vouchers.'}
                  </p>
                </div>
              ) : (
                <div className="grid grid-cols-1 md:grid-cols-2 gap-3">
                  {redemptionCodes.map((item) => {
                    const percentUsed = item.maxUses ? Math.min(100, Math.round((item.usedCount / item.maxUses) * 100)) : 0;
                    const isCopied = copiedCodeId === item.id;

                    return (
                      <div
                        key={item.id}
                        className={`p-4 rounded-2xl border transition-all space-y-2.5 ${
                          item.isActive
                            ? 'bg-[#f1f7f4] border-[#a7f3d0] shadow-sm'
                            : 'bg-white border-[#d1e7dd] opacity-70'
                        }`}
                      >
                        <div className="flex items-start justify-between gap-2">
                          <div>
                            <div className="flex items-center gap-2">
                              <span className="font-mono font-black text-base text-[#0f172a] tracking-wider">
                                {item.code}
                              </span>
                              <span
                                className={`text-[10px] font-black uppercase px-2 py-0.5 rounded-full ${
                                  item.isActive
                                    ? 'bg-[#059669] text-white'
                                    : 'bg-[#e2e8f0] text-[#475569]'
                                }`}
                              >
                                {item.isActive ? (isRw ? 'Iremewe' : 'Active') : (isRw ? 'Yahagaritswe' : 'Paused')}
                              </span>
                            </div>
                            <span className="text-xs font-bold text-[#475569] block mt-0.5">
                              {item.createdAt ? `Yatangiye: ${item.createdAt}` : 'Company Code'}
                            </span>
                          </div>

                          <div className="text-right">
                            <span className="font-mono font-black text-base text-[#059669] block tabular-nums">
                              RWF {item.amount.toLocaleString()}
                            </span>
                            <span className="text-xs text-[#475569] font-mono font-bold tabular-nums">
                              {item.usedCount} / {item.maxUses || '∞'} {isRw ? 'yakoreshejwe' : 'claimed'}
                            </span>
                          </div>
                        </div>

                        {item.maxUses && (
                          <div className="w-full bg-[#d1e7dd] rounded-full h-2 overflow-hidden">
                            <div
                              className="bg-gradient-to-r from-[#059669] to-[#047857] h-full rounded-full transition-all"
                              style={{ width: `${percentUsed}%` }}
                            />
                          </div>
                        )}

                        <p className="text-xs font-bold text-[#334155] line-clamp-1">
                          {isRw ? item.descriptionRw : item.descriptionEn}
                        </p>

                        <div className="pt-2 border-t border-[#d1e7dd] flex items-center justify-between gap-2">
                          <button
                            type="button"
                            onClick={() => handleCopyCode(item.code, item.id)}
                            className={`px-3 py-1.5 rounded-xl text-xs font-black flex items-center gap-1.5 transition-all cursor-pointer ${
                              isCopied
                                ? 'bg-[#059669] text-white'
                                : 'bg-white hover:bg-[#ecfdf5] text-[#059669] border border-[#a7f3d0]'
                            }`}
                          >
                            {isCopied ? (
                              <>
                                <Check className="w-3.5 h-3.5" />
                                <span>{isRw ? 'Yanakopewe!' : 'Copied!'}</span>
                              </>
                            ) : (
                              <>
                                <Copy className="w-3.5 h-3.5 text-[#059669]" />
                                <span>{isRw ? 'Koporora Kode' : 'Copy Code'}</span>
                              </>
                            )}
                          </button>

                          <div className="flex items-center gap-1.5">
                            <button
                              type="button"
                              onClick={() => onToggleRedemptionCode(item.id)}
                              className="px-2.5 py-1.5 rounded-xl bg-white hover:bg-[#ecfdf5] border border-[#a7f3d0] text-xs font-black text-[#047857] transition-colors cursor-pointer"
                            >
                              {item.isActive ? (isRw ? 'Hagarika' : 'Pause') : (isRw ? 'Kora' : 'Activate')}
                            </button>

                            {deleteCodeConfirmId === item.id ? (
                              <div className="flex items-center gap-1">
                                <button
                                  type="button"
                                  onClick={() => setDeleteCodeConfirmId(null)}
                                  className="px-2 py-1 rounded-lg bg-white border border-[#d1e7dd] text-[#334155] text-xs font-black cursor-pointer"
                                >
                                  {isRw ? 'Oya' : 'No'}
                                </button>
                                <button
                                  type="button"
                                  onClick={() => {
                                    onDeleteRedemptionCode(item.id);
                                    setDeleteCodeConfirmId(null);
                                  }}
                                  className="px-2 py-1 rounded-lg bg-rose-600 text-white text-xs font-black cursor-pointer"
                                >
                                  {isRw ? 'Siba' : 'Delete'}
                                </button>
                              </div>
                            ) : (
                              <button
                                type="button"
                                onClick={() => setDeleteCodeConfirmId(item.id)}
                                className="p-1.5 rounded-xl bg-rose-50 hover:bg-rose-100 text-rose-600 border border-rose-300 transition-colors cursor-pointer"
                                title="Siba"
                              >
                                <Trash2 className="w-4 h-4" />
                              </button>
                            )}
                          </div>
                        </div>
                      </div>
                    );
                  })}
                </div>
              )}
            </div>
          </div>
        )}

        {/* TAB 7: SETTINGS & PAYMENT NUMBERS */}
        {adminTab === 'settings' && (
          <div className="p-5 rounded-3xl bg-white border border-[#d1e7dd] space-y-4 shadow-sm animate-in fade-in duration-200">
            <div className="flex items-center gap-2">
              <Settings className="w-5 h-5 text-[#059669]" />
              <h3 className="font-['Outfit'] font-black text-base uppercase text-[#0f172a]">
                {isRw ? "Numero zo Kubitsaho n'Imikorere ya Sisitemu" : 'Gateway Payment Numbers & System Settings'}
              </h3>
            </div>

            {settingsSaved && (
              <div className="p-3.5 rounded-2xl bg-[#059669] text-white text-xs font-black flex items-center gap-2">
                <CheckCircle2 className="w-4 h-4 text-white" />
                <span>{isRw ? 'Ibyahinduwe byabitswe neza!' : 'Settings updated successfully!'}</span>
              </div>
            )}

            <form onSubmit={handleSaveSettings} className="space-y-4">
              {/* Payment Numbers */}
              <div className="p-4 rounded-2xl bg-[#f1f7f4] border border-[#d1e7dd] space-y-3">
                <span className="text-xs font-black text-[#059669] uppercase tracking-wider block">
                  {isRw ? 'Numero zikoreshwa mu kubitsa (MTN & Airtel)' : 'Official Deposit Numbers'}
                </span>

                <div className="grid grid-cols-1 sm:grid-cols-2 gap-3">
                  <div>
                    <label className="text-xs font-black text-[#475569] block mb-1">
                      MTN Mobile Money Number:
                    </label>
                    <input
                      type="text"
                      value={mtnNumberInput}
                      onChange={(e) => setMtnNumberInput(e.target.value)}
                      placeholder="0793002388"
                      className="w-full px-3.5 py-2.5 rounded-xl bg-white border border-[#d1e7dd] font-mono font-black text-[#0f172a] text-base focus:outline-none focus:border-[#059669]"
                      required
                    />
                  </div>

                  <div>
                    <label className="text-xs font-black text-[#475569] block mb-1">
                      Airtel Money Number:
                    </label>
                    <input
                      type="text"
                      value={airtelNumberInput}
                      onChange={(e) => setAirtelNumberInput(e.target.value)}
                      placeholder="0793002388"
                      className="w-full px-3.5 py-2.5 rounded-xl bg-white border border-[#d1e7dd] font-mono font-black text-[#0f172a] text-base focus:outline-none focus:border-[#059669]"
                      required
                    />
                  </div>
                </div>
              </div>

              {/* Thresholds */}
              <div className="grid grid-cols-1 sm:grid-cols-3 gap-3">
                <div>
                  <label className="text-xs font-black text-[#475569] block mb-1">
                    {isRw ? 'Amafaranga make yo kubitsa (Min Deposit):' : 'Min Deposit (RWF):'}
                  </label>
                  <input
                    type="number"
                    min={100}
                    value={minDepositInput}
                    onChange={(e) => setMinDepositInput(e.target.value)}
                    className="w-full px-3.5 py-2.5 rounded-xl bg-[#f1f7f4] border border-[#d1e7dd] font-mono font-black text-[#059669] text-sm focus:outline-none focus:border-[#059669]"
                    required
                  />
                </div>

                <div>
                  <label className="text-xs font-black text-[#475569] block mb-1">
                    {isRw ? 'Amafaranga make yo kubikuza (Min Withdrawal):' : 'Min Withdrawal (RWF):'}
                  </label>
                  <input
                    type="number"
                    min={100}
                    value={minWithdrawInput}
                    onChange={(e) => setMinWithdrawInput(e.target.value)}
                    className="w-full px-3.5 py-2.5 rounded-xl bg-[#f1f7f4] border border-[#d1e7dd] font-mono font-black text-[#047857] text-sm focus:outline-none focus:border-[#047857]"
                    required
                  />
                </div>

                <div>
                  <label className="text-xs font-black text-[#475569] block mb-1">
                    {isRw ? 'Ikiguzi cyo kubikuza (Withdraw Fee %):' : 'Withdrawal Fee (%):'}
                  </label>
                  <input
                    type="number"
                    min={0}
                    max={100}
                    step="0.5"
                    value={withdrawFeeInput}
                    onChange={(e) => setWithdrawFeeInput(e.target.value)}
                    className="w-full px-3.5 py-2.5 rounded-xl bg-[#f1f7f4] border border-[#d1e7dd] font-mono font-black text-[#0f172a] text-sm focus:outline-none focus:border-[#059669]"
                    required
                  />
                </div>
              </div>

              {/* Telegram Group, Channel & Support Team URLs */}
              <div className="p-4 rounded-2xl bg-[#f1f7f4] border border-[#d1e7dd] space-y-3">
                <span className="text-xs font-black text-[#059669] uppercase tracking-wider block">
                  {isRw
                    ? 'Aho bashakira Ubufasha (Telegram Group, Channel & Support Team)'
                    : 'Help Links (Telegram Group, Channel & Support Team)'}
                </span>

                <div className="grid grid-cols-1 sm:grid-cols-3 gap-3">
                  <div>
                    <label className="text-xs font-black text-[#475569] block mb-1">
                      Telegram Group Link:
                    </label>
                    <input
                      type="url"
                      value={telegramGroupInput}
                      onChange={(e) => setTelegramGroupInput(e.target.value)}
                      placeholder="https://t.me/walmart_group_chat"
                      className="w-full px-3 py-2.5 rounded-xl bg-white border border-[#d1e7dd] font-mono font-bold text-[#0f172a] text-xs focus:outline-none focus:border-[#059669]"
                      required
                    />
                  </div>
                  <div>
                    <label className="text-xs font-black text-[#475569] block mb-1">
                      Telegram Channel Link:
                    </label>
                    <input
                      type="url"
                      value={telegramChannelInput}
                      onChange={(e) => setTelegramChannelInput(e.target.value)}
                      placeholder="https://t.me/walmart_channel"
                      className="w-full px-3 py-2.5 rounded-xl bg-white border border-[#d1e7dd] font-mono font-bold text-[#0f172a] text-xs focus:outline-none focus:border-[#059669]"
                      required
                    />
                  </div>
                  <div>
                    <label className="text-xs font-black text-[#475569] block mb-1">
                      Support Team Link:
                    </label>
                    <input
                      type="url"
                      value={telegramSupportInput}
                      onChange={(e) => setTelegramSupportInput(e.target.value)}
                      placeholder="https://t.me/Walmart_support"
                      className="w-full px-3 py-2.5 rounded-xl bg-white border border-[#d1e7dd] font-mono font-bold text-[#0f172a] text-xs focus:outline-none focus:border-[#059669]"
                      required
                    />
                  </div>
                </div>
              </div>

              {/* Broadcast announcement */}
              <div>
                <label className="text-xs font-black text-[#475569] block mb-1">
                  {isRw ? "Itangazo ry'Ubuyobozi (Broadcast Banner):" : 'Official Broadcast Message:'}
                </label>
                <textarea
                  value={broadcastInput}
                  onChange={(e) => setBroadcastInput(e.target.value)}
                  rows={3}
                  className="w-full px-3.5 py-2.5 rounded-xl bg-[#f1f7f4] border border-[#d1e7dd] text-[#0f172a] font-bold text-sm focus:outline-none focus:border-[#059669]"
                  required
                />
              </div>

              <button
                type="submit"
                className="w-full py-3.5 rounded-2xl bg-gradient-to-r from-[#059669] to-[#047857] hover:from-[#047857] hover:to-[#065f46] text-white font-black text-sm uppercase tracking-wider shadow-lg shadow-[#059669]/15 active:scale-98 transition-all flex items-center justify-center gap-2 cursor-pointer"
              >
                <Save className="w-5 h-5" />
                <span>{isRw ? 'BIKA IMPINDUKA ZA SISTEMU' : 'SAVE SYSTEM CONFIGURATION'}</span>
              </button>
            </form>
          </div>
        )}
      </main>
    </div>
  );
};
