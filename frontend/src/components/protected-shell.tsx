'use client';

import React, { useEffect, useState } from 'react';
import Link from 'next/link';
import { usePathname, useRouter } from 'next/navigation';
import { List, SignOut, X } from '@phosphor-icons/react';
import {
  BrandLoader,
  BrandLogo,
  NotificationBell,
  RoleAvatar,
} from '@/components/ui';
import { getDashboardPathByRole, useAuth } from '@/context/auth-context';
import { ROLE_NAV_ITEMS, type NavItem } from '@/config/navigation';
import type { RoleUser } from '@/types/api';

interface ProtectedShellProps {
  allowedRoles: RoleUser[];
  title: string;
  subtitle?: string;
  children: React.ReactNode;
}

export function ProtectedShell({
  allowedRoles,
  title,
  subtitle,
  children,
}: ProtectedShellProps) {
  const router = useRouter();
  const pathname = usePathname();
  const { user, isLoading, logout } = useAuth();
  const [drawerOpen, setDrawerOpen] = useState(false);

  useEffect(() => {
    if (isLoading) return;
    if (!user) {
      router.replace('/login');
      return;
    }
    if (!allowedRoles.includes(user.role)) {
      router.replace(getDashboardPathByRole(user.role));
    }
  }, [user, isLoading, allowedRoles, router]);

  useEffect(() => {
    if (!drawerOpen) return;
    const onKeyDown = (e: KeyboardEvent) => {
      if (e.key === 'Escape') setDrawerOpen(false);
    };
    window.addEventListener('keydown', onKeyDown);
    return () => window.removeEventListener('keydown', onKeyDown);
  }, [drawerOpen]);

  if (isLoading || !user || !allowedRoles.includes(user.role)) {
    return <BrandLoader fullScreen />;
  }

  const navItems = ROLE_NAV_ITEMS[user.role] ?? [];
  const hasOverflowNav = navItems.length > 5;
  const bottomNavItems = hasOverflowNav ? navItems.slice(0, 4) : navItems;
  const bottomCols = bottomNavItems.length + (hasOverflowNav ? 1 : 0);

  const renderNavLink = (item: NavItem) => {
    const Icon = item.icon;
    const isActive = pathname === item.href;

    return (
      <Link
        key={item.href}
        href={item.href}
        onClick={() => setDrawerOpen(false)}
        className={`flex items-center gap-3 px-3.5 py-2.5 rounded-2xl text-sm transition ${isActive
          ? 'bg-[#E6F7E8] text-[#00880D] font-bold'
          : 'text-slate-600 hover:bg-slate-100/80 hover:text-[#101828] font-medium'
          }`}
      >
        <Icon
          size={20}
          weight={isActive ? 'fill' : 'duotone'}
          className={isActive ? 'text-[#00AA13]' : 'text-slate-500'}
        />
        <span className="truncate">{item.label}</span>
      </Link>
    );
  };

  const sidebarContent = (
    <div className="flex flex-col h-full bg-white">
      {/* Brand Header inside Sidebar */}
      <div className="h-16 px-5 border-b border-slate-200 flex items-center justify-between shrink-0">
        <Link href={getDashboardPathByRole(user.role)}>
          <BrandLogo size="sm" />
        </Link>

        <button
          type="button"
          onClick={() => setDrawerOpen(false)}
          aria-label="Tutup menu"
          className="lg:hidden p-1.5 rounded-xl text-slate-500 hover:bg-slate-100 cursor-pointer"
        >
          <X size={20} weight="bold" />
        </button>
      </div>

      {/* Navigation Links */}
      <nav className="flex-1 overflow-y-auto p-3.5 space-y-6">
        <div className="space-y-1">
          <p className="px-3.5 pb-1 text-[11px] font-bold uppercase tracking-wider text-slate-400">
            Menu {user.role}
          </p>
          {navItems.map(renderNavLink)}
        </div>
      </nav>

      {/* Bottom User Profile & Logout */}
      <div className="p-3.5 border-t border-slate-200 space-y-2.5 shrink-0">
        <div className="flex items-center gap-2.5 px-3 py-2 rounded-2xl bg-[#F5F6F8]">
          <RoleAvatar
            role={user.role}
            namaLengkap={user.nama_lengkap}
            size="md"
          />
          <div className="min-w-0 flex-1">
            <p className="text-xs font-bold text-[#101828] truncate">
              {user.nama_lengkap}
            </p>
            <p className="text-[10px] font-bold uppercase tracking-wide text-[#00880D]">
              {user.role}
            </p>
          </div>
        </div>

        <button
          type="button"
          onClick={logout}
          className="w-full inline-flex items-center justify-center gap-2 py-2.5 px-4 rounded-full border border-slate-200 hover:border-red-200 hover:bg-red-50 text-xs font-bold text-slate-600 hover:text-red-600 transition cursor-pointer"
        >
          <SignOut size={16} weight="bold" />
          <span>Keluar Akun</span>
        </button>
      </div>
    </div>
  );

  return (
    <div className="min-h-screen flex bg-[#F5F6F8] text-[#101828] print:block print:min-h-0 print:bg-white">
      {/* Desktop Sidebar */}
      <aside className="hidden lg:block w-64 shrink-0 border-r border-slate-200 sticky top-0 h-screen print:hidden">
        {sidebarContent}
      </aside>

      {/* Mobile Hamburger Drawer */}
      {drawerOpen && (
        <div className="fixed inset-0 z-50 lg:hidden print:hidden flex">
          <div
            onClick={() => setDrawerOpen(false)}
            className="fixed inset-0 bg-slate-900/40 backdrop-blur-xs"
          />
          <aside className="relative z-10 w-72 max-w-[82vw] h-full shadow-2xl border-r border-slate-200">
            {sidebarContent}
          </aside>
        </div>
      )}

      {/* Main Content Area with Clean Top Header */}
      <div className="flex-1 flex flex-col min-w-0 print:block">
        <header className="h-16 bg-white/95 backdrop-blur-md border-b border-slate-200 sticky top-0 z-20 px-4 sm:px-6 flex items-center justify-between gap-4 print:hidden">
          <div className="flex items-center gap-3 min-w-0">
            <button
              type="button"
              onClick={() => setDrawerOpen(true)}
              aria-label="Buka menu navigasi"
              className="lg:hidden p-2 -ml-1 rounded-xl border border-slate-200 text-slate-700 hover:bg-slate-50 transition cursor-pointer shrink-0"
            >
              <List size={20} weight="bold" />
            </button>

            {/* Mobile: tampilkan Logo brand ringkas */}
            <Link
              href={getDashboardPathByRole(user.role)}
              className="lg:hidden shrink-0"
            >
              <BrandLogo size="sm" />
            </Link>


          </div>

          <div className="flex items-center gap-2 sm:gap-3 shrink-0">
            <NotificationBell />

            <div
              title={`${user.nama_lengkap} • ${user.role.toUpperCase()}`}
              className="hidden sm:flex items-center gap-2.5 pl-1.5 pr-3.5 py-1 rounded-full bg-[#F5F6F8] border border-slate-200 text-xs font-bold text-[#101828]"
            >
              <RoleAvatar
                role={user.role}
                namaLengkap={user.nama_lengkap}
                size="xs"
              />
              <span className="max-w-[160px] truncate">{user.nama_lengkap}</span>
            </div>
          </div>
        </header>

        <main className="flex-1 w-full max-w-6xl mx-auto px-4 sm:px-6 lg:px-8 pt-6 pb-24 lg:pb-8 print:p-0 print:m-0 print:max-w-none print:block">
          {title && (
            <div className="mb-6 print:hidden">
              <h1 className="text-xl sm:text-2xl font-extrabold text-[#101828] tracking-tight">
                {title}
              </h1>
              {subtitle && (
                <p className="text-xs sm:text-sm text-slate-500 mt-1">
                  {subtitle}
                </p>
              )}
            </div>
          )}
          {children}
        </main>
      </div>

      {/* Gojek-Style Mobile Fixed Bottom Navigation */}
      <nav
        aria-label="Navigasi bawah mobile"
        className="lg:hidden fixed bottom-0 inset-x-0 z-30 bg-white/95 backdrop-blur-md border-t border-slate-200/90 shadow-[0_-4px_20px_rgba(16,24,40,0.06)] pb-[env(safe-area-inset-bottom)] print:hidden"
      >
        <div
          className="grid h-16 max-w-xl mx-auto px-1"
          style={{
            gridTemplateColumns: `repeat(${Math.max(1, bottomCols)}, minmax(0, 1fr))`,
          }}
        >
          {bottomNavItems.map((item) => {
            const Icon = item.icon;
            const isActive = pathname === item.href;

            return (
              <Link
                key={item.href}
                href={item.href}
                className="relative flex flex-col items-center justify-center gap-1 px-1 min-w-0 transition"
              >

                <Icon
                  size={22}
                  weight={isActive ? 'fill' : 'duotone'}
                  className={isActive ? 'text-[#00AA13]' : 'text-slate-400'}
                />
                <span
                  className={`text-[11px] leading-none truncate max-w-full ${isActive
                    ? 'font-bold text-[#00880D]'
                    : 'font-medium text-slate-500'
                    }`}
                >
                  {item.label}
                </span>
              </Link>
            );
          })}

          {hasOverflowNav && (
            <button
              type="button"
              onClick={() => setDrawerOpen(true)}
              className="relative flex flex-col items-center justify-center gap-1 px-1 min-w-0 text-slate-500 hover:text-[#00880D] transition cursor-pointer"
            >
              <List size={22} weight="bold" className="text-slate-400" />
              <span className="text-[11px] leading-none font-medium">
                Lainnya
              </span>
            </button>
          )}
        </div>
      </nav>
    </div>
  );
}
