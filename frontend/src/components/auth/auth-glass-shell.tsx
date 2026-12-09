'use client';

import React, { useEffect, useState } from 'react';
import Link from 'next/link';
import { ArrowLeft, ShieldCheck } from 'lucide-react';
import { BrandLogo } from '@/components/ui';
import { InteractiveCursorGlow } from './interactive-cursor-glow';

type AuthMode = 'login' | 'register';

interface AuthGlassShellProps {
  mode: AuthMode;
  title: string;
  subtitle: string;
  children: React.ReactNode;
}

/**
 * Penanda sesi di memori agar opening animation tampil elegan saat pertama kali
 * membuka halaman autentikasi, namun transisi antar Masuk <-> Daftar tetap instan.
 */
let hasPlayedAuthIntro = false;

export function AuthGlassShell({
  mode,
  title,
  subtitle,
  children,
}: AuthGlassShellProps) {
  const [playIntro] = useState<boolean>(() => !hasPlayedAuthIntro);
  const [showIntro, setShowIntro] = useState<boolean>(playIntro);
  const [wasSkipped, setWasSkipped] = useState(false);

  useEffect(() => {
    if (!showIntro) return;

    const prefersReducedMotion =
      typeof window.matchMedia === 'function' &&
      window.matchMedia('(prefers-reduced-motion: reduce)').matches;

    if (prefersReducedMotion) {
      hasPlayedAuthIntro = true;
      const immediateTimer = window.setTimeout(() => {
        setWasSkipped(true);
        setShowIntro(false);
      }, 0);
      return () => window.clearTimeout(immediateTimer);
    }

    const timer = window.setTimeout(() => {
      hasPlayedAuthIntro = true;
      setShowIntro(false);
    }, 1250);

    return () => window.clearTimeout(timer);
  }, [showIntro]);

  const handleSkipIntro = () => {
    if (!showIntro) return;
    hasPlayedAuthIntro = true;
    setWasSkipped(true);
    setShowIntro(false);
  };

  const isLogin = mode === 'login';
  const mainAnimationClass =
    playIntro && !wasSkipped
      ? 'animate-eparking-glass-enter-delayed'
      : 'animate-eparking-glass-enter';

  return (
    <div className="relative min-h-dvh w-full overflow-x-hidden bg-[#FFFFFF] text-[var(--foreground)] flex flex-col items-center justify-center px-4 py-8 sm:py-12">
      {/* Latar Belakang Bersih + Interactive Cursor Glow (#00AA13) */}
      <InteractiveCursorGlow />

      {/* Opening Animation Overlay (Logo Asli eParking + Subtle Green Glow) */}
      {showIntro && (
        <div
          onClick={handleSkipIntro}
          role="presentation"
          className="fixed inset-0 z-30 flex flex-col items-center justify-center px-4 cursor-pointer select-none"
        >
          <div className="relative flex flex-col items-center gap-4 animate-eparking-intro-logo">
            <div className="relative flex items-center justify-center">
              <div className="absolute w-32 h-32 rounded-full bg-[#00AA13]/20 blur-xl animate-eparking-intro-ring" />
              <div className="absolute w-28 h-28 rounded-full border border-[#00AA13]/30 animate-eparking-intro-ring" />
              <div className="relative w-24 h-24 rounded-full bg-white/85 backdrop-blur-xl border border-white shadow-[0_16px_44px_-8px_rgba(0,170,19,0.32)] flex items-center justify-center p-2.5">
                {/* eslint-disable-next-line @next/next/no-img-element */}
                <img
                  src="/logo-eparking.png"
                  alt="Logo eParking"
                  className="w-full h-full rounded-full object-contain"
                />
              </div>
            </div>

            <div className="inline-flex items-center gap-2 px-4 py-1.5 rounded-full bg-white/75 backdrop-blur-md border border-[#00AA13]/20 shadow-xs">
              <span className="w-2 h-2 rounded-full bg-[var(--gojek-green)] animate-pulse" />
              <span className="text-xs font-extrabold tracking-wide text-[var(--foreground)]">
                e<span className="text-[var(--gojek-green)]">Parking</span>
              </span>
              <span className="text-[11px] font-medium text-slate-500">
                Smart Access
              </span>
            </div>
          </div>
        </div>
      )}

      {/* Kontainer Utama: Multi-Layered Glassmorphism Frame (Terinspirasi Glassy Login Form v3) */}
      <main
        className={`relative z-10 w-full max-w-[460px] ${mainAnimationClass}`}
      >
        {/* Outer Geometric Frosted Frame */}
        <div className="relative rounded-[34px] p-2 sm:p-2.5 bg-white/45 backdrop-blur-xl border border-white/90 animate-eparking-green-pulse">
          {/* Subtle Corner Accents */}
          <span
            aria-hidden="true"
            className="pointer-events-none absolute top-3.5 left-3.5 w-3.5 h-3.5 border-t-2 border-l-2 border-[#00AA13]/35 rounded-tl-xl"
          />
          <span
            aria-hidden="true"
            className="pointer-events-none absolute top-3.5 right-3.5 w-3.5 h-3.5 border-t-2 border-r-2 border-[#00AA13]/35 rounded-tr-xl"
          />
          <span
            aria-hidden="true"
            className="pointer-events-none absolute bottom-3.5 left-3.5 w-3.5 h-3.5 border-b-2 border-l-2 border-[#00AA13]/35 rounded-bl-xl"
          />
          <span
            aria-hidden="true"
            className="pointer-events-none absolute bottom-3.5 right-3.5 w-3.5 h-3.5 border-b-2 border-r-2 border-[#00AA13]/35 rounded-br-xl"
          />

          {/* Inner Glass Card */}
          <div className="relative overflow-hidden rounded-[26px] bg-white/82 backdrop-blur-2xl border border-[#00AA13]/15 shadow-[inset_0_1px_1px_rgba(255,255,255,0.95)] p-6 sm:p-8 space-y-6">
            {/* Specular Green Top Highlight */}
            <div
              aria-hidden="true"
              className="pointer-events-none absolute inset-x-8 top-0 h-[2px] bg-gradient-to-r from-transparent via-[#00AA13]/45 to-transparent"
            />

            {/* Header Branding + Status */}
            <div className="space-y-4">
              <div className="flex items-center justify-between gap-3">
                <Link
                  href="/"
                  className="inline-flex items-center rounded-2xl focus:outline-none focus-visible:ring-2 focus-visible:ring-[#00AA13]/40"
                >
                  <BrandLogo size="md" />
                </Link>

                <span className="inline-flex items-center gap-1.5 px-3 py-1 rounded-full bg-[var(--gojek-mint)]/90 border border-[#00AA13]/20 text-[11px] font-bold text-[var(--gojek-green-dark)]">
                  <ShieldCheck className="w-3.5 h-3.5 text-[var(--gojek-green)]" />
                  <span>Portal Resmi</span>
                </span>
              </div>

              {/* Frosted Glass Segmented Switcher (Transisi Halus Masuk <-> Daftar) */}
              <div
                role="tablist"
                aria-label="Mode autentikasi"
                className="relative grid grid-cols-2 p-1 rounded-2xl bg-[#F5F6F8]/85 border border-slate-200/80 backdrop-blur-md"
              >
                <span
                  aria-hidden="true"
                  className={`absolute top-1 bottom-1 w-[calc(50%-4px)] rounded-xl bg-white border border-[#00AA13]/20 shadow-[0_4px_14px_rgba(0,170,19,0.14)] transition-transform duration-300 ease-[cubic-bezier(0.22,1,0.36,1)] ${
                    isLogin ? 'translate-x-0' : 'translate-x-full'
                  }`}
                />
                <Link
                  href="/login"
                  role="tab"
                  aria-selected={isLogin}
                  className={`relative z-10 py-2 text-center text-xs sm:text-sm font-bold rounded-xl transition-colors duration-200 ${
                    isLogin
                      ? 'text-[var(--gojek-green-dark)]'
                      : 'text-slate-500 hover:text-[var(--foreground)]'
                  }`}
                >
                  Masuk
                </Link>
                <Link
                  href="/register"
                  role="tab"
                  aria-selected={!isLogin}
                  className={`relative z-10 py-2 text-center text-xs sm:text-sm font-bold rounded-xl transition-colors duration-200 ${
                    !isLogin
                      ? 'text-[var(--gojek-green-dark)]'
                      : 'text-slate-500 hover:text-[var(--foreground)]'
                  }`}
                >
                  Daftar Customer
                </Link>
              </div>

              <div className="space-y-1.5 animate-eparking-form-switch">
                <h1 className="text-2xl font-extrabold tracking-tight text-[var(--foreground)]">
                  {title}
                </h1>
                <p className="text-xs sm:text-sm text-slate-600 leading-relaxed">
                  {subtitle}
                </p>
              </div>
            </div>

            {/* Form Slot */}
            <div className="animate-eparking-form-switch">{children}</div>

            {/* Footer Navigasi */}
            <div className="pt-4 border-t border-slate-200/70 flex flex-col gap-3 text-center">
              <p className="text-xs sm:text-sm text-slate-600">
                {isLogin ? (
                  <>
                    Pengendara baru?{' '}
                    <Link
                      href="/register"
                      className="text-[var(--gojek-green)] hover:text-[var(--gojek-green-dark)] font-bold transition-colors"
                    >
                      Daftar Customer
                    </Link>
                  </>
                ) : (
                  <>
                    Sudah punya akun?{' '}
                    <Link
                      href="/login"
                      className="text-[var(--gojek-green)] hover:text-[var(--gojek-green-dark)] font-bold transition-colors"
                    >
                      Masuk di sini
                    </Link>
                  </>
                )}
              </p>

              <div className="flex items-center justify-center">
                <Link
                  href="/"
                  className="inline-flex items-center gap-1.5 px-3.5 py-1.5 rounded-full bg-white/70 hover:bg-[var(--gojek-mint)]/70 border border-slate-200/80 hover:border-[#00AA13]/25 text-xs font-semibold text-slate-500 hover:text-[var(--gojek-green-dark)] transition-all duration-200"
                >
                  <ArrowLeft className="w-3.5 h-3.5" />
                  <span>Kembali ke Beranda</span>
                </Link>
              </div>
            </div>
          </div>
        </div>

        {/* Subtle Ecosystem Role Strip */}
        <p className="mt-4 text-center text-[11px] font-medium text-slate-500/90">
          Terintegrasi untuk{' '}
          <span className="font-semibold text-slate-700">
            Customer · Petugas Gerbang · Admin · Owner
          </span>
        </p>
      </main>
    </div>
  );
}
