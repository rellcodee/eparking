'use client';

import React from 'react';

interface EmptyStateProps {
  icon: React.ReactNode;
  title: string;
  description?: string;
  action?: React.ReactNode;
}

export function EmptyState({
  icon,
  title,
  description,
  action,
}: EmptyStateProps) {
  return (
    <div className="py-10 px-4 text-center rounded-2xl border border-dashed border-slate-200 bg-[#F5F6F8]/60 space-y-2.5">
      <div className="w-12 h-12 rounded-2xl bg-[#E6F7E8] text-[#00AA13] flex items-center justify-center mx-auto">
        {icon}
      </div>
      <div className="space-y-1">
        <p className="text-sm font-bold text-[#101828]">{title}</p>
        {description && (
          <p className="text-xs text-slate-500 max-w-sm mx-auto">
            {description}
          </p>
        )}
      </div>
      {action && <div className="pt-1">{action}</div>}
    </div>
  );
}

