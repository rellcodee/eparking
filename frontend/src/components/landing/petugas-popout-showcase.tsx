'use client';

import React from 'react';

interface PetugasPopoutShowcaseProps {
  imageSrc?: string;
  imageAlt?: string;
}

export function PetugasPopoutShowcase({
  imageSrc = '/illustrations/keunggulan-petugas.webp',
  imageAlt = 'Tim Petugas Resmi eParking ITC Depok City',
}: PetugasPopoutShowcaseProps) {
  return (
    <div className="relative mx-auto w-full max-w-[520px] pt-8 sm:pt-10 pb-2 select-none">
      {/* Main Vibrant Green Split Panel Backdrop (left 76%, matching reference) */}
      <div
        aria-hidden="true"
        className="absolute left-0 top-14 sm:top-16 bottom-2 w-[78%] rounded-3xl bg-linear-to-br from-[#00B816] via-[#00AA13] to-[#007B0D] overflow-hidden shadow-xl shadow-[#00AA13]/15"
      >
        {/* Subtle grid/architectural accent lines matching reference panel */}
        <div
          className="absolute inset-0 opacity-15"
          style={{
            backgroundImage:
              'linear-gradient(to right, rgba(255,255,255,0.28) 1px, transparent 1px), linear-gradient(to bottom, rgba(255,255,255,0.28) 1px, transparent 1px)',
            backgroundSize: '42px 42px',
          }}
        />
        <div className="absolute -right-10 -bottom-10 w-44 h-44 rounded-full bg-white/10 blur-xl" />
      </div>

      {/* Bottom Green Accent Floor Strip (anchors cut edges cleanly like reference) */}
      s
      {/* Top-Left Editorial Header inside Green Panel */}
      <div className="relative z-20 pl-5 sm:pl-7 pt-9 sm:pt-11 max-w-[210px] pointer-events-none">
        <h3 className="text-xl sm:text-2xl font-extrabold text-white leading-[1.12] tracking-tight">
          Kenapa
          <br />
          eParking?
        </h3>
        <p className="mt-2 text-[9px] sm:text-[10px] font-bold uppercase tracking-wider text-white/75 leading-snug">
          Dikelola oleh:{' '}
          <span className="text-white block sm:inline">Petugas Gate Resmi</span>
        </p>
      </div>

      {/* Pop-out Officers Cutout breaking cleanly above & to the right of the green panel */}
      <div className="relative z-10 -mt-16 sm:-mt-20 pl-10 sm:pl-16 pr-1 flex justify-end">
        {/* eslint-disable-next-line @next/next/no-img-element */}
        <img
          src={imageSrc}
          alt={imageAlt}
          draggable={false}
          className="w-[88%] max-w-[390px] h-auto object-contain object-bottom drop-shadow-[0_14px_24px_rgba(16,24,40,0.18)]"
        />
      </div>

      {/* Frosted Dot-Callout Tag 1 (Left, over green panel) */}
      <div className="hidden sm:inline-flex items-center gap-2 absolute left-3 sm:left-5 top-[56%] z-30">
        <span className="px-3 py-1.5 rounded-lg bg-white/22 backdrop-blur-md border border-white/30 text-[11px] font-bold text-white shadow-sm">
          Petugas Terlatih
        </span>
        <span className="w-2.5 h-2.5 rounded-full bg-[#101828] ring-2 ring-white/80 shrink-0" />
      </div>

      {/* White Dot-Callout Tag 2 (Bottom Center-Left) */}
      <div className="hidden sm:inline-flex items-center gap-2 absolute left-[24%] bottom-7 z-30">
        <span className="px-3 py-1.5 rounded-lg bg-white/95 backdrop-blur-sm border border-slate-200/80 text-[11px] font-bold text-[#101828] shadow-md">
          Proses Gate Cepat
        </span>
        <span className="w-2.5 h-2.5 rounded-full bg-[#101828] ring-2 ring-white shrink-0" />
      </div>

      {/* White Dot-Callout Tag 3 (Right, overlapping white zone) */}
      <div className="hidden sm:inline-flex items-center gap-2 absolute right-4 sm:right-8 top-[64%] z-30">
        <span className="w-2.5 h-2.5 rounded-full bg-[#101828] ring-2 ring-white shrink-0" />
        <span className="px-3 py-1.5 rounded-lg bg-white/95 backdrop-blur-sm border border-slate-200/80 text-[11px] font-bold text-[#101828] shadow-md">
          Siaga Pre-Book &amp; Go-Show
        </span>
      </div>
    </div>
  );
}

