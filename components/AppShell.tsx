'use client';

import React, {useState} from 'react';
import {
  BarChart3,
  BookOpenCheck,
  CalendarCheck,
  CreditCard,
  GraduationCap,
  LayoutDashboard,
  Menu,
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

  return (
    <div className="min-h-screen text-stone-100 flex flex-col md:flex-row">
      {/* Desktop Left Sidebar */}
      <aside className="hidden md:flex md:w-64 md:flex-col md:fixed md:inset-y-0 neu-sidebar backdrop-blur-xl z-30">
        <div className="px-5 h-16 flex items-center gap-3 border-b border-[#C8A24A]/15">
          <div className="w-9 h-9 rounded-xl lux-btn-primary flex items-center justify-center shrink-0">
            <GraduationCap className="w-5 h-5 text-[#120F08]" />
          </div>
          <div className="min-w-0">
            <p className="text-sm font-semibold text-stone-100 tracking-tight truncate">
              {settings.academyName}
            </p>
            <p className="text-xs text-[#DFC070]/80 truncate">{settings.tutorName}</p>
          </div>
        </div>

        <nav className="flex-1 px-3 py-5 space-y-2.5 overflow-y-auto" aria-label="Main navigation">
          {NAV_ITEMS.map((item) => {
            const Icon = item.icon;
            const isActive = activeTab === item.id;
            return (
              <button
                key={item.id}
                type="button"
                onClick={() => onTabChange(item.id)}
                className={`w-full flex items-center gap-3 px-3.5 py-2.5 rounded-xl text-sm whitespace-nowrap ${
                  isActive
                    ? 'lux-btn-primary text-[#120F08] font-semibold'
                    : 'neu-btn font-medium text-stone-300 hover:text-stone-100'
                }`}
              >
                <Icon className="w-4 h-4 shrink-0" />
                <span>{item.label}</span>
              </button>
            );
          })}
        </nav>

        <div className="p-4 border-t border-[#C8A24A]/15">
          <button
            type="button"
            onClick={onAddStudent}
            className="w-full flex items-center justify-center gap-2 px-4 py-2.5 rounded-xl lux-btn-primary text-[#120F08] text-sm font-semibold whitespace-nowrap"
          >
            <Plus className="w-4 h-4 shrink-0" />
            <span>Add Student</span>
          </button>
        </div>
      </aside>

      {/* Main Content Area */}
      <div className="flex-1 md:pl-64 flex flex-col min-h-screen">
        {/* Top Bar (Compact 56px) */}
        <header className="sticky top-0 z-20 h-14 neu-topbar backdrop-blur-xl px-4 sm:px-6 lg:px-8 flex items-center justify-between gap-4">
          <div className="flex items-center gap-3 min-w-0">
            <div className="md:hidden w-8 h-8 rounded-xl lux-btn-primary flex items-center justify-center shrink-0">
              <GraduationCap className="w-4 h-4 text-[#120F08]" />
            </div>
            <h1 className="text-base sm:text-lg font-semibold tracking-tight text-stone-100 truncate">
              {currentNav.label}
            </h1>
          </div>

          <button
            type="button"
            onClick={onAddStudent}
            className="inline-flex items-center gap-1.5 px-4 py-2 rounded-xl lux-btn-primary text-[#120F08] text-xs sm:text-sm font-semibold whitespace-nowrap shrink-0 min-h-[40px]"
          >
            <Plus className="w-4 h-4 shrink-0" />
            <span>Add Student</span>
          </button>
        </header>

        {/* Scrollable Workspace */}
        <main className="flex-1 px-4 sm:px-6 lg:px-8 py-6 pb-24 md:pb-8 max-w-7xl w-full mx-auto">
          {children}
        </main>
      </div>

      {/* Mobile Bottom Navigation Bar (lowest edge of screen) */}
      <nav
        aria-label="Mobile navigation"
        className="md:hidden fixed bottom-0 left-0 right-0 z-40 h-16 neu-dock backdrop-blur-xl grid grid-cols-5 items-center gap-1.5 px-2"
      >
        {MOBILE_PRIMARY_TABS.map((item) => {
          const Icon = item.icon;
          const isActive = activeTab === item.id;
          return (
            <button
              key={item.id}
              type="button"
              onClick={() => {
                setMoreSheetOpen(false);
                onTabChange(item.id);
              }}
              className={`min-h-[46px] flex flex-col items-center justify-center gap-1 rounded-xl relative ${
                isActive
                  ? 'neu-btn-active text-[#DFC070]'
                  : 'neu-btn text-stone-400 hover:text-stone-200'
              }`}
            >
              <Icon className="w-4.5 h-4.5" />
              <span className="text-[10px] font-medium leading-none whitespace-nowrap">
                {item.label}
              </span>
            </button>
          );
        })}

        <button
          type="button"
          onClick={() => setMoreSheetOpen((v) => !v)}
          className={`min-h-[46px] flex flex-col items-center justify-center gap-1 rounded-xl ${
            activeTab === 'attendance' ||
            activeTab === 'settings' ||
            activeTab === 'progress' ||
            moreSheetOpen
              ? 'neu-btn-active text-[#DFC070]'
              : 'neu-btn text-stone-400 hover:text-stone-200'
          }`}
        >
          <Menu className="w-4.5 h-4.5" />
          <span className="text-[10px] font-medium leading-none whitespace-nowrap">
            More
          </span>
        </button>
      </nav>

      {/* Mobile "More" Bottom Sheet */}
      {moreSheetOpen && (
        <div
          className="md:hidden fixed inset-0 z-50 bg-black/75 backdrop-blur-sm flex items-end"
          onClick={() => setMoreSheetOpen(false)}
        >
          <div
            className="w-full neu-modal rounded-t-2xl p-5 pb-8 space-y-3"
            onClick={(e) => e.stopPropagation()}
          >
            <div className="flex items-center justify-between pb-2 border-b border-[#C8A24A]/15">
              <p className="text-sm font-semibold text-stone-100">{settings.academyName}</p>
              <button
                type="button"
                onClick={() => setMoreSheetOpen(false)}
                className="min-h-[40px] min-w-[40px] rounded-xl neu-btn flex items-center justify-center text-stone-400 hover:text-stone-100"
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
              className={`w-full min-h-[48px] flex items-center gap-3 px-4 rounded-xl text-sm ${
                activeTab === 'progress'
                  ? 'lux-btn-primary text-[#120F08] font-semibold'
                  : 'neu-btn font-medium text-stone-200'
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
              className={`w-full min-h-[48px] flex items-center gap-3 px-4 rounded-xl text-sm ${
                activeTab === 'attendance'
                  ? 'lux-btn-primary text-[#120F08] font-semibold'
                  : 'neu-btn font-medium text-stone-200'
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
              className={`w-full min-h-[48px] flex items-center gap-3 px-4 rounded-xl text-sm ${
                activeTab === 'settings'
                  ? 'lux-btn-primary text-[#120F08] font-semibold'
                  : 'neu-btn font-medium text-stone-200'
              }`}
            >
              <Settings className="w-5 h-5" />
              <span>Academy Settings &amp; Backup</span>
            </button>
          </div>
        </div>
      )}
    </div>
  );
}
