'use client';

import React, {useState} from 'react';
import {motion} from 'motion/react';
import {
  BarChart3,
  BookOpenCheck,
  CalendarCheck,
  CreditCard,
  Equal,
  GraduationCap,
  LayoutDashboard,
  Plus,
  Settings,
  Users,
  X,
} from 'lucide-react';
import {AcademySettings, TabView} from '@/types/tutor';

interface AppShellProps {
  activeTab: TabView;
  onTabChange: (tab: TabView) => void;
  settings: AcademySettings;
  onAddStudent: () => void;
  children: React.ReactNode;
}

const NAV_ITEMS: Array<{
  id: TabView;
  label: string;
  shortLabel: string;
  icon: React.ComponentType<{className?: string}>;
}> = [
  {id: 'dashboard', label: 'Dashboard', shortLabel: 'Dashboard', icon: LayoutDashboard},
  {id: 'students', label: 'Students', shortLabel: 'Students', icon: Users},
  {id: 'progress', label: 'Student Progress', shortLabel: 'Progress', icon: BarChart3},
  {id: 'fees', label: 'Monthly Fees', shortLabel: 'Fees', icon: CreditCard},
  {id: 'marks', label: 'Marks & Results', shortLabel: 'Marks', icon: BookOpenCheck},
  {id: 'attendance', label: 'Attendance', shortLabel: 'Attendance', icon: CalendarCheck},
  {id: 'settings', label: 'Academy Settings', shortLabel: 'Settings', icon: Settings},
];

const MOBILE_PRIMARY_TABS: Array<{
  id: TabView;
  label: string;
  icon: React.ComponentType<{className?: string}>;
}> = [
  {id: 'dashboard', label: 'Dashboard', icon: LayoutDashboard},
  {id: 'students', label: 'Students', icon: Users},
  {id: 'fees', label: 'Fees', icon: CreditCard},
  {id: 'marks', label: 'Marks', icon: BookOpenCheck},
];

export function AppShell({
  activeTab,
  onTabChange,
  settings,
  onAddStudent,
  children,
}: AppShellProps) {
  const [moreSheetOpen, setMoreSheetOpen] = useState(false);

  const currentNav = NAV_ITEMS.find((n) => n.id === activeTab) || NAV_ITEMS[0];
  const isMoreActive =
    activeTab === 'attendance' ||
    activeTab === 'settings' ||
    activeTab === 'progress' ||
    moreSheetOpen;

  return (
    <div className="min-h-screen text-stone-100 flex flex-col md:flex-row">
      {/* Desktop Left Sidebar */}
      <aside className="hidden md:flex md:w-64 md:flex-col md:fixed md:inset-y-0 neu-sidebar z-30">
        <div className="px-5 h-16 flex items-center gap-3 border-b border-[#A98436]/15">
          <div className="w-9 h-9 rounded-xl lux-btn-primary flex items-center justify-center shrink-0">
            <GraduationCap className="w-5 h-5 text-[#120F08]" />
          </div>
          <div className="min-w-0">
            <p className="font-heading text-sm font-bold text-stone-100 tracking-tight truncate">
              {settings.academyName}
            </p>
            <p className="text-xs text-[#C4A050]/85 truncate">{settings.tutorName}</p>
          </div>
        </div>

        <nav className="flex-1 px-3 py-5 space-y-2.5 overflow-y-auto no-scrollbar" aria-label="Main navigation">
          {NAV_ITEMS.map((item) => {
            const Icon = item.icon;
            const isActive = activeTab === item.id;
            return (
              <motion.button
                key={item.id}
                type="button"
                whileTap={{scale: 0.98}}
                onClick={() => onTabChange(item.id)}
                className={`relative w-full flex items-center gap-3 px-3.5 py-2.5 rounded-xl text-sm whitespace-nowrap font-heading cursor-pointer transition-colors ${
                  isActive
                    ? 'text-[#120F08] font-bold'
                    : 'neu-btn font-semibold text-stone-300 hover:text-stone-100'
                }`}
              >
                {isActive && (
                  <motion.span
                    layoutId="desktopNavActive"
                    transition={{type: 'spring', stiffness: 420, damping: 32, mass: 0.72}}
                    className="absolute inset-0 rounded-xl lux-btn-primary"
                  />
                )}
                <Icon className="relative z-10 w-4 h-4 shrink-0" />
                <span className="relative z-10">{item.label}</span>
              </motion.button>
            );
          })}
        </nav>

        <div className="p-4 border-t border-[#A98436]/15">
          <motion.button
            type="button"
            whileTap={{scale: 0.97}}
            onClick={onAddStudent}
            className="w-full flex items-center justify-center gap-2 px-4 py-2.5 rounded-xl lux-btn-primary text-[#120F08] text-sm font-heading font-bold whitespace-nowrap cursor-pointer"
          >
            <Plus className="w-4 h-4 shrink-0" />
            <span>Add Student</span>
          </motion.button>
        </div>
      </aside>

      {/* Main Content Area */}
      <div className="flex-1 md:pl-64 flex flex-col min-h-screen">
        {/* Top Bar (Compact 56px) */}
        <header className="sticky top-0 z-20 h-14 neu-topbar px-4 sm:px-6 lg:px-8 flex items-center justify-between gap-4">
          <div className="flex items-center gap-3 min-w-0">
            <div className="md:hidden w-8 h-8 rounded-xl lux-btn-primary flex items-center justify-center shrink-0">
              <GraduationCap className="w-4 h-4 text-[#120F08]" />
            </div>
            <h1 className="font-heading text-base sm:text-lg font-bold tracking-tight text-stone-100 truncate">
              {currentNav.label}
            </h1>
          </div>

          <motion.button
            type="button"
            whileTap={{scale: 0.96}}
            onClick={onAddStudent}
            className="inline-flex items-center gap-1.5 px-4 py-2 rounded-xl lux-btn-primary text-[#120F08] text-xs sm:text-sm font-heading font-bold whitespace-nowrap shrink-0 min-h-[40px] cursor-pointer"
          >
            <Plus className="w-4 h-4 shrink-0" />
            <span>Add Student</span>
          </motion.button>
        </header>

        {/* Scrollable Workspace */}
        <main className="flex-1 px-4 sm:px-6 lg:px-8 py-6 pb-28 md:pb-8 max-w-7xl w-full mx-auto">
          {children}
        </main>
      </div>

      {/* Reference-Inspired Floating Bottom Navigation Bar (Mobile Only — 100% GPU-Composited CSS) */}
      <nav
        aria-label="Mobile navigation"
        className="md:hidden fixed bottom-3 inset-x-3 max-w-[392px] mx-auto z-40"
        style={{paddingBottom: 'env(safe-area-inset-bottom, 0px)'}}
      >
        <div className="td-dock-shell rounded-[24px] p-[7px] flex items-center gap-[9px]">
          {/* Left Elevated Capsule containing Dashboard, Students, Fees, Marks */}
          {(() => {
            const activePrimaryIndex = moreSheetOpen
              ? -1
              : MOBILE_PRIMARY_TABS.findIndex((item) => item.id === activeTab);
            const hasActivePrimary = activePrimaryIndex >= 0;

            return (
              <div className="td-dock-bar flex-1 h-[54px] rounded-[18px] relative grid grid-cols-4 items-center">
                {/* Static subtle vertical hairline dividers aligned cleanly to 25% / 50% / 75% */}
                <span
                  aria-hidden="true"
                  className="pointer-events-none absolute top-1/2 -translate-y-1/2 left-1/4 w-px h-7 bg-gradient-to-b from-transparent via-white/[0.12] to-transparent"
                />
                <span
                  aria-hidden="true"
                  className="pointer-events-none absolute top-1/2 -translate-y-1/2 left-2/4 w-px h-7 bg-gradient-to-b from-transparent via-white/[0.12] to-transparent"
                />
                <span
                  aria-hidden="true"
                  className="pointer-events-none absolute top-1/2 -translate-y-1/2 left-3/4 w-px h-7 bg-gradient-to-b from-transparent via-white/[0.12] to-transparent"
                />

                {/* Pure CSS compositor-thread sliding brushed-gold indicator (never blocked by React/JS) */}
                <div
                  aria-hidden="true"
                  className="td-dock-slider pointer-events-none absolute inset-y-0 left-0 w-1/4 flex flex-col items-center justify-center gap-1.5"
                  style={{
                    transform: `translate3d(${(hasActivePrimary ? activePrimaryIndex : 0) * 100}%, 0, 0)`,
                    opacity: hasActivePrimary ? 1 : 0,
                  }}
                >
                  {/* Soft warm champagne glow behind active icon */}
                  <span className="absolute inset-x-1.5 inset-y-1 rounded-[14px] bg-[radial-gradient(ellipse_80%_65%_at_50%_95%,rgba(196,160,80,0.22),transparent_72%)]" />
                  {/* Invisible spacer matching icon height for exact sub-pixel dash alignment */}
                  <span className="w-[21px] h-[21px] shrink-0" />
                  {/* Gliding brushed-gold active underline bar */}
                  <span className="relative w-6 h-[2.5px] rounded-full td-dock-glow-bar" />
                </div>

                {MOBILE_PRIMARY_TABS.map((item) => {
                  const Icon = item.icon;
                  const isActive = activeTab === item.id && !moreSheetOpen;
                  return (
                    <button
                      key={item.id}
                      type="button"
                      aria-label={item.label}
                      aria-current={isActive ? 'page' : undefined}
                      title={item.label}
                      onClick={() => {
                        setMoreSheetOpen(false);
                        if (activeTab !== item.id) {
                          onTabChange(item.id);
                        }
                      }}
                      className="td-dock-btn relative z-10 w-full h-full flex flex-col items-center justify-center gap-1.5 cursor-pointer select-none"
                    >
                      <Icon
                        className={`w-[21px] h-[21px] transition-[color,transform] duration-200 ease-out ${
                          isActive
                            ? 'text-[#F5F2EB] stroke-[1.9] -translate-y-[1px] scale-[1.04]'
                            : 'text-stone-400 stroke-[1.6] scale-100'
                        }`}
                      />
                      <span className="sr-only">{item.label}</span>

                      {/* Subtle quiet inactive dash aligned identically with gliding bar */}
                      <span
                        aria-hidden="true"
                        className={`w-6 h-[2.5px] rounded-full transition-opacity duration-150 ${
                          isActive ? 'opacity-0' : 'opacity-100 bg-white/[0.08]'
                        }`}
                      />
                    </button>
                  );
                })}
              </div>
            );
          })()}

          {/* Right Rounded-Square "More" Button with Metallic Brushed-Gold Rim */}
          <button
            type="button"
            aria-label="More"
            aria-expanded={moreSheetOpen}
            title="More"
            onClick={() => setMoreSheetOpen((v) => !v)}
            className={`td-dock-more-ring w-[54px] h-[54px] shrink-0 rounded-[18px] p-[3.5px] cursor-pointer relative select-none ${
              isMoreActive ? 'brightness-110' : ''
            }`}
          >
            <div className="td-dock-more-core w-full h-full rounded-[14.5px] flex items-center justify-center">
              <span
                className="flex items-center justify-center transition-transform duration-200 ease-out"
                style={{transform: moreSheetOpen ? 'rotate(90deg)' : 'rotate(0deg)'}}
              >
                {moreSheetOpen ? (
                  <X className="w-[22px] h-[22px] text-[#C4A050] stroke-[1.9]" />
                ) : (
                  <Equal className="w-[22px] h-[22px] text-[#F5F2EB] stroke-[1.9]" />
                )}
              </span>
            </div>
            <span className="sr-only">More</span>
          </button>
        </div>
      </nav>

      {/* Mobile "More" Bottom Sheet — Pure GPU-Composited CSS Slide (zero backdrop-blur lag) */}
      <div
        aria-hidden={!moreSheetOpen}
        className={`td-sheet-backdrop md:hidden fixed inset-0 z-50 bg-black/78 flex items-end ${
          moreSheetOpen ? 'opacity-100 pointer-events-auto' : 'opacity-0 pointer-events-none'
        }`}
        onClick={() => setMoreSheetOpen(false)}
      >
        <div
          className="td-sheet-panel w-full neu-modal rounded-t-3xl p-5 pb-28 space-y-3"
          style={{
            transform: moreSheetOpen ? 'translate3d(0, 0, 0)' : 'translate3d(0, 100%, 0)',
          }}
          onClick={(e) => e.stopPropagation()}
        >
          <div className="mx-auto w-10 h-1 rounded-full bg-[#BA9445]/40 mb-1" />
          <div className="flex items-center justify-between pb-3 border-b border-[#A98436]/15">
            <p className="font-heading text-sm font-bold text-stone-100">
              {settings.academyName}
            </p>
            <button
              type="button"
              onClick={() => setMoreSheetOpen(false)}
              className="min-h-[40px] min-w-[40px] rounded-xl neu-btn flex items-center justify-center text-stone-400 hover:text-stone-100 cursor-pointer"
              aria-label="Close menu"
            >
              <X className="w-5 h-5" />
            </button>
          </div>

          <button
            type="button"
            onClick={() => {
              onTabChange('progress');
              setMoreSheetOpen(false);
            }}
            className={`w-full min-h-[48px] flex items-center gap-3 px-4 rounded-xl text-sm font-heading cursor-pointer ${
              activeTab === 'progress'
                ? 'lux-btn-primary text-[#120F08] font-bold'
                : 'neu-btn font-semibold text-stone-200'
            }`}
          >
            <BarChart3 className="w-5 h-5" />
            <span>Student Progress Analytics</span>
          </button>

          <button
            type="button"
            onClick={() => {
              onTabChange('attendance');
              setMoreSheetOpen(false);
            }}
            className={`w-full min-h-[48px] flex items-center gap-3 px-4 rounded-xl text-sm font-heading cursor-pointer ${
              activeTab === 'attendance'
                ? 'lux-btn-primary text-[#120F08] font-bold'
                : 'neu-btn font-semibold text-stone-200'
            }`}
          >
            <CalendarCheck className="w-5 h-5" />
            <span>Daily Attendance</span>
          </button>

          <button
            type="button"
            onClick={() => {
              onTabChange('settings');
              setMoreSheetOpen(false);
            }}
            className={`w-full min-h-[48px] flex items-center gap-3 px-4 rounded-xl text-sm font-heading cursor-pointer ${
              activeTab === 'settings'
                ? 'lux-btn-primary text-[#120F08] font-bold'
                : 'neu-btn font-semibold text-stone-200'
            }`}
          >
            <Settings className="w-5 h-5" />
            <span>Academy Settings &amp; Backup</span>
          </button>
        </div>
      </div>
    </div>
  );
}
