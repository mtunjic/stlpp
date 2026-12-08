import { Menu, X } from 'lucide-react';
import { useState } from 'react';

export type WorkbenchTab = 'demos' | 'containers' | 'algorithms' | 'benchmarks';

interface TopBarProps {
  activeTab: WorkbenchTab;
  onSelectTab: (tab: WorkbenchTab) => void;
  onVerifySuite: () => void;
}

const NAV_ITEMS: ReadonlyArray<{ id: WorkbenchTab; label: string }> = [
  { id: 'demos', label: 'Demos' },
  { id: 'containers', label: 'Containers' },
  { id: 'algorithms', label: 'Algorithms' },
  { id: 'benchmarks', label: 'Benchmarks' },
];

export function TopBar({ activeTab, onSelectTab, onVerifySuite }: TopBarProps) {
  const [mobileOpen, setMobileOpen] = useState(false);

  const handleNav = (id: WorkbenchTab) => {
    onSelectTab(id);
    setMobileOpen(false);
  };

  return (
    <header className="sticky top-0 z-30 border-b border-slate-200 bg-white">
      <div className="mx-auto flex h-14 max-w-[1440px] items-center justify-between gap-8 px-4 sm:px-6 lg:px-8">
        {/* Zone 1: Single text wordmark */}
        <a
          href="#demos"
          onClick={(e) => {
            e.preventDefault();
            handleNav('demos');
          }}
          className="font-display text-lg font-bold tracking-tight text-[#123a6b] whitespace-nowrap shrink-0 focus-visible:outline-2 focus-visible:outline-offset-2 focus-visible:outline-[#123a6b]"
        >
          STL++
        </a>

        {/* Zone 2: Clean single-line text navigation */}
        <nav aria-label="Primary navigation" className="hidden md:flex items-center gap-7">
          {NAV_ITEMS.map((item) => {
            const isActive = activeTab === item.id;
            return (
              <button
                key={item.id}
                type="button"
                onClick={() => handleNav(item.id)}
                aria-current={isActive ? 'page' : undefined}
                className={`relative py-4 text-sm font-medium whitespace-nowrap shrink-0 transition-colors focus-visible:outline-2 focus-visible:outline-offset-2 focus-visible:outline-[#123a6b] ${
                  isActive ? 'text-[#123a6b]' : 'text-slate-600 hover:text-slate-900'
                }`}
              >
                {item.label}
                {isActive && (
                  <span
                    aria-hidden="true"
                    className="absolute inset-x-0 bottom-0 h-0.5 bg-[#123a6b]"
                  />
                )}
              </button>
            );
          })}
        </nav>

        {/* Zone 3: Single primary action (+ mobile menu toggle on narrow viewports) */}
        <div className="flex items-center gap-2 shrink-0">
          <button
            type="button"
            onClick={onVerifySuite}
            className="rounded-md bg-[#123a6b] px-4 py-2 text-xs font-medium text-white transition-colors hover:bg-[#0c2749] whitespace-nowrap shrink-0 focus-visible:outline-2 focus-visible:outline-offset-2 focus-visible:outline-[#123a6b]"
          >
            Verify Suite
          </button>
          <button
            type="button"
            aria-label={mobileOpen ? 'Close navigation menu' : 'Open navigation menu'}
            aria-expanded={mobileOpen}
            onClick={() => setMobileOpen((prev) => !prev)}
            className="inline-flex h-10 w-10 items-center justify-center rounded-md border border-slate-200 text-slate-700 hover:bg-slate-50 md:hidden"
          >
            {mobileOpen ? <X className="h-4 w-4" /> : <Menu className="h-4 w-4" />}
          </button>
        </div>
      </div>

      {mobileOpen && (
        <nav
          aria-label="Mobile navigation"
          className="border-t border-slate-200 bg-white px-4 py-2 md:hidden"
        >
          <div className="flex flex-col">
            {NAV_ITEMS.map((item) => {
              const isActive = activeTab === item.id;
              return (
                <button
                  key={item.id}
                  type="button"
                  onClick={() => handleNav(item.id)}
                  aria-current={isActive ? 'page' : undefined}
                  className={`flex min-h-[44px] items-center justify-between border-b border-slate-100 text-left text-sm font-medium last:border-b-0 ${
                    isActive ? 'text-[#123a6b]' : 'text-slate-700'
                  }`}
                >
                  <span>{item.label}</span>
                  {isActive && <span className="text-xs text-[#123a6b]">Active</span>}
                </button>
              );
            })}
          </div>
        </nav>
      )}
    </header>
  );
}
