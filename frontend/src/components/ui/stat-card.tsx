'use client';

import React from 'react';

interface StatCardProps {
  label: string;
  value: string | number;
  suffix?: string;
  icon: React.ReactNode;
  variant?: 'default' | 'green' | 'gopay';
}

export function StatCard({
  label,
  value,
  suffix,
  icon,
  variant = 'default',
}: StatCardProps) {
  const styles =
    variant === 'green'
      ? 'bg-[#00AA13] text-white border-[#00AA13]'
      : variant === 'gopay'
        ? 'bg-[#0081A0] text-white border-[#0081A0]'
        : 'bg-white text-[#101828] border-slate-200/80';

  const labelColor =
    variant === 'default' ? 'text-slate-500' : 'text-white/80';

  const iconTile =
    variant === 'default'
      ? 'bg-[#E6F7E8] text-[#00AA13]'
      : 'bg-white/15 text-white';

  return (
    <div
      className={`rounded-3xl border p-5 shadow-[0_2px_10px_rgba(16,24,40,0.03)] space-y-3 ${styles}`}
    >
      <div className="flex items-center justify-between gap-3">
        <span className={`text-xs font-semibold ${labelColor}`}>{label}</span>
        <div
          className={`w-9 h-9 rounded-2xl flex items-center justify-center shrink-0 ${iconTile}`}
        >
          {icon}
        </div>
      </div>

      <p className="text-2xl font-extrabold tabular-nums tracking-tight">
        {value}
        {suffix && (
          <span
            className={`text-sm font-semibold ml-1 ${
              variant === 'default' ? 'text-slate-400' : 'text-white/80'
            }`}
          >
            {suffix}
          </span>
        )}
      </p>
    </div>
  );
}

