'use client';

import React from 'react';
import Link from 'next/link';
import { ArrowRight } from '@phosphor-icons/react';

export interface ParkingHighlightCardProps {
  badge: string;
  title: string;
  description: string;
  priceLabel: string;
  imageSrc: string;
  imageAlt: string;
  href: string;
}

export function ParkingHighlightCard({
  badge,
  title,
  description,
  priceLabel,
  imageSrc,
  imageAlt,
  href,
}: ParkingHighlightCardProps) {
  return (
    <div className="bg-white rounded-3xl p-4 sm:p-5 shadow-xl shadow-slate-950/10 border border-white/80 flex flex-col justify-between gap-4 transition hover:-translate-y-0.5">
      <div className="space-y-3.5">
        {/* Clean Visual Thumbnail */}
        <div className="h-36 w-full rounded-2xl bg-linear-to-br from-[#F5F6F8] via-[#E6F7E8] to-[#D8F3DC] border border-slate-200/70 flex items-center justify-center p-4 overflow-hidden">
          {/* eslint-disable-next-line @next/next/no-img-element */}
          <img
            src={imageSrc}
            alt={imageAlt}
            draggable={false}
            className="h-24 w-auto object-contain select-none"
          />
        </div>

        {/* Badge + Title */}
        <div className="space-y-1.5">
          <div className="flex items-center justify-between gap-2">
            <h3 className="text-sm sm:text-base font-extrabold text-[#101828] truncate">
              {title}
            </h3>
            <span className="px-2.5 py-0.5 rounded-full bg-[#E6F7E8] text-[#00880D] text-[10px] font-bold shrink-0">
              {badge}
            </span>
          </div>
          <p className="text-xs text-slate-500 leading-relaxed">
            {description}
          </p>
        </div>
      </div>

      {/* Price / CTA Footer */}
      <div className="pt-3 border-t border-slate-100 flex items-center justify-between gap-2">
        <span className="text-xs sm:text-sm font-extrabold text-[#101828]">
          {priceLabel}
        </span>
        <Link
          href={href}
          className="inline-flex items-center gap-1 text-xs font-bold text-[#00AA13] hover:text-[#00880D] transition"
        >
          <span>Pilih</span>
          <ArrowRight size={14} weight="bold" />
        </Link>
      </div>
    </div>
  );
}

