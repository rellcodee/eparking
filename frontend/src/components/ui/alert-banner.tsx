'use client';

import React from 'react';
import {
  CheckCircle,
  Info,
  Warning,
  WarningCircle,
  X,
} from '@phosphor-icons/react';

type AlertVariant = 'error' | 'success' | 'warning' | 'info';

interface AlertBannerProps {
  variant?: AlertVariant;
  message: string;
  onDismiss?: () => void;
  className?: string;
}

const VARIANT_STYLES: Record<
  AlertVariant,
  { container: string; icon: React.ComponentType<{ size?: number; weight?: 'duotone' }> }
> = {
  error: {
    container: 'bg-red-50 border-red-200 text-red-700',
    icon: WarningCircle,
  },
  success: {
    container: 'bg-[#E6F7E8] border-[#00AA13]/25 text-[#00880D]',
    icon: CheckCircle,
  },
  warning: {
    container: 'bg-amber-50 border-amber-200 text-amber-800',
    icon: Warning,
  },
  info: {
    container: 'bg-sky-50 border-sky-200 text-sky-800',
    icon: Info,
  },
};

export function AlertBanner({
  variant = 'error',
  message,
  onDismiss,
  className = '',
}: AlertBannerProps) {
  const { container, icon: Icon } = VARIANT_STYLES[variant];

  return (
    <div
      role="alert"
      className={`flex items-start justify-between gap-2.5 p-3.5 rounded-2xl border text-xs sm:text-sm font-medium ${container} ${className}`}
    >
      <div className="flex items-start gap-2.5">
        <span className="mt-0.5 shrink-0">
          <Icon size={18} weight="duotone" />
        </span>
        <span>{message}</span>
      </div>
      {onDismiss && (
        <button
          type="button"
          onClick={onDismiss}
          aria-label="Tutup notifikasi"
          className="p-0.5 rounded-lg opacity-70 hover:opacity-100 transition cursor-pointer shrink-0"
        >
          <X size={15} weight="bold" />
        </button>
      )}
    </div>
  );
}

