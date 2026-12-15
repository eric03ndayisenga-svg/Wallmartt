import React, { useState, useEffect, useMemo, useRef } from 'react';
import {
  X,
  Loader2,
  RefreshCw,
  ArrowLeft,
  Zap,
  CheckCircle2,
  Wallet,
  Menu,
  Clock,
  Smartphone,
} from 'lucide-react';
import { Language, AdminSettings, RechargeRequest } from '../types';

interface DepositModalProps {
  isOpen: boolean;
  onClose: () => void;
  onSubmitRecharge: (
    amount: number,
    method: 'mtn' | 'airtel',
    senderPhone: string,
    txId: string
  ) => Promise<RechargeRequest | null | void> | void;
  onInitiateIntouchRecharge?: (
    amount: number,
    method: 'mtn' | 'airtel',
    senderPhone: string
  ) => Promise<RechargeRequest | null | void>;
  onCheckIntouchStatus?: (rechargeId: string) => Promise<RechargeRequest | null | void>;
  onRefreshStatus?: () => Promise<void> | void;
  adminSettings: AdminSettings;
  language: Language;
  userBalance?: number;
  userPhone?: string;
  rechargeRequests?: RechargeRequest[];
}

function normalizeRwandaPhone(raw: string): string {
  let clean = raw.trim().replace(/[\s\-()]+/g, '');
  if (clean.startsWith('+250')) {
    clean = '0' + clean.slice(4);
  } else if (clean.startsWith('250') && clean.length >= 12) {
    clean = '0' + clean.slice(3);
  } else if (clean.length === 9 && clean.startsWith('7')) {
    clean = '0' + clean;
  }
  return clean;
}

function detectMoMoNetwork(phone: string): 'mtn' | 'airtel' {
  const clean = normalizeRwandaPhone(phone);
  return /^07[23]/.test(clean) ? 'airtel' : 'mtn';
}

const MosaicGridIcon: React.FC<{ className?: string }> = ({ className = 'w-3.5 h-3.5' }) => (
  <svg viewBox="0 0 16 16" fill="currentColor" aria-hidden="true" className={className}>
    <rect x="1" y="1" width="3.5" height="3.5" rx="0.5" />
    <rect x="6.25" y="1" width="3.5" height="3.5" rx="0.5" opacity="0.55" />
    <rect x="11.5" y="1" width="3.5" height="3.5" rx="0.5" />
    <rect x="1" y="6.25" width="3.5" height="3.5" rx="0.5" opacity="0.7" />
    <rect x="6.25" y="6.25" width="3.5" height="3.5" rx="0.5" />
    <rect x="11.5" y="6.25" width="3.5" height="3.5" rx="0.5" opacity="0.55" />
    <rect x="1" y="11.5" width="3.5" height="3.5" rx="0.5" />
    <rect x="6.25" y="11.5" width="3.5" height="3.5" rx="0.5" opacity="0.7" />
    <rect x="11.5" y="11.5" width="3.5" height="3.5" rx="0.5" />
  </svg>
);

export const DepositModal: React.FC<DepositModalProps> = ({
  isOpen,
  onClose,
  onSubmitRecharge,
  onInitiateIntouchRecharge,
  onCheckIntouchStatus,
  onRefreshStatus,
  adminSettings,
  language,
  userBalance = 0,
  userPhone = '',
  rechargeRequests = [],
}) => {
  const isRw = language === 'rw';
  const minDeposit = Math.max(1000, adminSettings.minDeposit || 1000);
  const isIntouchActive =
    (adminSettings.paymentGatewayMode === 'intouch_auto' ||
      adminSettings.paymentGatewayMode === 'paypack_auto') &&
    Boolean(onInitiateIntouchRecharge);

  const [selectedAmount, setSelectedAmount] = useState<number>(0);
  const [customAmount, setCustomAmount] = useState<string>('');
  const [paymentNumber, setPaymentNumber] = useState<string>(
    userPhone ? normalizeRwandaPhone(userPhone) : ''
  );
  const [error, setError] = useState<string | null>(null);
  const [confirmError, setConfirmError] = useState<string | null>(null);
  const [showConfirmDialog, setShowConfirmDialog] = useState<boolean>(false);
  const [isSubmitting, setIsSubmitting] = useState<boolean>(false);
  const [isRefreshing, setIsRefreshing] = useState<boolean>(false);
  const [modalView, setModalView] = useState<'form' | 'checkout'>('form');
  const [activeCheckoutReq, setActiveCheckoutReq] = useState<RechargeRequest | null>(null);
  const [secondsLeft, setSecondsLeft] = useState<number>(300);
  const wasOpenRef = useRef<boolean>(false);

  const hasValidUserPhone = useMemo(
    () => /^07[2389]\d{7}$/.test(normalizeRwandaPhone(userPhone)),
    [userPhone]
  );

  useEffect(() => {
    if (isOpen && !wasOpenRef.current) {
      setSelectedAmount(0);
      setCustomAmount('');
      setPaymentNumber(userPhone ? normalizeRwandaPhone(userPhone) : '');
      setError(null);
      setConfirmError(null);
      setShowConfirmDialog(false);
      setIsSubmitting(false);
      setIsRefreshing(false);
      setModalView('form');
      setActiveCheckoutReq(null);
      setSecondsLeft(300);
    }
    wasOpenRef.current = isOpen;
  }, [isOpen, userPhone]);

  useEffect(() => {
    if (!isOpen || modalView !== 'checkout') return;
    const timer = setInterval(() => {
      setSecondsLeft((prev) => (prev > 0 ? prev - 1 : 0));
    }, 1000);
    return () => clearInterval(timer);
  }, [isOpen, modalView]);

  const liveCheckoutReq = useMemo(() => {
    if (!activeCheckoutReq) return null;
    return rechargeRequests.find((r) => r.id === activeCheckoutReq.id) || activeCheckoutReq;
  }, [activeCheckoutReq, rechargeRequests]);

  useEffect(() => {
    if (
      !isOpen ||
      modalView !== 'checkout' ||
      !liveCheckoutReq ||
      (liveCheckoutReq.gateway !== 'intouch' && liveCheckoutReq.gateway !== 'paypack') ||
      liveCheckoutReq.status !== 'pending' ||
      !onCheckIntouchStatus
    ) {
      return;
    }
    const poll = setInterval(() => {
      void onCheckIntouchStatus(liveCheckoutReq.id).then((updated) => {
        if (updated) setActiveCheckoutReq(updated);
      });
    }, 4000);
    return () => clearInterval(poll);
  }, [
    isOpen,
    modalView,
    liveCheckoutReq?.id,
    liveCheckoutReq?.gateway,
    liveCheckoutReq?.status,
    onCheckIntouchStatus,
  ]);

  if (!isOpen) return null;

  const presetAmounts = [1000, 3500, 6000, 12500, 25000, 45000, 95000, 600000];
  const parsedAmount = parseInt(customAmount, 10);
  const isAmountValid = !isNaN(parsedAmount) && parsedAmount >= minDeposit;

  const handleSelectPreset = (val: number) => {
    setSelectedAmount(val);
    setCustomAmount(val.toString());
    setError(null);
  };

  const handleCustomChange = (e: React.ChangeEvent<HTMLInputElement>) => {
    const val = e.target.value;
    setCustomAmount(val);
    setError(null);
    const parsed = parseInt(val, 10);
    if (!isNaN(parsed)) {
      setSelectedAmount(parsed);
    } else {
      setSelectedAmount(0);
    }
  };

  const handleOpenConfirm = (e: React.FormEvent) => {
    e.preventDefault();
    setError(null);
    setConfirmError(null);

    if (isNaN(parsedAmount) || parsedAmount < minDeposit) {
      setError(
        isRw
          ? `Amafaranga make yo kubitsa ni RWF ${minDeposit.toLocaleString()}`
          : `Minimum deposit is RWF ${minDeposit.toLocaleString()}`
      );
      return;
    }

    setShowConfirmDialog(true);
  };

  const handleConfirmDeposit = async () => {
    setConfirmError(null);
    const amt = parseInt(customAmount, 10);
    if (isNaN(amt) || amt < minDeposit) {
      setConfirmError(
        isRw
          ? `Amafaranga make yo kubitsa ni RWF ${minDeposit.toLocaleString()}`
          : `Minimum deposit is RWF ${minDeposit.toLocaleString()}`
      );
      return;
    }

    const cleanSender = normalizeRwandaPhone(paymentNumber || userPhone || '');
    if (!/^07[2389]\d{7}$/.test(cleanSender)) {
      setConfirmError(
        isRw
          ? 'Shyiramo numero yawe ya Mobile Money nyayo (imibare 10)'
          : 'Enter a valid 10-digit Mobile Money phone number'
      );
      return;
    }

    const detectedMethod = detectMoMoNetwork(cleanSender);
    setIsSubmitting(true);
    try {
      if (isIntouchActive && onInitiateIntouchRecharge) {
        const created = await onInitiateIntouchRecharge(amt, detectedMethod, cleanSender);
        if (created) {
          setShowConfirmDialog(false);
          setActiveCheckoutReq(created);
          setSecondsLeft(300);
          setModalView('checkout');
        }
        return;
      }

      const created = await onSubmitRecharge(amt, detectedMethod, cleanSender, '');
      const reqObj: RechargeRequest = created || {
        id: `req-${Date.now()}`,
        userId: '',
        userPhone: cleanSender,
        amount: amt,
        paymentMethod: detectedMethod,
        transactionId: `DEP-${Date.now().toString(36).toUpperCase()}`,
        senderPhone: cleanSender,
        status: 'pending',
        timestamp: new Date().toLocaleString('en-GB'),
      };
      setShowConfirmDialog(false);
      setActiveCheckoutReq(reqObj);
      setSecondsLeft(300);
      setModalView('checkout');
    } catch (err) {
      setConfirmError(
        err instanceof Error
          ? err.message
          : isRw
            ? 'Ntibyakunze kohereza ubusabe bwo kubitsa.'
            : 'Could not submit deposit request.'
      );
    } finally {
      setIsSubmitting(false);
    }
  };

  const handleRefreshCheckout = async () => {
    setIsRefreshing(true);
    try {
      if (
        (liveCheckoutReq?.gateway === 'intouch' || liveCheckoutReq?.gateway === 'paypack') &&
        onCheckIntouchStatus
      ) {
        const updated = await onCheckIntouchStatus(liveCheckoutReq.id);
        if (updated) setActiveCheckoutReq(updated);
      } else if (onRefreshStatus) {
        await onRefreshStatus();
      }
    } finally {
      setTimeout(() => setIsRefreshing(false), 400);
    }
  };

  const formatCountdown = (totalSec: number) => {
    const mins = Math.floor(totalSec / 60);
    const secs = totalSec % 60;
    const pad = (n: number) => String(n).padStart(2, '0');
    return `${pad(mins)} : ${pad(secs)}`;
  };

  const renderMemberTopBar = (onBackClick: () => void) => (
    <div className="bg-white border-b border-slate-100 px-5 py-3.5 flex items-center justify-between shrink-0">
      <span className="text-[15px] font-semibold tracking-[0.26em] text-slate-800 uppercase select-none">
        MEMBER
      </span>
      <div className="flex items-center gap-2.5">
        <button
          type="button"
          onClick={onBackClick}
          aria-label="Wallet balance"
          className="w-10 h-10 rounded-full border border-slate-200 bg-white text-slate-600 hover:border-[#16a34a] hover:text-[#16a34a] flex items-center justify-center transition-colors cursor-pointer"
        >
          <Wallet className="w-[18px] h-[18px]" />
        </button>
        <button
          type="button"
          onClick={onClose}
          aria-label="Menu"
          className="flex flex-col items-center gap-0.5 cursor-pointer group"
        >
          <span className="w-10 h-10 rounded-full bg-[#16a34a] group-hover:bg-[#15803d] text-white flex items-center justify-center shadow-xs transition-colors">
            <Menu className="w-[18px] h-[18px]" />
          </span>
          <span className="text-[9px] font-bold tracking-[0.14em] text-slate-500 uppercase leading-none">
            MENU
          </span>
        </button>
      </div>
    </div>
  );

  // Step 3: Clean Status / IntouchPay Prompt View (zero deposit phone numbers shown anywhere)
  if (modalView === 'checkout' && liveCheckoutReq) {
    const isIntouchCheckout =
      liveCheckoutReq.gateway === 'intouch' || liveCheckoutReq.gateway === 'paypack';
    const payAmount = liveCheckoutReq.amount;

    return (
      <div className="fixed inset-0 z-50 bg-white sm:bg-slate-900/60 sm:backdrop-blur-xs flex sm:items-center justify-center sm:p-4 animate-in fade-in">
        <div className="w-full h-full sm:h-auto sm:max-w-md sm:max-h-[94vh] bg-white sm:rounded-2xl flex flex-col overflow-hidden sm:shadow-2xl font-sans">
          {renderMemberTopBar(() => setModalView('form'))}

          <div className="flex-1 overflow-y-auto px-5 py-5 space-y-6 bg-white">
            <div className="flex items-center justify-between gap-3">
              <div className="flex items-center gap-3">
                <button
                  type="button"
                  onClick={() => setModalView('form')}
                  aria-label="Back"
                  className="w-10 h-10 rounded-full border border-slate-200 bg-white text-slate-700 hover:border-[#16a34a] hover:text-[#16a34a] flex items-center justify-center cursor-pointer shrink-0"
                >
                  <ArrowLeft className="w-4 h-4" />
                </button>
                <div className="flex items-center gap-1.5 text-[#16a34a]">
                  <MosaicGridIcon className="w-3.5 h-3.5" />
                  <span className="text-[11px] font-extrabold tracking-[0.2em] uppercase">
                    {isIntouchCheckout ? 'MOBILE MONEY PROMPT' : 'DEPOSIT STATUS'}
                  </span>
                </div>
              </div>
              <span className="text-sm font-mono font-bold text-[#15803d] tabular-nums">
                {formatCountdown(secondsLeft)}
              </span>
            </div>

            <div className="rounded-xl border border-[#bbf7d0] bg-[#f4f9f5] p-6 text-center space-y-4">
              {liveCheckoutReq.status === 'approved' ? (
                <div className="w-16 h-16 rounded-full bg-[#16a34a] text-white mx-auto flex items-center justify-center shadow-sm">
                  <CheckCircle2 className="w-9 h-9" />
                </div>
              ) : liveCheckoutReq.status === 'rejected' ? (
                <div className="w-16 h-16 rounded-full bg-rose-600 text-white mx-auto flex items-center justify-center shadow-sm">
                  <X className="w-9 h-9" />
                </div>
              ) : (
                <div className="w-16 h-16 rounded-full bg-[#dcfce7] text-[#16a34a] mx-auto flex items-center justify-center">
                  {isIntouchCheckout ? (
                    <Loader2 className="w-8 h-8 animate-spin" />
                  ) : (
                    <Clock className="w-8 h-8" />
                  )}
                </div>
              )}

              <div>
                <p className="text-[11px] font-bold tracking-[0.16em] text-slate-400 uppercase">
                  AMAFARANGA YO KUBITSA
                </p>
                <p className="text-[32px] font-black text-[#16a34a] tabular-nums mt-1 leading-none">
                  RWF {payAmount.toLocaleString()}
                </p>
              </div>

              <div className="space-y-1.5">
                <span
                  className={`inline-flex items-center gap-1.5 px-3 py-1 rounded-full text-xs font-extrabold uppercase tracking-wider ${
                    liveCheckoutReq.status === 'approved'
                      ? 'bg-[#16a34a] text-white'
                      : liveCheckoutReq.status === 'rejected'
                        ? 'bg-rose-100 text-rose-700'
                        : 'bg-white border border-[#86efac] text-[#15803d]'
                  }`}
                >
                  {isIntouchCheckout && <Zap className="w-3.5 h-3.5" />}
                  {liveCheckoutReq.status === 'approved'
                    ? isRw
                      ? 'BYEMEJWE'
                      : 'CREDITED'
                    : liveCheckoutReq.status === 'rejected'
                      ? isRw
                        ? 'BYANZWE'
                        : 'DECLINED'
                      : isIntouchCheckout
                        ? isRw
                          ? 'TEGEREZA PIN PROMPT'
                          : 'APPROVE PIN ON PHONE'
                        : isRw
                          ? 'BIRAGENZURWA'
                          : 'PENDING'}
                </span>

                <p className="text-[14.5px] font-semibold text-slate-600 leading-relaxed pt-1">
                  {liveCheckoutReq.status === 'approved'
                    ? isRw
                      ? 'Ubwishyu bwawe bwemejwe! Amafaranga yageze kuri konti yawe ako kanya.'
                      : 'Deposit confirmed! Funds have been credited directly to your Walmart wallet.'
                    : liveCheckoutReq.status === 'rejected'
                      ? liveCheckoutReq.gatewayMessage ||
                        (isRw
                          ? 'Ubwishyu ntibwemejwe. Ongera ugerageze cyangwa uvugane na Support.'
                          : 'Payment was not completed. Please try again or contact Customer Service.')
                      : isIntouchCheckout
                        ? isRw
                          ? 'Reba kuri telefone yawe ushyiremo PIN ya Mobile Money. Konti yawe iriyongera automatic!'
                          : 'Check your phone and enter your Mobile Money PIN prompt. Your balance will update automatically.'
                        : isRw
                          ? 'Ubusabe bwawe bwoherejwe neza. Tegereza iminota 2–5 cyangwa ukande Refresh.'
                          : 'Your Mobile Money deposit request has been submitted securely. Please wait 2–5 minutes or tap Refresh.'}
                </p>
              </div>

              <div className="pt-3 border-t border-[#bbf7d0] text-left space-y-1 text-xs font-mono font-bold text-slate-500">
                <div>Uburyo: Mobile Money</div>
                <div>Ref: {liveCheckoutReq.transactionId}</div>
              </div>
            </div>

            {liveCheckoutReq.status === 'pending' && (
              <button
                type="button"
                onClick={handleRefreshCheckout}
                disabled={isRefreshing}
                className="w-full h-[52px] rounded-lg bg-[#16a34a] hover:bg-[#15803d] text-white font-extrabold text-[14px] tracking-[0.1em] uppercase flex items-center justify-center gap-2 cursor-pointer disabled:opacity-60 transition-colors"
              >
                <RefreshCw className={`w-4 h-4 ${isRefreshing ? 'animate-spin' : ''}`} />
                <span>{isRw ? 'GENZURA STATUS' : 'CHECK STATUS NOW'}</span>
              </button>
            )}

            <button
              type="button"
              onClick={onClose}
              className="w-full h-[50px] rounded-lg border border-slate-200 bg-white hover:bg-slate-50 text-slate-700 font-bold text-sm uppercase tracking-wider cursor-pointer transition-colors"
            >
              {isRw ? 'Funga' : 'Close'}
            </button>
          </div>
        </div>
      </div>
    );
  }

  return (
    <div className="fixed inset-0 z-50 bg-white sm:bg-slate-900/60 sm:backdrop-blur-xs flex sm:items-center justify-center sm:p-4 animate-in fade-in">
      <div className="w-full h-full sm:h-auto sm:max-w-md sm:max-h-[94vh] bg-white sm:rounded-2xl flex flex-col overflow-hidden sm:shadow-2xl font-sans relative">
        {renderMemberTopBar(onClose)}

        <div className="flex-1 overflow-y-auto px-5 pt-5 pb-10 space-y-7 bg-white">
          {/* Subheader & Main Title matching Screenshot 1 */}
          <div>
            <div className="flex items-center gap-3">
              <button
                type="button"
                onClick={onClose}
                aria-label="Back"
                className="w-10 h-10 rounded-full border border-slate-200 bg-white text-slate-700 hover:border-[#16a34a] hover:text-[#16a34a] flex items-center justify-center cursor-pointer transition-colors shrink-0"
              >
                <ArrowLeft className="w-4 h-4" />
              </button>
              <div className="flex items-center gap-1.5 text-[#16a34a]">
                <MosaicGridIcon className="w-3.5 h-3.5" />
                <span className="text-[11px] font-extrabold tracking-[0.2em] uppercase">
                  DEPOSIT
                </span>
              </div>
            </div>

            <h2 className="mt-4 text-[32px] font-black text-slate-900 tracking-tight leading-none">
              Kubitsa
            </h2>

            {/* Balance Readout */}
            <div className="mt-5">
              <p className="text-[11px] font-bold tracking-[0.16em] text-slate-400 uppercase">
                AMAFARANGA ASIGAYE
              </p>
              <div className="mt-1 flex items-baseline gap-1.5">
                <span className="text-xs font-bold text-slate-400 uppercase">RWF</span>
                <span className="text-[32px] font-black text-slate-900 tabular-nums leading-none">
                  {userBalance.toLocaleString()}
                </span>
              </div>
            </div>
          </div>

          <form onSubmit={handleOpenConfirm} className="space-y-7">
            {/* Deposit Amount Section */}
            <div className="space-y-4">
              <div className="pb-2.5 border-b border-slate-200 flex items-center justify-between gap-2">
                <div className="flex items-center gap-2">
                  <span className="w-2 h-2 rounded-[2px] bg-[#16a34a] shrink-0" />
                  <span className="text-[12px] font-extrabold tracking-[0.14em] text-slate-700 uppercase">
                    AMAFARANGA YO KUBITSA
                  </span>
                </div>
                <span className="text-[13px] font-medium text-slate-400 tabular-nums">
                  Byibuze {minDeposit.toLocaleString()}
                </span>
              </div>

              {/* 3-Column Rounded Pill Presets */}
              <div className="grid grid-cols-3 gap-2.5">
                {presetAmounts.map((p) => {
                  const isActive = selectedAmount === p && customAmount === p.toString();
                  return (
                    <button
                      key={p}
                      type="button"
                      onClick={() => handleSelectPreset(p)}
                      className={`h-[44px] px-2 rounded-full border text-[14.5px] font-bold tabular-nums transition-all cursor-pointer ${
                        isActive
                          ? 'bg-[#16a34a] border-[#16a34a] text-white shadow-sm'
                          : 'bg-white border-slate-200 text-slate-800 hover:border-[#16a34a] hover:bg-[#f0fdf4]'
                      }`}
                    >
                      {p}
                    </button>
                  );
                })}
              </div>

              {/* Custom Amount Input */}
              <div className="flex items-center h-[54px] border border-slate-200 focus-within:border-[#16a34a] rounded-lg px-4 bg-white transition-colors">
                <span className="text-xs font-bold text-slate-400 mr-3 uppercase tracking-wider shrink-0">
                  RWF
                </span>
                <input
                  type="number"
                  min={minDeposit}
                  inputMode="numeric"
                  value={customAmount}
                  onChange={handleCustomChange}
                  placeholder="Andika amafaranga yo kubitsa"
                  className="w-full text-[16px] font-bold text-slate-900 placeholder:text-slate-400 placeholder:font-normal focus:outline-none tabular-nums bg-transparent"
                />
              </div>
            </div>

            {/* Deposit Method Section — Single clean Mobile Money row matching Screenshot 1 */}
            <div className="space-y-3">
              <div className="pb-2.5 border-b border-slate-200 flex items-center gap-2">
                <span className="w-2 h-2 rounded-[2px] bg-[#16a34a] shrink-0" />
                <span className="text-[12px] font-extrabold tracking-[0.14em] text-slate-700 uppercase">
                  UBURYO BWO KUBITSA
                </span>
              </div>

              <div className="w-full py-2.5 flex items-center gap-3.5">
                <span className="w-5 h-5 rounded-full border-2 border-[#16a34a] flex items-center justify-center shrink-0">
                  <span className="w-2.5 h-2.5 rounded-full bg-[#16a34a]" />
                </span>
                <div className="min-w-0">
                  <div className="text-[15.5px] font-bold text-slate-900 leading-tight">
                    Mobile Money
                  </div>
                  <div className="text-[12.5px] font-medium text-slate-400 mt-0.5 tabular-nums">
                    Byibuze {minDeposit.toLocaleString()}
                  </div>
                </div>
              </div>
            </div>

            {error && (
              <div className="px-4 py-3 rounded-lg bg-rose-50 border border-rose-200 text-rose-700 text-sm font-bold">
                {error}
              </div>
            )}

            {/* Primary CTA Button */}
            <button
              type="submit"
              className={`w-full h-[52px] rounded-lg font-extrabold text-[13.5px] tracking-[0.14em] uppercase transition-all cursor-pointer flex items-center justify-center ${
                isAmountValid
                  ? 'bg-[#16a34a] hover:bg-[#15803d] text-white shadow-sm'
                  : 'bg-[#86efac] hover:bg-[#4ade80] text-white'
              }`}
            >
              EMEZA KWISHYURA
            </button>
          </form>

          {/* Top-up Instructions Section matching Screenshot 3 */}
          <div className="pt-5 border-t border-slate-100 space-y-4">
            <div className="space-y-1.5">
              <div className="flex items-center gap-2 text-[#16a34a]">
                <MosaicGridIcon className="w-3.5 h-3.5" />
                <span className="text-[11.5px] font-extrabold tracking-[0.18em] uppercase">
                  AMABWIRIZA YO KUBITSA
                </span>
              </div>
              <p className="text-[13.5px] font-semibold text-slate-500">Top-up Instructions</p>
            </div>

            <ol className="space-y-4 text-[14px] text-slate-500 leading-relaxed">
              <li>
                1. The minimum deposit amount is {minDeposit.toLocaleString()} RWF. Top-ups are
                available 24/7.
              </li>
              <li>
                2. Please carefully verify your account information when making a payment to avoid
                payment errors.
              </li>
              <li>
                3. After confirming your deposit, approve the Mobile Money prompt on your phone.
                Please wait 5 minutes; if the funds have not been credited after this time, please
                contact our online customer service immediately.
              </li>
              <li>4. For the safety of your funds, do not transfer money to strangers.</li>
              <li>
                5. Official staff will never proactively ask for your account details or password.
              </li>
              <li>
                6. Important: Do not share your payment confirmation SMS or transaction ID with
                anyone, as doing so could lead to the theft of your funds.
              </li>
              <li>
                7. If you encounter any issues with your top-up, please contact our customer service
                team through the platform immediately.
              </li>
            </ol>
          </div>
        </div>

        {/* Step 2 Centered Confirmation Popup matching Screenshot 2 */}
        {showConfirmDialog && (
          <div
            className="fixed inset-0 z-50 bg-slate-900/50 flex items-center justify-center p-5 animate-in fade-in"
            role="dialog"
            aria-modal="true"
            aria-labelledby="confirm-deposit-title"
          >
            <div className="w-full max-w-[330px] bg-white rounded-md shadow-2xl overflow-hidden animate-in zoom-in-95">
              <div className="px-6 pt-7 pb-6 text-center space-y-3">
                <h3
                  id="confirm-deposit-title"
                  className="text-[20px] font-extrabold text-slate-900"
                >
                  Emeza kubitsa
                </h3>

                <div className="space-y-1.5 text-[15px] font-medium text-slate-600">
                  <p className="tabular-nums">
                    Amafaranga: RWF {parsedAmount.toLocaleString()}
                  </p>
                  <p>Uburyo: Mobile Money</p>
                </div>

                {!hasValidUserPhone && (
                  <div className="pt-2 text-left">
                    <div className="flex items-center h-[42px] border border-slate-200 focus-within:border-[#16a34a] rounded-md px-3 bg-[#f8fafc]">
                      <Smartphone className="w-4 h-4 text-[#16a34a] mr-2 shrink-0" />
                      <input
                        type="tel"
                        value={paymentNumber}
                        onChange={(e) => setPaymentNumber(e.target.value)}
                        placeholder="078XXXXXXX"
                        className="w-full text-[15px] font-mono font-bold text-slate-900 bg-transparent focus:outline-none"
                      />
                    </div>
                  </div>
                )}

                {confirmError && (
                  <p className="text-xs font-bold text-rose-600 bg-rose-50 border border-rose-200 rounded-md px-3 py-2">
                    {confirmError}
                  </p>
                )}
              </div>

              <div className="grid grid-cols-2 border-t border-slate-200">
                <button
                  type="button"
                  disabled={isSubmitting}
                  onClick={() => {
                    setConfirmError(null);
                    setShowConfirmDialog(false);
                  }}
                  className="py-3.5 text-[16px] font-medium text-slate-600 hover:bg-slate-50 border-r border-slate-200 cursor-pointer disabled:opacity-50 transition-colors"
                >
                  Cancel
                </button>
                <button
                  type="button"
                  disabled={isSubmitting}
                  onClick={() => void handleConfirmDeposit()}
                  className="py-3.5 text-[16px] font-bold text-[#16a34a] hover:bg-[#f0fdf4] flex items-center justify-center gap-1.5 cursor-pointer disabled:opacity-60 transition-colors"
                >
                  {isSubmitting ? (
                    <>
                      <Loader2 className="w-4 h-4 animate-spin" />
                      <span>...</span>
                    </>
                  ) : (
                    <span>Confirm</span>
                  )}
                </button>
              </div>
            </div>
          </div>
        )}
      </div>
    </div>
  );
};
