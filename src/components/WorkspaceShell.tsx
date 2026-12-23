import React, { useState } from 'react';
import {
  BarChart3,
  BedDouble,
  Building2,
  CalendarDays,
  ClipboardList,
  LayoutDashboard,
  LogOut,
  Menu,
  Package,
  ReceiptText,
  Settings,
  UserCog,
  Users,
  X,
} from 'lucide-react';
import type { AppModule, PublicUser } from '../../shared/types';

interface NavItem {
  id: AppModule;
  label: string;
  group: string;
  icon: React.ComponentType<{ className?: string }>;
}

const NAV_ITEMS: NavItem[] = [
  { id: 'dashboard', label: 'Dashboard', group: 'Overview', icon: LayoutDashboard },
  { id: 'patients', label: 'Patients', group: 'Operations', icon: Users },
  { id: 'appointments', label: 'Appointments', group: 'Operations', icon: CalendarDays },
  { id: 'admissions', label: 'Admissions', group: 'Operations', icon: ClipboardList },
  { id: 'beds', label: 'Wards & Beds', group: 'Operations', icon: BedDouble },
  { id: 'staff', label: 'Doctors & Staff', group: 'Directory', icon: UserCog },
  { id: 'departments', label: 'Departments', group: 'Directory', icon: Building2 },
  { id: 'inventory', label: 'Pharmacy Stock', group: 'Resources', icon: Package },
  { id: 'billing', label: 'Billing', group: 'Resources', icon: ReceiptText },
  { id: 'reports', label: 'Reports', group: 'Administration', icon: BarChart3 },
  { id: 'settings', label: 'Settings', group: 'Administration', icon: Settings },
];

export function WorkspaceShell({
  user,
  allowedModules,
  activeModule,
  onSelectModule,
  onLogout,
  children,
}: {
  user: PublicUser;
  allowedModules: AppModule[];
  activeModule: AppModule;
  onSelectModule: (mod: AppModule) => void;
  onLogout: () => void;
  children: React.ReactNode;
}) {
  const [mobileOpen, setMobileOpen] = useState(false);

  const visibleItems = NAV_ITEMS.filter((item) => allowedModules.includes(item.id));
  const groups = Array.from(new Set(visibleItems.map((i) => i.group)));
  const activeItem = NAV_ITEMS.find((i) => i.id === activeModule);

  const sidebarContent = (
    <div className="flex flex-col h-full bg-[#182020] text-[#E6ECEC]">
      <div className="h-16 px-5 flex items-center justify-between border-b border-white/10 shrink-0">
        <span
          className="text-lg font-bold tracking-tight text-white whitespace-nowrap"
          style={{ fontFamily: 'var(--font-display)' }}
        >
          MediCore
        </span>
        <button
          type="button"
          onClick={() => setMobileOpen(false)}
          className="lg:hidden text-[#A8B5B5] hover:text-white cursor-pointer"
          aria-label="Close navigation menu"
        >
          <X className="w-5 h-5" />
        </button>
      </div>

      <nav className="flex-1 overflow-y-auto px-3 py-4 space-y-5">
        {groups.map((group) => (
          <div key={group}>
            <p className="px-3 mb-1.5 text-[11px] font-medium text-[#8C9E9E]">
              {group}
            </p>
            <div className="space-y-0.5">
              {visibleItems
                .filter((item) => item.group === group)
                .map((item) => {
                  const Icon = item.icon;
                  const active = activeModule === item.id;
                  return (
                    <button
                      key={item.id}
                      type="button"
                      onClick={() => {
                        onSelectModule(item.id);
                        setMobileOpen(false);
                      }}
                      className={`w-full flex items-center gap-3 px-3 py-2 rounded-lg text-sm font-medium transition-colors whitespace-nowrap cursor-pointer ${
                        active
                          ? 'bg-[#0F766E] text-white'
                          : 'text-[#C6D2D2] hover:bg-white/8 hover:text-white'
                      }`}
                    >
                      <Icon className="w-4 h-4 shrink-0" />
                      <span>{item.label}</span>
                    </button>
                  );
                })}
            </div>
          </div>
        ))}
      </nav>

      <div className="p-4 border-t border-white/10 shrink-0 space-y-3">
        <div className="px-1">
          <p className="text-sm font-semibold text-white truncate">{user.name}</p>
          <p className="text-xs text-[#9FB0B0] truncate">{user.role}</p>
        </div>
        <button
          type="button"
          onClick={onLogout}
          className="w-full flex items-center gap-2.5 px-3 py-2 rounded-lg text-xs font-medium text-[#D2DCDC] hover:bg-white/10 hover:text-white transition-colors cursor-pointer"
        >
          <LogOut className="w-3.5 h-3.5" />
          Sign Out
        </button>
      </div>
    </div>
  );

  return (
    <div className="min-h-screen flex bg-[#FAF9F6] text-[#222A2A]">
      {/* Desktop sidebar */}
      <aside className="hidden lg:block w-60 shrink-0 sticky top-0 h-screen no-print">
        {sidebarContent}
      </aside>

      {/* Mobile drawer */}
      {mobileOpen && (
        <div
          className="fixed inset-0 z-50 lg:hidden flex bg-black/45 no-print"
          onMouseDown={(e) => {
            if (e.target === e.currentTarget) setMobileOpen(false);
          }}
        >
          <div className="w-64 h-full">{sidebarContent}</div>
        </div>
      )}

      {/* Main area */}
      <div className="flex-1 min-w-0 flex flex-col">
        <header className="sticky top-0 z-30 h-16 bg-white/95 backdrop-blur border-b border-[#E5E3DC] px-4 sm:px-8 flex items-center justify-between gap-4 no-print">
          <div className="flex items-center gap-3 min-w-0">
            <button
              type="button"
              onClick={() => setMobileOpen(true)}
              className="lg:hidden p-2 -ml-2 rounded-lg text-[#596363] hover:text-[#222A2A] hover:bg-[#F3F1EC] cursor-pointer"
              aria-label="Open navigation menu"
            >
              <Menu className="w-5 h-5" />
            </button>
            <div className="flex items-center gap-2 text-sm min-w-0">
              <span className="text-[#596363] hidden sm:inline">MediCore</span>
              <span className="text-[#B8B4AA] hidden sm:inline">/</span>
              <h1 className="font-semibold text-[#222A2A] truncate">
                {activeItem?.label || 'Dashboard'}
              </h1>
            </div>
          </div>

          <div className="flex items-center gap-4 text-xs text-[#596363] shrink-0">
            <span className="hidden md:inline whitespace-nowrap">
              Educational Simulator · Fictional Data
            </span>
            <span className="font-medium text-[#222A2A] whitespace-nowrap">
              {user.role}
            </span>
          </div>
        </header>

        <main className="flex-1 p-4 sm:p-8 max-w-[1380px] w-full mx-auto">
          {children}
        </main>

        <footer className="px-4 sm:px-8 py-4 border-t border-[#E5E3DC] text-[11px] text-[#596363] flex flex-wrap items-center justify-between gap-2 no-print">
          <span>
            MediCore Hospital Administration Simulator — Not for clinical diagnosis or real patient care.
          </span>
          <span className="font-mono">JSON Local Storage</span>
        </footer>
      </div>
    </div>
  );
}
