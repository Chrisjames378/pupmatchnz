import React from 'react';
import { ShoppingBag } from 'lucide-react';

export type MainSection = 'shop' | 'adopt' | 'planner' | 'orders' | 'kids';

interface TopBarProps {
  activeSection: MainSection;
  onSelectSection: (section: MainSection) => void;
  bagCount: number;
  onOpenBag: () => void;
}

const NAV_ITEMS: { id: MainSection; label: string }[] = [
  { id: 'shop', label: 'Shop' },
  { id: 'adopt', label: 'Adopt & Match' },
  { id: 'planner', label: 'Planner & Tools' },
  { id: 'orders', label: 'Orders' },
  { id: 'kids', label: "Daughter's Corner" },
];

export const TopBar: React.FC<TopBarProps> = ({
  activeSection,
  onSelectSection,
  bagCount,
  onOpenBag,
}) => {
  return (
    <header className="sticky top-0 z-30 bg-[#FAF9F6]/95 backdrop-blur-sm border-b border-stone-200/80 no-print">
      <div className="max-w-7xl mx-auto px-4 sm:px-6 h-16 flex items-center justify-between gap-8">
        {/* Zone 1: Single text element wordmark */}
        <button
          type="button"
          onClick={() => onSelectSection('shop')}
          className="font-display text-xl font-semibold tracking-tight text-stone-900 whitespace-nowrap shrink-0 cursor-pointer focus-visible:outline-2 focus-visible:outline-offset-4 focus-visible:outline-teal-800"
        >
          PupMatch NZ
        </button>

        {/* Zone 2: Clean single-line text navigation links */}
        <nav
          aria-label="Primary navigation"
          className="flex items-center gap-5 sm:gap-7 overflow-x-auto no-scrollbar"
        >
          {NAV_ITEMS.map((item) => {
            const isActive = activeSection === item.id;
            return (
              <button
                key={item.id}
                type="button"
                onClick={() => onSelectSection(item.id)}
                className={`py-1 text-sm font-medium whitespace-nowrap shrink-0 border-b-2 transition-colors duration-150 cursor-pointer focus-visible:outline-2 focus-visible:outline-offset-4 focus-visible:outline-teal-800 ${
                  isActive
                    ? 'border-teal-800 text-stone-950'
                    : 'border-transparent text-stone-600 hover:text-stone-950 hover:border-stone-300'
                }`}
              >
                {item.label}
              </button>
            );
          })}
        </nav>

        {/* Zone 3: Single primary action */}
        <div className="shrink-0">
          <button
            type="button"
            onClick={onOpenBag}
            className="inline-flex items-center gap-2 px-4 py-2 rounded-lg bg-teal-900 hover:bg-teal-950 text-white text-xs sm:text-sm font-medium transition-colors duration-150 whitespace-nowrap shrink-0 cursor-pointer focus-visible:outline-2 focus-visible:outline-offset-2 focus-visible:outline-teal-800"
          >
            <ShoppingBag className="w-4 h-4" />
            <span className="tabular-nums">Bag ({bagCount})</span>
          </button>
        </div>
      </div>
    </header>
  );
};
