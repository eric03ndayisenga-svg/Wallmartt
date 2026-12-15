import React, { useState } from 'react';
import {
  CreditCard,
  Menu,
  X,
  Home,
  Store,
  Wallet,
  Banknote,
  Users,
  Info,
  Headphones,
  ClipboardList,
  HelpCircle,
  Shield,
  LogOut,
  CheckSquare,
  Download,
} from 'lucide-react';
import { Language } from '../types';
import { TabType } from './Navigation';

interface MemberTopBarProps {
  language: Language;
  isAdmin?: boolean;
  onCardAction?: () => void;
  onBrandClick?: () => void;
  onNavigate?: (tab: TabType) => void;
  onOpenDeposit?: () => void;
  onOpenWithdraw?: () => void;
  onOpenAbout?: () => void;
  onOpenSupport?: () => void;
  onOpenRecords?: () => void;
  onOpenFaq?: () => void;
  onToggleLanguage?: () => void;
  onOpenAdmin?: () => void;
  onOpenDownloadApp?: () => void;
  onLogout?: () => void;
}

export const MemberTopBar: React.FC<MemberTopBarProps> = ({
  language,
  isAdmin = false,
  onCardAction,
  onBrandClick,
  onNavigate,
  onOpenDeposit,
  onOpenWithdraw,
  onOpenAbout,
  onOpenSupport,
  onOpenRecords,
  onOpenFaq,
  onOpenAdmin,
  onOpenDownloadApp,
  onLogout,
}) => {
  const isRw = language === 'rw';
  const [menuOpen, setMenuOpen] = useState(false);

  const runAction = (fn?: () => void) => {
    setMenuOpen(false);
    if (fn) fn();
  };

  return (
    <>
      <header className="sticky top-0 z-40 bg-white border-b border-[#d1e7d8] px-4 py-3 flex items-center justify-between w-full max-w-md md:max-w-4xl mx-auto">
        <button
          type="button"
          onClick={() => runAction(onBrandClick || (() => onNavigate?.('home')))}
          className="text-left cursor-pointer group flex flex-col"
        >
          <span className="font-display text-[21px] font-black tracking-[0.22em] text-[#0f172a] uppercase leading-none">
            MEMBER
          </span>
          <span className="text-[13px] font-extrabold tracking-[0.2em] text-[#16a34a] uppercase mt-1 leading-none">
            WALMART
          </span>
        </button>

        <div className="flex items-start gap-3 shrink-0">
          <button
            type="button"
            onClick={() =>
              runAction(
                onCardAction ||
                  (onNavigate ? () => onNavigate('billing') : undefined) ||
                  onOpenDeposit ||
                  onOpenWithdraw
              )
            }
            aria-label={isRw ? 'Wallet & Kubitsa' : 'Wallet & Billing'}
            className="w-11 h-11 rounded-full border border-[#cbd5e1] bg-white hover:border-[#16a34a] text-[#0f172a] hover:text-[#16a34a] flex items-center justify-center transition-colors cursor-pointer"
          >
            <CreditCard className="w-[20px] h-[20px] stroke-[2]" />
          </button>

          <button
            type="button"
            onClick={() => setMenuOpen((prev) => !prev)}
            aria-label="Member Menu"
            className="flex flex-col items-center cursor-pointer group"
          >
            <span className="w-11 h-11 rounded-full bg-[#15803d] group-hover:bg-[#16a34a] text-white flex items-center justify-center transition-colors shadow-sm">
              {menuOpen ? (
                <X className="w-[20px] h-[20px] stroke-[2.4]" />
              ) : (
                <Menu className="w-[20px] h-[20px] stroke-[2.4]" />
              )}
            </span>
            <span className="text-[10.5px] font-extrabold tracking-[0.16em] text-[#0f172a] uppercase mt-1 leading-none">
              MENU
            </span>
          </button>
        </div>
      </header>

      {/* Clean Slide-down Walmart Green & White Navigation Drawer */}
      {menuOpen && (
        <div
          className="fixed inset-0 z-50 bg-[#0f172a]/55 backdrop-blur-xs flex justify-center items-start animate-in fade-in duration-150"
          onClick={() => setMenuOpen(false)}
        >
          <div
            className="w-full max-w-md md:max-w-lg bg-white border-b-4 border-[#16a34a] shadow-2xl overflow-hidden animate-in slide-in-from-top duration-150"
            onClick={(e) => e.stopPropagation()}
          >
            <div className="px-4 py-3.5 bg-gradient-to-r from-[#16a34a] to-[#15803d] text-white flex items-center justify-between">
              <div>
                <span className="text-xs font-extrabold tracking-[0.2em] text-white/90 uppercase block">
                  WALMART MEMBER
                </span>
                <span className="text-xl font-black text-white">
                  {isRw ? 'Ibikubiyemo' : 'Navigation Menu'}
                </span>
              </div>
              <button
                type="button"
                onClick={() => setMenuOpen(false)}
                aria-label="Close Menu"
                className="w-10 h-10 rounded-full bg-white/20 hover:bg-white/30 text-white flex items-center justify-center cursor-pointer"
              >
                <X className="w-5 h-5" />
              </button>
            </div>

            <div className="p-4 grid grid-cols-2 gap-2.5 max-h-[75vh] overflow-y-auto">
              {onNavigate && (
                <>
                  <button
                    type="button"
                    onClick={() => runAction(() => onNavigate('home'))}
                    className="flex items-center gap-2.5 px-3.5 py-3.5 rounded-xl border border-[#d1fae5] hover:border-[#059669] hover:bg-[#ecfdf5] text-left cursor-pointer"
                  >
                    <Home className="w-5 h-5 text-[#059669] shrink-0" />
                    <span className="text-[15px] font-bold text-[#0f172a]">
                      {isRw ? 'Ahabanza' : 'Home'}
                    </span>
                  </button>

                  <button
                    type="button"
                    onClick={() => runAction(() => onNavigate('products'))}
                    className="flex items-center gap-2.5 px-3.5 py-3.5 rounded-xl border border-[#d1fae5] hover:border-[#059669] hover:bg-[#ecfdf5] text-left cursor-pointer"
                  >
                    <Store className="w-5 h-5 text-[#047857] shrink-0" />
                    <span className="text-[15px] font-bold text-[#0f172a]">
                      {isRw ? 'Ibicuruzwa VIP' : 'All Products'}
                    </span>
                  </button>

                  <button
                    type="button"
                    onClick={() => runAction(() => onNavigate('tasks'))}
                    className="flex items-center gap-2.5 px-3.5 py-3.5 rounded-xl border border-[#d1fae5] hover:border-[#059669] hover:bg-[#ecfdf5] text-left cursor-pointer"
                  >
                    <CheckSquare className="w-5 h-5 text-[#059669] shrink-0" />
                    <span className="text-[15px] font-bold text-[#0f172a]">
                      {isRw ? 'Iduka Ryanjye' : 'My Store'}
                    </span>
                  </button>

                  <button
                    type="button"
                    onClick={() => runAction(() => onNavigate('billing'))}
                    className="flex items-center gap-2.5 px-3.5 py-3.5 rounded-xl border border-[#d1fae5] hover:border-[#059669] hover:bg-[#ecfdf5] text-left cursor-pointer"
                  >
                    <Wallet className="w-5 h-5 text-[#047857] shrink-0" />
                    <span className="text-[15px] font-bold text-[#0f172a]">
                      {isRw ? 'Wallet & Billing' : 'Wallet & Billing'}
                    </span>
                  </button>
                </>
              )}

              {onOpenDeposit && (
                <button
                  type="button"
                  onClick={() => runAction(onOpenDeposit)}
                  className="flex items-center gap-2.5 px-3.5 py-3.5 rounded-xl border border-[#d1fae5] hover:border-[#059669] hover:bg-[#ecfdf5] text-left cursor-pointer"
                >
                  <Wallet className="w-5 h-5 text-[#059669] shrink-0" />
                  <span className="text-[15px] font-bold text-[#0f172a]">
                    {isRw ? 'Kubitsa' : 'Deposit'}
                  </span>
                </button>
              )}

              {onOpenWithdraw && (
                <button
                  type="button"
                  onClick={() => runAction(onOpenWithdraw)}
                  className="flex items-center gap-2.5 px-3.5 py-3.5 rounded-xl border border-[#d1fae5] hover:border-[#059669] hover:bg-[#ecfdf5] text-left cursor-pointer"
                >
                  <Banknote className="w-5 h-5 text-[#047857] shrink-0" />
                  <span className="text-[15px] font-bold text-[#0f172a]">
                    {isRw ? 'Kubikuza' : 'Withdraw'}
                  </span>
                </button>
              )}

              {onNavigate && (
                <button
                  type="button"
                  onClick={() => runAction(() => onNavigate('team'))}
                  className="flex items-center gap-2.5 px-3.5 py-3.5 rounded-xl border border-[#d1fae5] hover:border-[#059669] hover:bg-[#ecfdf5] text-left cursor-pointer"
                >
                  <Users className="w-5 h-5 text-[#059669] shrink-0" />
                  <span className="text-[15px] font-bold text-[#0f172a]">
                    {isRw ? 'Itsinda (Network)' : 'Network / Team'}
                  </span>
                </button>
              )}

              {onOpenAbout && (
                <button
                  type="button"
                  onClick={() => runAction(onOpenAbout)}
                  className="flex items-center gap-2.5 px-3.5 py-3.5 rounded-xl border border-[#d1fae5] hover:border-[#059669] hover:bg-[#ecfdf5] text-left cursor-pointer"
                >
                  <Info className="w-5 h-5 text-[#047857] shrink-0" />
                  <span className="text-[15px] font-bold text-[#0f172a]">
                    {isRw ? 'Ibyerekeye' : 'About Us'}
                  </span>
                </button>
              )}

              {onOpenSupport && (
                <button
                  type="button"
                  onClick={() => runAction(onOpenSupport)}
                  className="flex items-center gap-2.5 px-3.5 py-3.5 rounded-xl border border-[#d1fae5] hover:border-[#059669] hover:bg-[#ecfdf5] text-left cursor-pointer"
                >
                  <Headphones className="w-5 h-5 text-[#059669] shrink-0" />
                  <span className="text-[15px] font-bold text-[#0f172a]">
                    {isRw ? 'Ubufasha' : 'Support'}
                  </span>
                </button>
              )}

              {onOpenRecords && (
                <button
                  type="button"
                  onClick={() => runAction(onOpenRecords)}
                  className="flex items-center gap-2.5 px-3.5 py-3.5 rounded-xl border border-[#d1fae5] hover:border-[#059669] hover:bg-[#ecfdf5] text-left cursor-pointer"
                >
                  <ClipboardList className="w-5 h-5 text-[#047857] shrink-0" />
                  <span className="text-[15px] font-bold text-[#0f172a]">
                    {isRw ? 'Ibyakozwe' : 'Records'}
                  </span>
                </button>
              )}

              {onOpenFaq && (
                <button
                  type="button"
                  onClick={() => runAction(onOpenFaq)}
                  className="flex items-center gap-2.5 px-3.5 py-3.5 rounded-xl border border-[#d1fae5] hover:border-[#059669] hover:bg-[#ecfdf5] text-left cursor-pointer"
                >
                  <HelpCircle className="w-5 h-5 text-[#059669] shrink-0" />
                  <span className="text-[15px] font-bold text-[#0f172a]">FAQ</span>
                </button>
              )}

              {onOpenDownloadApp && (
                <button
                  type="button"
                  onClick={() => runAction(onOpenDownloadApp)}
                  className="flex items-center gap-2.5 px-3.5 py-3.5 rounded-xl border border-[#d1fae5] hover:border-[#059669] hover:bg-[#ecfdf5] text-left cursor-pointer"
                >
                  <Download className="w-5 h-5 text-[#047857] shrink-0" />
                  <span className="text-[15px] font-bold text-[#0f172a]">
                    {isRw ? 'Kuramo App' : 'Install App'}
                  </span>
                </button>
              )}

              {isAdmin && onOpenAdmin && (
                <button
                  type="button"
                  onClick={() => runAction(onOpenAdmin)}
                  className="flex items-center gap-2.5 px-3.5 py-3.5 rounded-xl bg-gradient-to-r from-[#059669] to-[#047857] text-white text-left cursor-pointer shadow-sm col-span-2"
                >
                  <Shield className="w-5 h-5 shrink-0" />
                  <span className="text-[15px] font-bold">Admin Console</span>
                </button>
              )}
            </div>

            {onLogout && (
              <div className="px-4 py-3 border-t border-[#d1fae5] bg-[#f1f7f4]">
                <button
                  type="button"
                  onClick={() => runAction(onLogout)}
                  className="w-full py-3 px-4 rounded-xl border-2 border-[#059669] bg-white hover:bg-[#059669] text-[#047857] hover:text-white text-[15px] font-bold flex items-center justify-center gap-2 cursor-pointer transition-colors"
                >
                  <LogOut className="w-4 h-4" />
                  <span>{isRw ? 'Sohoka muri konti' : 'Log out'}</span>
                </button>
              </div>
            )}
          </div>
        </div>
      )}
    </>
  );
};
