import React, { useState } from 'react';
import { ChevronLeft, CheckCircle2, CalendarCheck } from 'lucide-react';
import confetti from 'canvas-confetti';
import { UserAccount, Language } from '../types';
import { walmartCheckinBay } from '../assets/images';

interface CheckInModalProps {
  isOpen: boolean;
  onClose: () => void;
  user: UserAccount;
  onDailyCheckIn: () => Promise<boolean>;
  language: Language;
}

export const CheckInModal: React.FC<CheckInModalProps> = ({
  isOpen,
  onClose,
  user,
  onDailyCheckIn,
  language,
}) => {
  const isRw = language === 'rw';
  const [submitting, setSubmitting] = useState<boolean>(false);
  const [justCheckedIn, setJustCheckedIn] = useState<boolean>(false);

  if (!isOpen) return null;

  const todayIso = new Date().toISOString().split('T')[0];
  const isCheckedInToday = justCheckedIn || user.lastCheckInDate === todayIso;
  const checkInDays = user.checkInCount ?? (user.lastCheckInDate ? 1 : 0);
  const cumulativeBonus = user.checkInBonusTotal ?? checkInDays * 100;

  const handleCheckIn = async () => {
    if (isCheckedInToday || submitting) return;
    setSubmitting(true);
    try {
      const ok = await onDailyCheckIn();
      if (ok) {
        setJustCheckedIn(true);
        confetti({
          particleCount: 70,
          spread: 60,
          origin: { y: 0.6 },
          colors: ['#16a34a', '#15803d', '#22c55e', '#bbf7d0', '#ffffff'],
        });
      }
    } finally {
      setSubmitting(false);
    }
  };

  return (
    <div className="fixed inset-0 z-50 bg-gradient-to-b from-[#15803d] via-[#16a34a] to-[#166534] text-white overflow-y-auto animate-in fade-in duration-150">
      <div className="max-w-md md:max-w-lg mx-auto min-h-screen flex flex-col">
        {/* Top Bar */}
        <div className="px-4 pt-4 pb-2 flex items-center justify-between">
          <button
            type="button"
            onClick={onClose}
            aria-label="Back"
            className="w-11 h-11 rounded-full flex items-center justify-center text-white hover:bg-white/15 cursor-pointer"
          >
            <ChevronLeft className="w-6 h-6" />
          </button>
          <h2 className="text-[22px] font-black tracking-tight">Check-in</h2>
          <div className="w-11" />
        </div>

        {/* Clean Unique Walmart Check-in Photo */}
        <div className="px-4 pt-3 pb-4">
          <div className="rounded-3xl overflow-hidden border border-white/30 bg-white/10 backdrop-blur-xs">
            <div className="w-full aspect-[16/9] overflow-hidden bg-white/10">
              <img
                src={walmartCheckinBay}
                alt="Walmart Daily Check-in Station"
                referrerPolicy="no-referrer"
                loading="eager"
                decoding="async"
                className="w-full h-full object-cover object-center"
              />
            </div>
            <div className="px-4 py-2.5 bg-white/15 border-t border-white/20 flex items-center justify-between gap-2">
              <span className="text-[13px] font-black uppercase tracking-wider text-white">
                WALMART CHECK-IN
              </span>
              <span className="text-[13px] font-extrabold text-[#f0fdf4] truncate">
                {isRw ? 'Impano ya RWF 100 buri munsi' : 'Daily Retail Rewards Bonus'}
              </span>
            </div>
          </div>
        </div>

        {/* Clean Check-in Badge Header */}
        <div className="px-6 pt-2 pb-4 flex flex-col items-center">
          <div className="w-18 h-18 rounded-3xl bg-white flex items-center justify-center shadow-lg border-2 border-white">
            <CalendarCheck className="w-9 h-9 text-[#16a34a]" />
          </div>
        </div>

        {/* Bonus Stats + Crisp White CTA */}
        <div className="px-6 relative z-10 text-center space-y-5 flex-1 flex flex-col">
          <div>
            <span className="font-mono text-[36px] font-black text-white block tabular-nums">
              RWF 100
            </span>
            <span className="text-[15px] font-extrabold text-[#dcfce7] block mt-1">
              {isRw ? 'Impano ya buri munsi' : 'Daily bonus'}
            </span>
          </div>

          <div className="grid grid-cols-2 py-3.5 border-y border-white/25">
            <div>
              <span className="font-mono text-[26px] font-black text-white block tabular-nums">
                RWF {cumulativeBonus.toLocaleString()}
              </span>
              <span className="text-[13px] font-extrabold text-[#dcfce7] block mt-1">
                {isRw ? 'Impano zose hamwe' : 'Cumulative bonus'}
              </span>
            </div>
            <div>
              <span className="font-mono text-[26px] font-black text-white block tabular-nums">
                {checkInDays}
              </span>
              <span className="text-[13px] font-extrabold text-[#dcfce7] block mt-1">
                {isRw ? 'Iminsi wakoze Check-in' : 'Check-in days'}
              </span>
            </div>
          </div>

          <button
            type="button"
            disabled={isCheckedInToday || submitting}
            onClick={handleCheckIn}
            className={`w-full py-4 rounded-full font-black text-[18px] transition-all shadow-lg flex items-center justify-center gap-2 ${
              isCheckedInToday
                ? 'bg-white/20 border-2 border-white text-white cursor-default'
                : 'bg-white hover:bg-[#f0fdf4] text-[#16a34a] active:scale-[0.98] cursor-pointer'
            }`}
          >
            {isCheckedInToday ? (
              <>
                <CheckCircle2 className="w-5 h-5" />
                <span>{isRw ? 'Wabikoze Uyu Munsi' : 'Checked in'}</span>
              </>
            ) : submitting ? (
              <span>{isRw ? 'Birakorwa...' : 'Checking in...'}</span>
            ) : (
              <span>{isRw ? 'Fata RWF 100 Uyu Munsi' : 'Check in'}</span>
            )}
          </button>

          {/* Numbered Rules */}
          <div className="text-left text-[15.5px] font-bold text-[#f0fdf4] space-y-2.5 pt-3 pb-10 leading-relaxed">
            {isRw ? (
              <>
                <p>1. Wakira igihembo cya RWF 100 igihe ukoze Check-in ya buri munsi.</p>
                <p>
                  2. Amafaranga ya Check-in ushobora kuyabikuza igihe yageze kuri RWF 1,000.
                </p>
                <p>
                  3. Check-in ya buri munsi ivugururwa saa 00:00 buri joro. Komeza ugaruke buri munsi ubone ibindi bihembo!
                </p>
              </>
            ) : (
              <>
                <p>1. Receive a RWF 100 reward upon your daily check-in.</p>
                <p>
                  2. Check-in rewards can be withdrawn once accumulated to the RWF 1,000 minimum withdrawal amount.
                </p>
                <p>
                  3. Daily check-in refreshes at 00:00 each day. Complete daily check-ins for extra surprises!
                </p>
              </>
            )}
          </div>
        </div>
      </div>
    </div>
  );
};
