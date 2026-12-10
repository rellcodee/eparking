'use client';

import React from 'react';

export interface FloatingStatBadge {
  icon: React.ReactNode;
  value: string;
  label: string;
}

interface StatOrbShowcaseProps {
  imageSrc: string;
  imageAlt: string;
  topLeftStat: FloatingStatBadge;
  bottomRightStat: FloatingStatBadge;
  compact?: boolean;
}

export function StatOrbShowcase({
  imageSrc,
  imageAlt,
  topLeftStat,
  bottomRightStat,
  compact = false,
}: StatOrbShowcaseProps) {
  const orbSize = compact
    ? 'w-56 h-56 sm:w-64 sm:h-64'
    : 'w-64 h-64 sm:w-80 sm:h-80';

  return (
    <div className="relative mx-auto flex items-center justify-center py-6 px-4 sm:px-8">
      {/* Dashed Outer Orbit Ring */}
      <div
        className={`relative ${orbSize} rounded-full border-2 border-dashed border-[#00AA13]/35 p-3 sm:p-4 flex items-center justify-center`}
      >
        {/* Mint Gradient Inner Circle */}
        <div className="w-full h-full rounded-full bg-linear-to-b from-[#E6F7E8] via-[#CCF2D2] to-[#9BE4A6] overflow-hidden flex items-end justify-center shadow-inner">
          {/* eslint-disable-next-line @next/next/no-img-element */}
          <img
            src={imageSrc}
            alt={imageAlt}
            draggable={false}
            className="w-[88%] h-[88%] object-contain object-bottom select-none"
          />
        </div>

        {/* Floating Stat Badge — Left */}
        <div className="absolute -left-3 sm:-left-8 top-8 sm:top-10 bg-white rounded-2xl border border-slate-200/80 shadow-lg shadow-slate-900/8 px-3 py-2 flex items-center gap-2.5 max-w-[165px]">
          <div className="w-8 h-8 rounded-xl bg-[#E6F7E8] text-[#00AA13] flex items-center justify-center shrink-0">
            {topLeftStat.icon}
          </div>
          <div className="min-w-0 leading-tight">
            <p className="text-xs sm:text-sm font-extrabold text-[#101828] truncate">
              {topLeftStat.value}
            </p>
            <p className="text-[10px] font-medium text-slate-500 truncate">
              {topLeftStat.label}
            </p>
          </div>
        </div>

        {/* Floating Stat Badge — Bottom Right */}
        <div className="absolute -right-2 sm:-right-7 bottom-6 sm:bottom-8 bg-white rounded-2xl border border-slate-200/80 shadow-lg shadow-slate-900/8 px-3 py-2 flex items-center gap-2.5 max-w-[175px]">
          <div className="w-8 h-8 rounded-xl bg-[#E6F7E8] text-[#00AA13] flex items-center justify-center shrink-0">
            {bottomRightStat.icon}
          </div>
          <div className="min-w-0 leading-tight">
            <p className="text-xs sm:text-sm font-extrabold text-[#101828] truncate">
              {bottomRightStat.value}
            </p>
            <p className="text-[10px] font-medium text-slate-500 truncate">
              {bottomRightStat.label}
            </p>
          </div>
        </div>
      </div>
    </div>
  );
}

