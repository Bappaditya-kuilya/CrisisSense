import React from 'react';
import type { TranslationStrings } from '../i18n/translations';

export type ActiveTab = 'queue' | 'map' | 'trust' | 'replay';

interface HeaderProps {
  activeTab: ActiveTab;
  onSelectTab: (tab: ActiveTab) => void;
  onNewReport: () => void;
  t: TranslationStrings;
}

export const Header: React.FC<HeaderProps> = ({
  activeTab,
  onSelectTab,
  onNewReport,
  t,
}) => {
  const navItems: Array<{ id: ActiveTab; label: string }> = [
    { id: 'queue', label: t.navQueue },
    { id: 'map', label: t.navMap },
    { id: 'trust', label: t.navTrust },
    { id: 'replay', label: t.navReplay },
  ];

  return (
    <header className="bg-[#21252A] text-white border-b border-[#373E46]">
      <div className="max-w-[1380px] mx-auto px-4 sm:px-6 h-16 flex items-center justify-between gap-8">
        {/* Zone 1: Brand Wordmark (single line, Ushahidi gold geometric accent) */}
        <button
          type="button"
          onClick={() => onSelectTab('queue')}
          className="flex items-center gap-2.5 text-left whitespace-nowrap shrink-0 focus-visible:outline-2 focus-visible:outline-offset-2 focus-visible:outline-[#FFC334] rounded"
        >
          <span
            aria-hidden="true"
            className="w-7 h-7 rounded bg-[#FFC334] text-[#1A1A1A] flex items-center justify-center font-black text-sm tracking-tight"
          >
            CS
          </span>
          <span className="text-lg font-black tracking-tight text-white">
            {t.appName}
          </span>
        </button>

        {/* Zone 2: Clean single-line text navigation links */}
        <nav aria-label="Primary navigation" className="hidden md:flex items-center gap-7">
          {navItems.map((item) => {
            const isActive = activeTab === item.id;
            return (
              <button
                key={item.id}
                type="button"
                onClick={() => onSelectTab(item.id)}
                aria-current={isActive ? 'page' : undefined}
                className={`relative py-5 text-sm font-bold whitespace-nowrap shrink-0 transition-colors focus-visible:outline-2 focus-visible:outline-offset-2 focus-visible:outline-[#FFC334] ${
                  isActive ? 'text-[#FFC334]' : 'text-[#D8DCE2] hover:text-white'
                }`}
              >
                {item.label}
                {isActive && (
                  <span
                    aria-hidden="true"
                    className="absolute bottom-0 left-0 right-0 h-[3px] bg-[#FFC334]"
                  />
                )}
              </button>
            );
          })}
        </nav>

        {/* Zone 3: Single Primary Action (iconic Ushahidi gold CTA) */}
        <div className="flex items-center shrink-0">
          <button
            type="button"
            onClick={onNewReport}
            className="px-4 py-2 text-sm font-bold bg-[#FFC334] text-[#1A1A1A] rounded hover:bg-[#E3AC24] transition-colors whitespace-nowrap shrink-0 focus-visible:outline-2 focus-visible:outline-offset-2 focus-visible:outline-white cursor-pointer"
          >
            {t.ctaNewReport}
          </button>
        </div>
      </div>

      {/* Compact mobile navigation row */}
      <nav
        aria-label="Mobile navigation"
        className="md:hidden border-t border-[#373E46] px-3 py-1.5 flex items-center gap-2 overflow-x-auto"
      >
        {navItems.map((item) => {
          const isActive = activeTab === item.id;
          return (
            <button
              key={item.id}
              type="button"
              onClick={() => onSelectTab(item.id)}
              aria-current={isActive ? 'page' : undefined}
              className={`px-3 py-2 text-xs font-bold rounded whitespace-nowrap shrink-0 transition-colors ${
                isActive
                  ? 'bg-[#FFC334] text-[#1A1A1A]'
                  : 'text-[#D8DCE2] hover:bg-[#2B3138]'
              }`}
            >
              {item.label}
            </button>
          );
        })}
      </nav>
    </header>
  );
};
