'use client';

import React from 'react';

type BadgeTone = 'green' | 'amber' | 'red' | 'blue' | 'slate';

interface StatusBadgeProps {
  label: string;
  tone?: BadgeTone;
  dot?: boolean;
  uppercase?: boolean;
}

const TONE_MAP: Record<BadgeTone, { wrapper: string; dotColor: string }> = {
  green: {
    wrapper: 'bg-[#E6F7E8] text-[#00880D]',
    dotColor: 'bg-[#00AA13]',
  },
  amber: {
    wrapper: 'bg-amber-100 text-amber-800',
    dotColor: 'bg-amber-500',
  },
  red: {
    wrapper: 'bg-red-100 text-red-700',
    dotColor: 'bg-red-500',
  },
  blue: {
    wrapper: 'bg-sky-100 text-sky-800',
    dotColor: 'bg-sky-500',
  },
  slate: {
    wrapper: 'bg-slate-100 text-slate-700',
    dotColor: 'bg-slate-500',
  },
};

export function StatusBadge({
  label,
  tone = 'slate',
  dot = false,
  uppercase = false,
}: StatusBadgeProps) {
  const { wrapper, dotColor } = TONE_MAP[tone];

  return (
    <span
      className={`inline-flex items-center gap-1.5 px-2.5 py-1 rounded-full text-[11px] font-bold tracking-wide ${
        uppercase ? 'uppercase' : ''
      } ${wrapper}`}
    >
      {dot && <span className={`w-1.5 h-1.5 rounded-full ${dotColor}`} />}
      <span>{label}</span>
    </span>
  );
}

