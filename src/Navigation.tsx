import React from 'react';
import { LayoutGrid, ShoppingBag, Store, Wallet, User } from 'lucide-react';
import { Language } from '../types';

export type TabType = 'home' | 'products' | 'tasks' | 'billing' | 'team' | 'profile';

interface NavigationProps {
  currentTab: TabType;
  onChangeTab: (tab: TabType) => void;
  onShareInvite?: () => void;
  language: Language;
}

export const Navigation: React.FC<NavigationProps> = ({
  currentTab,
  onChangeTab,
  language,
}) => {
  const isRw = language === 'rw';

  const navItems: {
    id: TabType;
    labelRw: string;
    labelEn: string;
    icon: React.FC<{ className?: string }>;
  }[] = [
    { id: 'home', labelRw: 'Ahabanza', labelEn: 'Home', icon: LayoutGrid },
    { id: 'products', labelRw: 'Ibicuruzwa', labelEn: 'All Products', icon: ShoppingBag },
    { id: 'tasks', labelRw: 'Iduka', labelEn: 'My Store', icon: Store },
    { id: 'billing', labelRw: 'Wallet', labelEn: 'Billing', icon: Wallet },
    { id: 'profile', labelRw: 'Konti', labelEn: 'Account', icon: User },
  ];

  return (
    <nav className="fixed bottom-0 left-0 right-0 z-40 bg-white/95 backdrop-blur-md border-t border-[#d1e7d8] max-w-md md:max-w-4xl mx-auto pb-safe shadow-sm">
      <div className="grid grid-cols-5 h-[74px]">
        {navItems.map((item) => {
          const Icon = item.icon;
          const isActive =
            item.id === 'profile'
              ? currentTab === 'profile' || currentTab === 'team'
              : currentTab === item.id;

          return (
            <button
              key={item.id}
              type="button"
              onClick={() => onChangeTab(item.id)}
              className={`relative flex flex-col items-center justify-center gap-1 transition-colors cursor-pointer px-1 ${
                isActive ? 'text-[#16a34a]' : 'text-[#64748b] hover:text-[#15803d]'
              }`}
            >
              {isActive && (
                <span className="absolute top-0 inset-x-3 h-[3.5px] rounded-b-full bg-[#16a34a]" />
              )}
              <Icon
                className={`w-[24px] h-[24px] ${
                  isActive ? 'stroke-[2.6] fill-[#16a34a]/15' : 'stroke-[2]'
                }`}
              />
              <span
                className={`text-[12.5px] leading-none tracking-tight whitespace-nowrap ${
                  isActive ? 'font-black text-[#16a34a]' : 'font-bold text-[#475569]'
                }`}
              >
                {isRw ? item.labelRw : item.labelEn}
              </span>
            </button>
          );
        })}
      </div>
    </nav>
  );
};
