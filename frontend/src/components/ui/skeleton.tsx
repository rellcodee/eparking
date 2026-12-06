'use client';

import React from 'react';

interface SkeletonBlockProps {
  className?: string;
}

export function SkeletonBlock({ className = '' }: SkeletonBlockProps) {
  return (
    <div
      aria-hidden="true"
      className={`eparking-shimmer rounded-2xl ${className}`}
    />
  );
}

export function StatCardSkeleton() {
  return (
    <div className="rounded-3xl border border-slate-200/80 bg-white p-5 shadow-[0_2px_10px_rgba(16,24,40,0.03)] space-y-3">
      <div className="flex items-center justify-between gap-3">
        <SkeletonBlock className="h-3.5 w-24 rounded-full" />
        <SkeletonBlock className="w-9 h-9 rounded-2xl shrink-0" />
      </div>
      <div className="flex items-baseline gap-2">
        <SkeletonBlock className="h-7 w-16 rounded-xl" />
        <SkeletonBlock className="h-3.5 w-10 rounded-full" />
      </div>
    </div>
  );
}

interface ListRowSkeletonProps {
  count?: number;
  variant?: 'vehicle' | 'table';
}

export function ListRowSkeleton({
  count = 4,
  variant = 'vehicle',
}: ListRowSkeletonProps) {
  if (variant === 'table') {
    return (
      <div className="space-y-2.5">
        {Array.from({ length: count }, (_, idx) => (
          <div
            key={idx}
            className="flex items-center justify-between gap-4 p-3.5 rounded-2xl border border-slate-200/70 bg-white"
          >
            <div className="flex items-center gap-3 flex-1 min-w-0">
              <SkeletonBlock className="w-9 h-9 rounded-xl shrink-0" />
              <div className="space-y-2 flex-1 max-w-md">
                <SkeletonBlock className="h-3.5 w-2/3 rounded-full" />
                <SkeletonBlock className="h-3 w-1/2 rounded-full" />
              </div>
            </div>
            <SkeletonBlock className="h-6 w-20 rounded-full shrink-0" />
          </div>
        ))}
      </div>
    );
  }

  return (
    <div className="grid grid-cols-1 md:grid-cols-2 gap-3.5">
      {Array.from({ length: count }, (_, idx) => (
        <div
          key={idx}
          className="flex items-center justify-between gap-3 p-4 rounded-2xl border border-slate-200/80 bg-white"
        >
          <div className="flex items-center gap-3.5 min-w-0">
            <SkeletonBlock className="w-11 h-11 rounded-2xl shrink-0" />
            <div className="space-y-2">
              <div className="flex items-center gap-2">
                <SkeletonBlock className="h-5 w-24 rounded-lg" />
                <SkeletonBlock className="h-5 w-14 rounded-full" />
              </div>
              <SkeletonBlock className="h-3 w-32 rounded-full" />
            </div>
          </div>
          <SkeletonBlock className="h-8 w-20 rounded-full shrink-0" />
        </div>
      ))}
    </div>
  );
}

export function AreaGridSkeleton({ count = 4 }: { count?: number }) {
  return (
    <div className="grid grid-cols-1 md:grid-cols-2 gap-4">
      {Array.from({ length: count }, (_, idx) => (
        <div
          key={idx}
          className="p-5 rounded-2xl border border-slate-200/80 bg-white space-y-4"
        >
          <div className="flex items-start justify-between gap-3">
            <div className="space-y-2 flex-1">
              <SkeletonBlock className="h-4.5 w-36 rounded-full" />
              <SkeletonBlock className="h-3 w-44 rounded-full" />
            </div>
            <SkeletonBlock className="h-6 w-24 rounded-full shrink-0" />
          </div>
          <SkeletonBlock className="h-2 w-full rounded-full" />
          <SkeletonBlock className="h-8 w-32 rounded-full" />
        </div>
      ))}
    </div>
  );
}

export function SectionCardSkeleton({ rows = 3 }: { rows?: number }) {
  return (
    <div className="bg-white rounded-3xl border border-slate-200/80 shadow-[0_2px_10px_rgba(16,24,40,0.03)] p-5 sm:p-6 space-y-5">
      <div className="flex items-center gap-3">
        <SkeletonBlock className="w-10 h-10 rounded-2xl shrink-0" />
        <div className="space-y-2 flex-1">
          <SkeletonBlock className="h-4.5 w-44 rounded-full" />
          <SkeletonBlock className="h-3 w-64 max-w-full rounded-full" />
        </div>
      </div>
      <div className="space-y-3">
        {Array.from({ length: rows }, (_, idx) => (
          <SkeletonBlock key={idx} className="h-14 w-full rounded-2xl" />
        ))}
      </div>
    </div>
  );
}

export function CustomerHomeSkeleton() {
  return (
    <div className="space-y-4 sm:space-y-5">
      {/* Greeting Header Skeleton */}
      <div className="space-y-2">
        <SkeletonBlock className="h-3.5 w-32 rounded-full" />
        <SkeletonBlock className="h-7 w-56 rounded-xl" />
      </div>

      {/* Locked Location Input Bar Skeleton */}
      <SkeletonBlock className="h-12 w-full rounded-full" />

      {/* Mobile: Stacked | Desktop: 7:5 Bento Row */}
      <div className="grid grid-cols-1 lg:grid-cols-12 gap-4 lg:gap-5 items-stretch">
        <div className="lg:col-span-7">
          <SkeletonBlock className="w-full aspect-[2752/1536] rounded-3xl" />
        </div>

        <div className="lg:col-span-5 flex flex-col justify-between gap-3 sm:gap-4 lg:gap-3">
          {/* Compact Gojek-style Booking Strip Skeleton */}
          <div className="bg-[#E6F7E8]/70 rounded-2xl border border-[#00AA13]/20 px-4 py-3 sm:px-5 flex items-center justify-between gap-3">
            <div className="flex items-center gap-3 flex-1 min-w-0">
              <SkeletonBlock className="w-10 h-10 rounded-xl shrink-0" />
              <div className="space-y-1.5 flex-1">
                <SkeletonBlock className="h-3.5 w-32 rounded-full" />
                <SkeletonBlock className="h-3 w-44 rounded-full" />
              </div>
            </div>
            <SkeletonBlock className="h-7 w-20 rounded-full shrink-0" />
          </div>

          {/* 3 Service Launchers Skeleton */}
          <div className="grid grid-cols-3 lg:grid-cols-1 gap-2.5 sm:gap-4 lg:gap-2.5 flex-1">
            {Array.from({ length: 3 }, (_, idx) => (
              <div
                key={idx}
                className="bg-white rounded-2xl lg:rounded-2xl border border-slate-200/80 p-3.5 lg:px-4 lg:py-3 flex flex-col sm:flex-row items-center gap-2.5 sm:gap-3"
              >
                <SkeletonBlock className="w-11 h-11 lg:w-10 lg:h-10 rounded-2xl lg:rounded-xl shrink-0" />
                <div className="space-y-1.5 flex-1 w-full flex flex-col items-center sm:items-start">
                  <SkeletonBlock className="h-3.5 w-16 sm:w-28 rounded-full" />
                  <SkeletonBlock className="hidden sm:block h-3 w-32 rounded-full" />
                </div>
              </div>
            ))}
          </div>
        </div>
      </div>

      {/* Live Area Preview Skeleton */}
      <SectionCardSkeleton rows={2} />
    </div>
  );
}

export function BookingPageSkeleton() {
  return (
    <div className="bg-white rounded-3xl border border-slate-200/80 shadow-[0_2px_10px_rgba(16,24,40,0.03)] p-5 sm:p-6 space-y-6">
      <div className="flex items-center gap-3">
        <SkeletonBlock className="w-10 h-10 rounded-2xl shrink-0" />
        <div className="space-y-2">
          <SkeletonBlock className="h-5 w-48 rounded-full" />
          <SkeletonBlock className="h-3 w-64 rounded-full" />
        </div>
      </div>

      <div className="space-y-2.5">
        <SkeletonBlock className="h-3.5 w-36 rounded-full" />
        <div className="grid grid-cols-1 sm:grid-cols-2 gap-3">
          <SkeletonBlock className="h-20 w-full rounded-2xl" />
          <SkeletonBlock className="h-20 w-full rounded-2xl" />
        </div>
      </div>

      <div className="space-y-2.5">
        <SkeletonBlock className="h-3.5 w-40 rounded-full" />
        <div className="grid grid-cols-1 sm:grid-cols-2 gap-3">
          <SkeletonBlock className="h-20 w-full rounded-2xl" />
          <SkeletonBlock className="h-20 w-full rounded-2xl" />
        </div>
      </div>

      <SkeletonBlock className="h-12 w-full rounded-full" />
    </div>
  );
}

export function SlotInfographicSkeleton() {
  return (
    <div className="space-y-6">
      {/* Occupancy Hero Skeleton */}
      <div className="rounded-3xl bg-white border border-slate-200/80 p-6 sm:p-7 flex flex-col lg:flex-row lg:items-center justify-between gap-6">
        <div className="flex items-center gap-5">
          <SkeletonBlock className="w-28 h-28 rounded-full shrink-0" />
          <div className="space-y-2.5">
            <SkeletonBlock className="h-5 w-36 rounded-full" />
            <SkeletonBlock className="h-8 w-60 rounded-xl" />
            <SkeletonBlock className="h-3.5 w-48 rounded-full" />
          </div>
        </div>
        <div className="flex gap-2.5">
          <SkeletonBlock className="h-10 w-36 rounded-full" />
          <SkeletonBlock className="h-10 w-36 rounded-full" />
        </div>
      </div>

      {/* 4 KPI Cards Skeleton */}
      <div className="grid grid-cols-2 lg:grid-cols-4 gap-4">
        <StatCardSkeleton />
        <StatCardSkeleton />
        <StatCardSkeleton />
        <StatCardSkeleton />
      </div>

      {/* Visual Slot Grid Cards Skeleton */}
      <div className="bg-white rounded-3xl border border-slate-200/80 p-5 sm:p-6 space-y-5">
        <div className="flex items-center gap-3">
          <SkeletonBlock className="w-10 h-10 rounded-2xl shrink-0" />
          <div className="space-y-2">
            <SkeletonBlock className="h-5 w-52 rounded-full" />
            <SkeletonBlock className="h-3 w-64 rounded-full" />
          </div>
        </div>

        <div className="grid grid-cols-1 md:grid-cols-2 gap-5">
          {Array.from({ length: 2 }, (_, idx) => (
            <div
              key={idx}
              className="rounded-3xl border border-slate-200/80 bg-[#F5F6F8]/60 p-5 space-y-4"
            >
              <div className="flex justify-between items-start gap-3">
                <div className="space-y-2">
                  <SkeletonBlock className="h-5 w-36 rounded-full" />
                  <SkeletonBlock className="h-3 w-44 rounded-full" />
                </div>
                <SkeletonBlock className="h-6 w-20 rounded-full" />
              </div>
              <SkeletonBlock className="h-2.5 w-full rounded-full" />
              <SkeletonBlock className="h-28 w-full rounded-2xl" />
              <div className="flex justify-between items-center pt-1">
                <SkeletonBlock className="h-8 w-36 rounded-full" />
                <SkeletonBlock className="h-4 w-24 rounded-full" />
              </div>
            </div>
          ))}
        </div>
      </div>
    </div>
  );
}

export function OwnerDashboardSkeleton() {
  return (
    <div className="space-y-6">
      <div className="grid grid-cols-1 sm:grid-cols-2 lg:grid-cols-4 gap-4">
        <StatCardSkeleton />
        <StatCardSkeleton />
        <StatCardSkeleton />
        <StatCardSkeleton />
      </div>
      <div className="grid grid-cols-1 lg:grid-cols-2 gap-5">
        <SectionCardSkeleton rows={3} />
        <SectionCardSkeleton rows={3} />
      </div>
    </div>
  );
}

