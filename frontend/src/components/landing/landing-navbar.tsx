'use client';

import React, { useCallback, useEffect, useRef, useState } from 'react';
import Link from 'next/link';
import { ArrowRight, SignIn, UserPlus } from '@phosphor-icons/react';
import { BrandLogo, RoleAvatar } from '@/components/ui';
import { getDashboardPathByRole, useAuth } from '@/context/auth-context';

const NAV_LINKS = [
  { id: 'tentang', href: '#tentang', label: 'Tentang' },
  { id: 'keunggulan', href: '#keunggulan', label: 'Keunggulan' },
  { id: 'zona-populer', href: '#zona-populer', label: 'Zona Populer' },
  { id: 'gabung', href: '#gabung', label: 'Kontak' },
] as const;

type NavSectionId = (typeof NAV_LINKS)[number]['id'];

export function LandingNavbar() {
  const { user, isLoading } = useAuth();
  const dashboardHref = user ? getDashboardPathByRole(user.role) : '/login';

  const navRef = useRef<HTMLElement>(null);
  const linkRefs = useRef<Partial<Record<NavSectionId, HTMLAnchorElement | null>>>(
    {},
  );

  const [activeId, setActiveId] = useState<NavSectionId>('tentang');
  const [lineStyle, setLineStyle] = useState<{
    left: number;
    width: number;
    ready: boolean;
  }>({ left: 0, width: 0, ready: false });

  const syncLineToId = useCallback((id: NavSectionId) => {
    const linkEl = linkRefs.current[id];
    const navEl = navRef.current;
    if (!linkEl || !navEl) return;
    setLineStyle({
      left: linkEl.offsetLeft,
      width: linkEl.offsetWidth,
      ready: true,
    });
  }, []);

  // Sinkronkan posisi garis aktif saat activeId berubah atau jendela di-resize
  useEffect(() => {
    const raf = window.requestAnimationFrame(() => syncLineToId(activeId));
    const onResize = () => syncLineToId(activeId);
    window.addEventListener('resize', onResize);
    return () => {
      window.cancelAnimationFrame(raf);
      window.removeEventListener('resize', onResize);
    };
  }, [activeId, syncLineToId]);

  // Scroll-spy ringan untuk update garis aktif otomatis saat user scroll
  useEffect(() => {
    const sectionIds = NAV_LINKS.map((item) => item.id);

    const resolveActiveOnScroll = () => {
      const scrollY = window.scrollY;
      const windowHeight = window.innerHeight;
      const docHeight = document.documentElement.scrollHeight;

      if (scrollY < 80) {
        setActiveId('tentang');
        return;
      }
      if (scrollY + windowHeight >= docHeight - 60) {
        setActiveId('gabung');
        return;
      }

      const probeY = scrollY + 140;
      let current: NavSectionId = 'tentang';
      for (const id of sectionIds) {
        const el = document.getElementById(id);
        if (el && el.offsetTop <= probeY) {
          current = id;
        }
      }
      setActiveId(current);
    };

    const raf = window.requestAnimationFrame(resolveActiveOnScroll);
    window.addEventListener('scroll', resolveActiveOnScroll, { passive: true });
    return () => {
      window.cancelAnimationFrame(raf);
      window.removeEventListener('scroll', resolveActiveOnScroll);
    };
  }, []);

  const handleNavClick = (
    e: React.MouseEvent<HTMLAnchorElement>,
    id: NavSectionId,
  ) => {
    e.preventDefault();
    setActiveId(id);
    const target = document.getElementById(id);
    if (target) {
      target.scrollIntoView({ behavior: 'smooth', block: 'start' });
    }
  };

  return (
    <header className="sticky top-0 z-30 h-16 bg-white/95 backdrop-blur-md border-b border-slate-200/80">
      <div className="max-w-6xl mx-auto h-full px-4 sm:px-6 lg:px-8 flex items-center justify-between gap-4">
        <Link href="/" className="shrink-0">
          <BrandLogo size="sm" />
        </Link>

        <nav
          ref={navRef}
          aria-label="Navigasi landing page"
          className="relative hidden md:flex items-center gap-7 text-xs font-bold"
        >
          {NAV_LINKS.map((item) => {
            const isActive = activeId === item.id;
            return (
              <a
                key={item.id}
                ref={(el) => {
                  linkRefs.current[item.id] = el;
                }}
                href={item.href}
                onClick={(e) => handleNavClick(e, item.id)}
                className={`relative py-1.5 inline-flex items-center transition-colors duration-200 ${
                  isActive
                    ? 'text-[#00AA13]'
                    : 'text-slate-600 hover:text-[#101828]'
                }`}
              >
                {item.label}
              </a>
            );
          })}

          {/* Sliding Active Green Indicator Line directly underneath text */}
          <span
            aria-hidden="true"
            className="pointer-events-none absolute -bottom-0.5 h-[2.5px] rounded-full bg-[#00AA13] transition-all duration-300 ease-[cubic-bezier(0.22,1,0.36,1)]"
            style={{
              left: `${lineStyle.left}px`,
              width: `${lineStyle.width}px`,
              opacity: lineStyle.ready ? 1 : 0,
            }}
          />
        </nav>

        <div className="flex items-center gap-2 shrink-0">
          {!isLoading && user ? (
            <Link
              href={dashboardHref}
              className="inline-flex items-center gap-2 pl-1.5 pr-4 py-1.5 rounded-full bg-[#00AA13] hover:bg-[#008E10] text-white text-xs font-bold transition shadow-xs"
            >
              <RoleAvatar
                role={user.role}
                namaLengkap={user.nama_lengkap}
                size="xs"
              />
              <span className="max-w-[130px] truncate">{user.nama_lengkap}</span>
              <ArrowRight size={14} weight="bold" />
            </Link>
          ) : (
            <>
              <Link
                href="/login"
                className="inline-flex items-center gap-1.5 px-4 py-2 rounded-full border border-slate-200 bg-white hover:bg-slate-50 text-xs font-bold text-[#101828] transition"
              >
                <SignIn size={14} weight="bold" />
                <span>Masuk</span>
              </Link>
              <Link
                href="/register"
                className="inline-flex items-center gap-1.5 px-4 py-2 rounded-full bg-linear-to-r from-[#00AA13] to-[#00880D] hover:brightness-105 text-white text-xs font-bold transition shadow-xs"
              >
                <UserPlus size={14} weight="bold" />
                <span>Daftar</span>
              </Link>
            </>
          )}
        </div>
      </div>
    </header>
  );
}
