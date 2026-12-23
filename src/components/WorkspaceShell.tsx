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
