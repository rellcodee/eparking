'use client';

import React, { useState } from 'react';
import type { FloatingStatBadge } from './stat-orb-showcase';

interface SubjectHaloShowcaseProps {
  imageSrc: string;
  imageAlt: string;
  shape?: 'card' | 'orb';
  topBadge?: FloatingStatBadge;
  bottomBadge?: FloatingStatBadge;
}

interface TiltState {
  x: number;
  y: number;
  active: boolean;
}

export function SubjectHaloShowcase({
  imageSrc,
  imageAlt,
  shape = 'orb',
  topBadge,
  bottomBadge,
}: SubjectHaloShowcaseProps) {
  const [tilt, setTilt] = useState<TiltState>({ x: 0, y: 0, active: false });

  if (shape === 'card') {
    return (
      <div className="relative mx-auto w-full max-w-[440px] pt-6 px-3 sm:px-6 flex items-end justify-center">
        <div
          aria-hidden="true"
          className="absolute inset-x-3 sm:inset-x-6 bottom-0 top-14 rounded-[32px] border-2 border-dashed border-[#00AA13]/30 p-2.5 pointer-events-none"
        >
          <div className="w-full h-full rounded-[24px] bg-linear-to-b from-[#E6F7E8] via-[#D6F5DB] to-[#B7ECC0]" />
        </div>
        <div className="relative z-10 w-full flex justify-center">
          {/* eslint-disable-next-line @next/next/no-img-element */}
          <img
            src={imageSrc}
            alt={imageAlt}
            draggable={false}
            className="w-[92%] max-h-[380px] object-contain object-bottom select-none drop-shadow-[0_14px_24px_rgba(16,24,40,0.14)]"
          />
        </div>
      </div>
    );
  }

  const handleMouseMove = (e: React.MouseEvent<HTMLDivElement>) => {
    if (
      typeof window !== 'undefined' &&
      window.matchMedia('(prefers-reduced-motion: reduce)').matches
    ) {
      return;
    }
    const rect = e.currentTarget.getBoundingClientRect();
    const nx = ((e.clientX - rect.left) / rect.width - 0.5) * 2;
    const ny = ((e.clientY - rect.top) / rect.height - 0.5) * 2;
    setTilt({
      x: Math.max(-1, Math.min(1, nx)),
      y: Math.max(-1, Math.min(1, ny)),
      active: true,
    });
  };

  const handleMouseLeave = () => {
    setTilt({ x: 0, y: 0, active: false });
  };

  const badgeItems = [
    ...(topBadge
      ? [
          {
            key: 'top',
            badge: topBadge,
            positionClass: '-left-4 sm:-left-6 top-8',
            depth: 14,
            rotateFactor: 6,
          },
        ]
      : []),
    ...(bottomBadge
      ? [
          {
            key: 'bottom',
            badge: bottomBadge,
            positionClass: '-left-2 sm:-left-4 bottom-8',
            depth: 18,
            rotateFactor: 7,
          },
        ]
      : []),
  ];

  // Stationary Dual-Layer Pop-Out Circle (head, raised elbow/fist & phone remain 100% unclipped)
  // while ONLY the Floating Feature Cards react with Parallax Tilt & Hover Interaction.
  return (
    <div
      onMouseMove={handleMouseMove}
      onMouseLeave={handleMouseLeave}
      className="relative mx-auto w-[320px] h-[340px] sm:w-[390px] sm:h-[400px] flex items-end justify-center select-none"
      style={{ perspective: '950px' }}
    >
      {/* Stationary Outer Dashed Orbit Ring */}
      <div
        aria-hidden="true"
        className="absolute bottom-0 left-1/2 -translate-x-1/2 w-[284px] h-[284px] sm:w-[336px] sm:h-[336px] rounded-full border-2 border-dashed border-[#00AA13]/40 pointer-events-none"
      />

      {/* Layer 1: Circular Backdrop + Bottom Waist Clipped Cleanly Inside Circle */}
      <div className="relative w-[268px] h-[268px] sm:w-[318px] sm:h-[318px] mb-2 rounded-full overflow-hidden bg-linear-to-b from-[#E6F7E8] via-[#BFF0C6] to-[#00AA13]/35 shadow-inner">
        <div className="absolute inset-x-0 bottom-0 h-[310px] sm:h-[370px] flex items-end justify-center pointer-events-none">
          {/* eslint-disable-next-line @next/next/no-img-element */}
          <img
            src={imageSrc}
            alt=""
            aria-hidden="true"
            draggable={false}
            className="w-[290px] sm:w-[332px] max-w-none h-auto object-contain object-bottom"
          />
        </div>
      </div>

      {/* Layer 2: Unclipped Head, Raised Arm/Elbow & Smartphone Popping Out of Circle */}
      <div
        className="absolute inset-x-0 bottom-2 h-[310px] sm:h-[370px] flex items-end justify-center z-10 pointer-events-none"
        style={{
          clipPath:
            'polygon(0% 0%, 100% 0%, 100% 94%, 56% 94%, 52% 79%, 0% 79%)',
        }}
      >
        {/* eslint-disable-next-line @next/next/no-img-element */}
        <img
          src={imageSrc}
          alt={imageAlt}
          draggable={false}
          className="w-[290px] sm:w-[332px] max-w-none h-auto object-contain object-bottom drop-shadow-[0_12px_20px_rgba(16,24,40,0.16)]"
        />
      </div>

      {/* Floating Feature Cards ONLY — Parallax Tilt & Tactile Hover Interaction */}
      {badgeItems.map(({ key, badge, positionClass, depth, rotateFactor }) => (
        <div
          key={key}
          className={`hidden sm:block absolute ${positionClass} z-20 ${
            tilt.active
              ? 'transition-transform duration-150 ease-out'
              : 'transition-transform duration-500 ease-out'
          }`}
          style={{
            transform: `translate3d(${tilt.x * depth}px, ${tilt.y * depth}px, 0) rotateX(${-tilt.y * rotateFactor}deg) rotateY(${tilt.x * rotateFactor}deg)`,
          }}
        >
          <div className="group bg-white/95 backdrop-blur-sm rounded-2xl border border-slate-200/80 shadow-lg shadow-slate-900/8 px-3 py-2 flex items-center gap-2.5 cursor-pointer transition-all duration-300 ease-out hover:-translate-y-1 hover:scale-[1.06] hover:border-[#00AA13]/60 hover:bg-white hover:shadow-xl hover:shadow-[#00AA13]/15">
            <div className="w-8 h-8 rounded-xl bg-[#E6F7E8] text-[#00AA13] flex items-center justify-center shrink-0 transition-all duration-300 group-hover:bg-[#00AA13] group-hover:text-white group-hover:scale-105">
              {badge.icon}
            </div>
            <div className="leading-tight">
              <p className="text-xs font-extrabold text-[#101828] transition-colors group-hover:text-[#00880D]">
                {badge.value}
              </p>
              <p className="text-[10px] font-medium text-slate-500">
                {badge.label}
              </p>
            </div>
          </div>
        </div>
      ))}
    </div>
  );
}
