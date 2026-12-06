'use client';

import React, { useCallback, useEffect, useRef, useState } from 'react';
import Link from 'next/link';
import { CaretLeft, CaretRight } from '@phosphor-icons/react';

export interface HeroCarouselSlide {
  id: string;
  imageSrc: string;
  alt: string;
  href: string;
}

interface HeroCarouselProps {
  slides: HeroCarouselSlide[];
  autoPlayMs?: number;
}

export function HeroCarousel({
  slides,
  autoPlayMs = 4500,
}: HeroCarouselProps) {
  const [activeIndex, setActiveIndex] = useState(0);
  const [paused, setPaused] = useState(false);

  const touchStartX = useRef<number | null>(null);
  const didSwipe = useRef(false);

  const count = slides.length;

  const goTo = useCallback(
    (idx: number) => {
      if (count <= 0) return;
      setActiveIndex(((idx % count) + count) % count);
    },
    [count],
  );

  const goNext = useCallback(() => goTo(activeIndex + 1), [activeIndex, goTo]);
  const goPrev = useCallback(() => goTo(activeIndex - 1), [activeIndex, goTo]);

  useEffect(() => {
    if (paused || count <= 1) return;
    const timer = setInterval(() => {
      setActiveIndex((prev) => (prev + 1) % count);
    }, autoPlayMs);
    return () => clearInterval(timer);
  }, [paused, count, autoPlayMs]);

  if (count === 0) return null;

  const handleTouchStart = (e: React.TouchEvent) => {
    setPaused(true);
    touchStartX.current = e.touches[0]?.clientX ?? null;
    didSwipe.current = false;
  };

  const handleTouchEnd = (e: React.TouchEvent) => {
    const startX = touchStartX.current;
    const endX = e.changedTouches[0]?.clientX ?? null;
    if (startX !== null && endX !== null) {
      const deltaX = endX - startX;
      if (Math.abs(deltaX) > 40) {
        didSwipe.current = true;
        if (deltaX < 0) {
          goNext();
        } else {
          goPrev();
        }
      }
    }
    touchStartX.current = null;
    setPaused(false);
  };

  return (
    <div
      className="group relative w-full overflow-hidden rounded-3xl border border-slate-200/80 bg-white shadow-[0_6px_24px_rgba(16,24,40,0.06)] select-none"
      onMouseEnter={() => setPaused(true)}
      onMouseLeave={() => setPaused(false)}
      onTouchStart={handleTouchStart}
      onTouchEnd={handleTouchEnd}
    >
      {/* Slides Track */}
      <div
        className="flex transition-transform duration-500 ease-out"
        style={{ transform: `translateX(-${activeIndex * 100}%)` }}
      >
        {slides.map((slide) => (
          <Link
            key={slide.id}
            href={slide.href}
            onClick={(e) => {
              if (didSwipe.current) {
                e.preventDefault();
                didSwipe.current = false;
              }
            }}
            className="relative w-full shrink-0 aspect-[2752/1536] block cursor-pointer"
          >
            {/* eslint-disable-next-line @next/next/no-img-element */}
            <img
              src={slide.imageSrc}
              alt={slide.alt}
              draggable={false}
              className="w-full h-full object-cover object-center"
            />
          </Link>
        ))}
      </div>

      {/* Desktop Prev/Next Arrow Controls */}
      {count > 1 && (
        <>
          <button
            type="button"
            onClick={(e) => {
              e.preventDefault();
              e.stopPropagation();
              goPrev();
            }}
            aria-label="Slide sebelumnya"
            className="hidden sm:flex items-center justify-center w-9 h-9 rounded-full bg-white/85 hover:bg-white text-[#101828] shadow-md backdrop-blur-xs absolute left-3 top-1/2 -translate-y-1/2 opacity-0 group-hover:opacity-100 transition cursor-pointer z-10"
          >
            <CaretLeft size={18} weight="bold" />
          </button>

          <button
            type="button"
            onClick={(e) => {
              e.preventDefault();
              e.stopPropagation();
              goNext();
            }}
            aria-label="Slide berikutnya"
            className="hidden sm:flex items-center justify-center w-9 h-9 rounded-full bg-white/85 hover:bg-white text-[#101828] shadow-md backdrop-blur-xs absolute right-3 top-1/2 -translate-y-1/2 opacity-0 group-hover:opacity-100 transition cursor-pointer z-10"
          >
            <CaretRight size={18} weight="bold" />
          </button>
        </>
      )}

      {/* Dot Indicators: Hijau memanjang saat aktif, Putih saat non-aktif */}
      {count > 1 && (
        <div
          className="absolute bottom-3 left-1/2 -translate-x-1/2 z-10 flex items-center gap-1.5 px-2.5 py-1.5 rounded-full bg-slate-900/30 backdrop-blur-xs"
          role="tablist"
          aria-label="Navigasi banner promo"
        >
          {slides.map((slide, idx) => {
            const isActive = idx === activeIndex;
            return (
              <button
                key={slide.id}
                type="button"
                role="tab"
                aria-selected={isActive}
                aria-label={`Lihat slide ${idx + 1}`}
                onClick={(e) => {
                  e.preventDefault();
                  e.stopPropagation();
                  goTo(idx);
                }}
                className={`h-2 rounded-full transition-all duration-300 cursor-pointer ${
                  isActive
                    ? 'w-6 bg-[#00AA13]'
                    : 'w-2 bg-white/90 hover:bg-white'
                }`}
              />
            );
          })}
        </div>
      )}
    </div>
  );
}

