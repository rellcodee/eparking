'use client';

import React from 'react';

interface PlateBadgeProps {
  platNomor: string;
  size?: 'sm' | 'md';
}

export function PlateBadge({ platNomor, size = 'sm' }: PlateBadgeProps) {
  return (
    <span
      className={`inline-flex items-center rounded-lg bg-[#101828] text-white font-mono font-bold tracking-wider ${
        size === 'md' ? 'px-3 py-1 text-sm' : 'px-2.5 py-0.5 text-xs'
      }`}
    >
      {platNomor}
    </span>
  );
}

