'use client';

import React from 'react';
import { ClockCountdown, QrCode } from '@phosphor-icons/react';

interface HeroPhoneShowcaseProps {
  imageSrc?: string;
  imageAlt?: string;
}

export function HeroPhoneShowcase({
  imageSrc = '/illustrations/hero-showcase.webp',
  imageAlt = 'Ilustrasi 3D aplikasi eParking dengan mobil, palang pintu parkir, dan chat rekomendasi',
}: HeroPhoneShowcaseProps) {
  return (
    <div className="relative mx-auto w-full max-w-[540px] flex items-center justify-center py-4">
      {/* Soft Mint Ambient Halo matching White & Green theme */}
      <div
        aria-hidden="true"
        className="absolute inset-8 rounded-full bg-linear-to-br from-[#E6F7E8] via-[#CCF2D2]/80 to-[#00AA13]/15 blur-2xl pointer-events-none"
      />

      {/* Transparent 3D Phone Cutout */}
      <div className="relative w-full">
        {/* eslint-disable-next-line @next/next/no-img-element */}
        <img
          src={imageSrc}
          alt={imageAlt}
          draggable={false}
          className="w-full h-auto object-contain select-none drop-shadow-[0_22px_32px_rgba(16,24,40,0.16)]"
        />
      </div>

      {/* Top-Left Floating Stat Pill (Bobbing Motion) */}
      <div className="hidden sm:flex absolute left-0 top-4 bg-white/95 backdrop-blur-sm rounded-2xl border border-slate-200/80 shadow-lg shadow-slate-900/8 px-3.5 py-2.5 items-center gap-2.5 animate-eparking-bob hover:border-[#00AA13]/40 transition-colors">
        <div className="w-8 h-8 rounded-xl bg-[#E6F7E8] text-[#00AA13] flex items-center justify-center shrink-0">
          <ClockCountdown size={18} weight="duotone" />
        </div>
        <div className="leading-tight">
          <p className="text-xs font-extrabold text-[#101828]">Hold 30 Menit</p>
          <p className="text-[10px] font-medium text-slate-500">
            Slot Aman Terkunci
          </p>
        </div>
      </div>

      {/* Bottom-Right Floating Stat Pill (Counter-Phase Bobbing Motion) */}
      <div className="hidden sm:flex absolute right-1 bottom-2 bg-white/95 backdrop-blur-sm rounded-2xl border border-slate-200/80 shadow-lg shadow-slate-900/8 px-3.5 py-2.5 items-center gap-2.5 animate-eparking-bob-delayed hover:border-[#00AA13]/40 transition-colors">
        <div className="w-8 h-8 rounded-xl bg-[#E6F7E8] text-[#00AA13] flex items-center justify-center shrink-0">
          <QrCode size={18} weight="duotone" />
        </div>
        <div className="leading-tight">
          <p className="text-xs font-extrabold text-[#101828]">QRIS &amp; Cash</p>
          <p className="text-[10px] font-medium text-slate-500">
            Scan Gerbang Cepat
          </p>
        </div>
      </div>
    </div>
  );
}
