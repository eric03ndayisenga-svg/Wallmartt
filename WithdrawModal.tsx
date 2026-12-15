import React, { useState, useEffect } from 'react';
import {
  ChevronLeft,
  ChevronRight,
  CreditCard,
  FileDown,
  CheckCircle2,
  X,
  AlertCircle,
  Zap,
} from 'lucide-react';
import { UserAccount, AdminSettings, WithdrawRequest, Language } from '../types';
import { walmartWithdrawVault } from '../assets/images';

interface WithdrawModalProps {
  isOpen: boolean;
  onClose: () => void;
  onSubmitWithdraw: (
    amount: number,
    method: 'mtn' | 'airtel',
    recipientPhone: string,
    recipientName: string
  ) => Promise<WithdrawRequest | null>;
  onSavePayoutAccount?: (
    method: 'mtn' | 'airtel',
    phone: string,
    name: string
  ) => Promise<boolean>;
  onOpenRecords?: () => void;
  hasOwnedDevice?: boolean;
  user: UserAccount;
  adminSettings: AdminSettings;
  language: Language;
}

export const WithdrawModal: React.FC<WithdrawModalProps> = ({
  isOpen,
  onClose,
  onSubmitWithdraw,
  onSavePayoutAccount,
  onOpenRecords,
  hasOwnedDevice = false,
  user,
  adminSettings,
  language,
}) => {
  const isRw = language === 'rw';
  const minWithdraw = adminSettings.minWithdrawal || 1000;
  const feePercent = adminSettings.withdrawalFeePercent ?? 4;
  const isIntouchAutoPayout =
    (adminSettings.paymentGatewayMode === 'intouch_auto' ||
      adminSettings.paymentGatewayMode === 'paypack_auto') &&
    Boolean(adminSettings.autoDisburseIntouchWithdrawals);

  const [amountInput, setAmountInput] = useState<string>('');
  const [method, setMethod] = useState<'mtn' | 'airtel'>(user.payoutMethod || 'mtn');
  const [recipientPhone, setRecipientPhone] = useState<string>(user.payoutPhone || '');
  const [recipientName, setRecipientName] = useState<string>(user.payoutName || '');
  const [showBindCard, setShowBindCard] = useState<boolean>(false);
  const [cardError, setCardError] = useState<string | null>(null);
  const [savingCard, setSavingCard] = useState<boolean>(false);

  const [error, setError] = useState<string | null>(null);
  const [isSubmitting, setIsSubmitting] = useState<boolean>(false);
  const [submittedRequest, setSubmittedRequest] = useState<WithdrawRequest | null>(null);

  useEffect(() => {
    if (isOpen) {
      setMethod(user.payoutMethod || 'mtn');
      setRecipientPhone(user.payoutPhone || '');
      setRecipientName(user.payoutName || '');
      setError(null);
      setCardError(null);
      setSubmittedRequest(null);
    }
  }, [isOpen, user.payoutMethod, user.payoutPhone, user.payoutName]);

  if (!isOpen) return null;

  const parsedAmount = Math.floor(Number(amountInput) || 0);
  const fee = Math.round((parsedAmount * feePercent) / 100);
  const netAmount = Math.max(0, parsedAmount - fee);

  const unlockedReferralAvailable = Math.max(
    0,
    (user.teamCommission || 0) - (user.totalWithdrawn || 0)
  );
  const maxWithdrawable = hasOwnedDevice
    ? user.balance
    : Math.min(user.balance, unlockedReferralAvailable);

  const hasSavedCard = Boolean(
    (user.payoutPhone && user.payoutPhone.trim().length >= 9) ||
      (recipientPhone && recipientPhone.trim().length >= 9 && !showBindCard)
  );

  const normalizePhone = (raw: string) => {
    let clean = raw.trim().replace(/[\s\-()]+/g, '');
    if (clean.startsWith('+250')) clean = '0' + clean.slice(4);
    else if (clean.startsWith('250') && clean.length >= 12) clean = '0' + clean.slice(3);
    else if (clean.length === 9 && clean.startsWith('7')) clean = '0' + clean;
    return clean;
  };

  const handleSaveCard = async (e: React.FormEvent) => {
    e.preventDefault();
    setCardError(null);
    const cleanPhone = normalizePhone(recipientPhone);
    if (!/^07[2389]\d{7}$/.test(cleanPhone)) {
      setCardError(
        isRw
          ? 'Shyiramo numero ya MoMo / Airtel nyayo (078XXXXXXX).'
          : 'Enter a valid 10-digit Rwanda mobile number (e.g. 078XXXXXXX).'
      );
      return;
    }
    if (recipientName.trim().length < 2) {
      setCardError(
        isRw ? "Andika amazina ya nyir'iyi numero." : 'Enter account holder name.'
      );
      return;
    }

    setSavingCard(true);
    try {
      if (onSavePayoutAccount) {
        const ok = await onSavePayoutAccount(method, cleanPhone, recipientName.trim());
        if (!ok) {
          setCardError(isRw ? 'Ntibyakunze kubika konti.' : 'Could not bind card.');
          return;
        }
      }
      setRecipientPhone(cleanPhone);
      setShowBindCard(false);
    } finally {
      setSavingCard(false);
    }
  };

  const handleConfirmWithdraw = async () => {
    setError(null);

    if (!hasOwnedDevice && parsedAmount > maxWithdrawable) {
      setError(
        isRw
          ? 'Kugira ngo ubikuze Welcome Bonus (RWF 1,750), ugomba kuba ufite byibuze igicuruzwa kimwe waguze (VIP1+).'
          : 'To withdraw your Welcome Bonus (RWF 1,750), you must first purchase at least one Walmart product (VIP1+).'
      );
      return;
    }

    if (parsedAmount < minWithdraw) {
      setError(
        isRw
          ? `Amafaranga make yo kubikuza ni RWF ${minWithdraw.toLocaleString()}.`
          : `Minimum withdrawal amount is RWF ${minWithdraw.toLocaleString()}.`
      );
      return;
    }

    if (parsedAmount > user.balance) {
      setError(
        isRw
          ? 'Amafaranga ufite kuri konti ntabwo ahagije.'
          : 'Insufficient account balance.'
      );
      return;
    }

    const cleanPhone = normalizePhone(recipientPhone || user.payoutPhone || '');
    if (!/^07[2389]\d{7}$/.test(cleanPhone)) {
      setShowBindCard(true);
      setError(
        isRw
          ? 'Banza uhitemo cyangwa wandike numero ya MoMo / Airtel yo kwakiriraho.'
          : 'Please bind a valid MoMo or Airtel receiving number first.'
      );
      return;
    }

    const holder = (recipientName || user.payoutName || 'Walmart Member').trim();

    setIsSubmitting(true);
    try {
      const result = await onSubmitWithdraw(parsedAmount, method, cleanPhone, holder);
      if (result) {
        setSubmittedRequest(result);
        setAmountInput('');
      }
    } catch (err) {
      setError(
        err instanceof Error
          ? err.message
          : isRw
            ? 'Ntibyakunze kubikuza. Ongera ugerageze.'
            : 'Withdrawal submission failed.'
      );
    } finally {
      setIsSubmitting(false);
    }
  };

  return (
    <div className="fixed inset-0 z-50 bg-[#f4f9f5] overflow-y-auto animate-in fade-in duration-150">
      <div className="max-w-md mx-auto min-h-screen flex flex-col bg-white shadow-xl">
        {/* Screenshot-1 Style Hero Header */}
        <div className="relative h-[200px] shrink-0 overflow-hidden bg-[#064e3b]">
          <img
            src={walmartWithdrawVault}
            alt="Walmart 24/7 Payout Settlement"
            referrerPolicy="no-referrer"
            loading="eager"
            decoding="async"
            className="w-full h-full object-cover object-center"
          />
          <div
            aria-hidden="true"
            className="absolute inset-0 bg-gradient-to-t from-black/85 via-black/40 to-black/25"
          />

          <div className="absolute top-3.5 inset-x-4 flex items-center justify-between">
            <button
              type="button"
              onClick={onClose}
              aria-label="Back"
              className="w-11 h-11 rounded-full bg-white text-[#0f172a] hover:bg-[#f0fdf4] flex items-center justify-center shadow-md cursor-pointer"
            >
              <ChevronLeft className="w-6 h-6 stroke-[2.4]" />
            </button>
            <button
              type="button"
              onClick={() => {
                onClose();
                if (onOpenRecords) onOpenRecords();
              }}
              aria-label="Withdrawal Records"
              className="w-11 h-11 rounded-full bg-white text-[#16a34a] hover:bg-[#f0fdf4] flex items-center justify-center shadow-md cursor-pointer"
            >
              <FileDown className="w-5 h-5 stroke-[2.2]" />
            </button>
          </div>

          <div className="absolute bottom-4 inset-x-4 flex items-end justify-between gap-2">
            <div className="min-w-0">
              <h2 className="font-display text-[34px] font-black tracking-tight text-white uppercase leading-none drop-shadow-sm">
                {isRw ? 'KUBIKUZA' : 'WITHDRAW'}
              </h2>
              <p className="text-[14.5px] font-extrabold text-[#4ade80] tracking-wide mt-1.5 leading-snug">
                WALMART · 24/7 MoMo ({feePercent}% fee)
              </p>
            </div>
            <div className="px-4 py-2 rounded-full bg-white shadow-lg flex items-center gap-1.5 shrink-0">
              <span className="text-[14px] font-extrabold text-[#0f172a] tabular-nums whitespace-nowrap">
                RWF {user.balance.toLocaleString()}
              </span>
            </div>
          </div>
        </div>

        {/* Bold Vibrant Green Amount Strip */}
        <div className="bg-[#16a34a] px-4 py-4">
          <div className="bg-white rounded-2xl px-4 h-[58px] flex items-center gap-3 shadow-sm">
            <span className="text-[20px] font-black text-[#16a34a] shrink-0">RWF</span>
            <input
              type="number"
              inputMode="numeric"
              min={minWithdraw}
              value={amountInput}
              onChange={(e) => {
                setAmountInput(e.target.value);
                setError(null);
              }}
              placeholder={isRw ? 'Andika amafaranga' : 'Enter withdrawal amount'}
              className="w-full bg-transparent text-[20px] font-extrabold text-[#0f172a] placeholder:text-[#64748b] focus:outline-none tabular-nums"
            />
          </div>
        </div>

        {submittedRequest ? (
          <div className="px-5 py-6 flex-1 bg-white">
            <div className="bg-white rounded-2xl border-2 border-[#16a34a] p-6 text-center space-y-4 shadow-xs">
              <div className="w-16 h-16 rounded-full bg-[#16a34a] text-white mx-auto flex items-center justify-center">
                <CheckCircle2 className="w-9 h-9" />
              </div>
              <h3 className="text-2xl font-black text-[#0f172a]">
                {submittedRequest.status === 'approved'
                  ? isRw
                    ? 'Amafaranga Yoherejwe Ako Kanya!'
                    : 'Payout Sent Automatically!'
                  : isRw
                    ? 'Ubusabe Bwoherejwe (Pending)'
                    : 'Withdrawal Request Submitted'}
              </h3>
              <p className="text-[17px] font-bold text-[#334155]">
                {submittedRequest.status === 'approved'
                  ? isRw
                    ? `RWF ${submittedRequest.netAmount.toLocaleString()} yoherejwe kuri ${submittedRequest.recipientPhone} binyuze kuri IntouchPay.`
                    : `Net payout RWF ${submittedRequest.netAmount.toLocaleString()} has been sent automatically via IntouchPay to ${submittedRequest.recipientPhone}.`
                  : isRw
                    ? `RWF ${submittedRequest.netAmount.toLocaleString()} izoherezwa kuri ${submittedRequest.recipientPhone} nyuma yo kwemezwa.`
                    : `Net payout RWF ${submittedRequest.netAmount.toLocaleString()} will be credited to ${submittedRequest.recipientPhone}.`}
              </p>
              {submittedRequest.gatewayMessage && (
                <p className="text-xs font-mono font-bold text-[#15803d] bg-[#f0fdf4] px-3 py-2 rounded-xl border border-[#bbf7d0]">
                  {submittedRequest.gatewayMessage}
                </p>
              )}
              <button
                type="button"
                onClick={onClose}
                className="w-full h-[56px] rounded-full bg-[#16a34a] hover:bg-[#15803d] text-white font-black text-[18px] cursor-pointer"
              >
                {isRw ? 'Subira Inyuma' : 'Done'}
              </button>
            </div>
          </div>
        ) : (
          <div className="px-5 py-5 space-y-5 flex-1 bg-white">
            {isIntouchAutoPayout && (
              <div className="p-3.5 rounded-2xl bg-[#f0fdf4] border-2 border-[#16a34a] flex items-center gap-2.5 text-[#15803d]">
                <Zap className="w-5 h-5 shrink-0" />
                <span className="text-[13.5px] font-black leading-snug">
                  {isRw
                    ? 'Kubikuza Automatic 24/7 binyuze kuri IntouchPay birafunguye!'
                    : '24/7 Automatic MoMo Payout via IntouchPay is active!'}
                </span>
              </div>
            )}
            {/* Select Bank Card Divider */}
            <div className="flex items-center gap-3 text-[13px] font-extrabold uppercase tracking-wider text-[#475569]">
              <div className="flex-1 h-px bg-[#e2e8f0]" />
              <span>{isRw ? 'Hitamo konti ya MoMo' : 'Select bank card'}</span>
              <div className="flex-1 h-px bg-[#e2e8f0]" />
            </div>

            {/* Selectable Bank Card Row */}
            <button
              type="button"
              onClick={() => setShowBindCard(true)}
              className="w-full bg-white rounded-2xl px-4 py-4 flex items-center justify-between border-2 border-[#cbd5e1] hover:border-[#16a34a] transition-colors cursor-pointer text-left"
            >
              <div className="flex items-center gap-3 min-w-0">
                <CreditCard className="w-6 h-6 text-[#16a34a] shrink-0" />
                {hasSavedCard ? (
                  <div className="min-w-0">
                    <span className="font-mono text-[18px] font-extrabold text-[#0f172a] block truncate">
                      {method.toUpperCase()} · {normalizePhone(recipientPhone || user.payoutPhone || '')}
                    </span>
                    {(recipientName || user.payoutName) && (
                      <span className="text-[15px] font-bold text-[#16a34a] block truncate">
                        {recipientName || user.payoutName}
                      </span>
                    )}
                  </div>
                ) : (
                  <span className="font-mono text-[17px] font-bold text-[#64748b] tracking-widest">
                    ------- -----------
                  </span>
                )}
              </div>
              <ChevronRight className="w-6 h-6 text-[#16a34a] shrink-0" />
            </button>

            {/* Balance & Fee Preview */}
            <div className="flex items-center justify-between text-[16px] font-bold text-[#475569] px-1">
              <span>
                {isRw ? 'Ufite:' : 'Balance:'}{' '}
                <strong className="font-mono text-[#16a34a]">
                  RWF {user.balance.toLocaleString()}
                </strong>
              </span>
              {parsedAmount > 0 && (
                <span>
                  {isRw ? 'Ayakiriwe:' : 'Net:'}{' '}
                  <strong className="font-mono text-[#15803d]">
                    RWF {netAmount.toLocaleString()}
                  </strong>
                </span>
              )}
            </div>

            {error && (
              <div className="p-4 rounded-2xl bg-rose-50 border-2 border-rose-300 text-rose-700 text-[15px] font-extrabold flex items-start gap-2">
                <AlertCircle className="w-5 h-5 shrink-0 mt-0.5" />
                <span>{error}</span>
              </div>
            )}

            {/* Huge Vibrant Green Confirm Pill */}
            <button
              type="button"
              disabled={isSubmitting}
              onClick={handleConfirmWithdraw}
              className="w-full h-[58px] rounded-full bg-[#16a34a] hover:bg-[#15803d] active:scale-[0.99] text-white font-black text-[19px] shadow-lg transition-all cursor-pointer disabled:opacity-60"
            >
              {isSubmitting
                ? isRw
                  ? 'Birakorwa...'
                  : 'Submitting...'
                : isRw
                  ? 'Emeza Kubikuza'
                  : 'Confirm'}
            </button>

            {/* Large Readable Walmart Withdrawal Rules */}
            <div className="pt-4 border-t-2 border-[#e2e8f0] space-y-2.5 pb-6">
              <h4 className="text-[21px] font-black text-[#0f172a]">
                {isRw ? 'Amabwiriza yo kubikuza' : 'Withdrawal Rules'}
              </h4>
              <div className="space-y-2 text-[16px] font-bold text-[#334155] leading-relaxed">
                {isRw ? (
                  <>
                    <p>1. Amafaranga make yo kubikuza ni RWF {minWithdraw.toLocaleString()}, menshi ni RWF 5,000,000.</p>
                    <p>2. Ikiguzi cyo kubikuza ni {feePercent}% ku mubare ubikuza.</p>
                    <p>3. Ushobora gusaba kubikuza amasaha 24/7. Amafaranga agera kuri MTN MoMo cyangwa Airtel Money mu minota 5–30.</p>
                    <p>4. Reba neza ko nimero yawe ya MoMo / Airtel wanditse ihuye neza n’amazina ya nyirayo.</p>
                    <p>5. Kubikuza Welcome Bonus (RWF 1,750) bisaba kuba ufite byibuze igicuruzwa kimwe waguze (VIP1+).</p>
                  </>
                ) : (
                  <>
                    <p>1. Minimum withdrawal is RWF {minWithdraw.toLocaleString()} and maximum is RWF 5,000,000.</p>
                    <p>2. A withdrawal fee of {feePercent}% of the withdrawal amount applies.</p>
                    <p>3. Withdrawals are available 24/7. Funds are credited via MTN MoMo or Airtel Money shortly after review.</p>
                    <p>4. Ensure your bound Mobile Money number and holder name are accurate before confirming.</p>
                    <p>5. Withdrawing the Welcome Bonus (RWF 1,750) requires owning at least one purchased Walmart product (VIP1+).</p>
                  </>
                )}
              </div>
            </div>
          </div>
        )}
      </div>

      {/* Inline Bind Bank Card Drawer */}
      {showBindCard && (
        <div className="fixed inset-0 z-60 bg-slate-900/70 backdrop-blur-xs flex items-end sm:items-center justify-center p-0 sm:p-4">
          <div className="w-full max-w-md bg-white border-2 border-[#16a34a] rounded-t-3xl sm:rounded-2xl p-5 shadow-2xl space-y-4">
            <div className="flex items-center justify-between border-b border-[#e2e8f0] pb-3">
              <h3 className="text-xl font-black text-[#0f172a]">
                {isRw ? 'Shyiraho Konti yo Kwakiriraho' : 'Bind Bank Card / MoMo'}
              </h3>
              <button
                type="button"
                onClick={() => setShowBindCard(false)}
                className="w-10 h-10 rounded-full bg-[#f0fdf4] border border-[#bbf7d0] flex items-center justify-center text-[#16a34a] cursor-pointer"
              >
                <X className="w-5 h-5" />
              </button>
            </div>

            <form onSubmit={handleSaveCard} className="space-y-4">
              <div className="grid grid-cols-2 gap-3">
                <button
                  type="button"
                  onClick={() => setMethod('mtn')}
                  className={`min-h-[50px] py-3 rounded-2xl border-2 text-[15px] font-extrabold cursor-pointer ${
                    method === 'mtn'
                      ? 'bg-[#16a34a] text-white border-[#16a34a]'
                      : 'bg-white text-[#334155] border-[#cbd5e1]'
                  }`}
                >
                  MTN MoMo (078/079)
                </button>
                <button
                  type="button"
                  onClick={() => setMethod('airtel')}
                  className={`min-h-[50px] py-3 rounded-2xl border-2 text-[15px] font-extrabold cursor-pointer ${
                    method === 'airtel'
                      ? 'bg-[#15803d] text-white border-[#15803d]'
                      : 'bg-white text-[#334155] border-[#cbd5e1]'
                  }`}
                >
                  Airtel Money (072/073)
                </button>
              </div>

              <div>
                <label className="block text-[17px] font-extrabold text-[#0f172a] mb-1.5">
                  {isRw ? 'Numero ya Telefone' : 'Mobile Money Number'}
                </label>
                <input
                  type="tel"
                  value={recipientPhone}
                  onChange={(e) => setRecipientPhone(e.target.value)}
                  placeholder="078XXXXXXX"
                  className="w-full h-[56px] px-4 rounded-2xl border-2 border-[#cbd5e1] font-mono font-extrabold text-[19px] text-[#0f172a] focus:outline-none focus:border-[#16a34a]"
                  required
                />
              </div>

              <div>
                <label className="block text-[17px] font-extrabold text-[#0f172a] mb-1.5">
                  {isRw ? 'Amazina ya nyir’iyi numero' : 'Account Holder Name'}
                </label>
                <input
                  type="text"
                  value={recipientName}
                  onChange={(e) => setRecipientName(e.target.value)}
                  placeholder={isRw ? 'Urugero: Jean Paul' : 'e.g. Jean Paul'}
                  className="w-full h-[56px] px-4 rounded-2xl border-2 border-[#cbd5e1] text-[18px] font-extrabold text-[#0f172a] focus:outline-none focus:border-[#16a34a]"
                  required
                />
              </div>

              {cardError && (
                <p className="text-[15px] font-extrabold text-rose-600">{cardError}</p>
              )}

              <button
                type="submit"
                disabled={savingCard}
                className="w-full h-[56px] rounded-full bg-[#16a34a] hover:bg-[#15803d] text-white text-[18px] font-black cursor-pointer"
              >
                {savingCard
                  ? isRw
                    ? 'Birabikwa...'
                    : 'Saving...'
                  : isRw
                    ? 'Bika Konti'
                    : 'Save Card'}
              </button>
            </form>
          </div>
        </div>
      )}
    </div>
  );
};
