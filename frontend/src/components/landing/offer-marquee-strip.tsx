'use client';

import React, { useState } from 'react';

export interface OfferMarqueeItem {
  icon: React.ReactNode;
  label: string;
  badge?: string;
}

interface OfferMarqueeStripProps {
  items: OfferMarqueeItem[];
}

export function OfferMarqueeStrip({ items }: OfferMarqueeStripProps) {
  const [paused, setPaused] = useState(false);

  const renderTrack = (prefix: string, ariaHidden?: boolean) => (
    <div
      aria-hidden={ariaHidden}
      className="flex items-center gap-4 sm:gap-5 pr-4 sm:pr-5 shrink-0"
    >
      {items.map((item, idx) => (
        <div
          key={`${prefix}-${idx}`}
          className="inline-flex items-center gap-2.5 px-4 py-2 rounded-full bg-white/14 hover:bg-white/24 border border-white/20 text-xs sm:text-sm font-bold text-white whitespace-nowrap transition-all duration-200 hover:scale-[1.03] cursor-default"
        >
          <span className="shrink-0 text-white">{item.icon}</span>
          <span>{item.label}</span>
          {item.badge && (
            <span className="px-2 py-0.5 rounded-full bg-white text-[#00880D] text-[10px] font-extrabold uppercase tracking-wide">
              {item.badge}
            </span>
          )}
        </div>
      ))}
    </div>
  );

  return (
    <section
      aria-label="Penawaran dan keuntungan untuk pengguna eParking"
      onMouseEnter={() => setPaused(true)}
      onMouseLeave={() => setPaused(false)}
      className="eparking-marquee-group relative bg-linear-to-r from-[#00AA13] via-[#009911] to-[#007D0C] text-white py-4 overflow-hidden"
    >
      {/* Subtle Edge Fade Masks matching container width feel */}
      <div
        aria-hidden="true"
        className="pointer-events-none absolute inset-y-0 left-0 w-10 sm:w-20 bg-linear-to-r from-[#00AA13] to-transparent z-10"
      />
      <div
        aria-hidden="true"
        className="pointer-events-none absolute inset-y-0 right-0 w-10 sm:w-20 bg-linear-to-l from-[#007D0C] to-transparent z-10"
      />

      <div
        className="animate-eparking-marquee"
        style={paused ? { animationPlayState: 'paused' } : undefined}
      >
        {renderTrack('track-a')}
        {renderTrack('track-b', true)}
      </div>
    </section>
  );
}

