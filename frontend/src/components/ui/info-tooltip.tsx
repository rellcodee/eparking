'use client';

import React, { useEffect, useRef, useState } from 'react';
import { Info } from '@phosphor-icons/react';

interface InfoTooltipProps {
  title?: string;
  description: string;
  align?: 'left' | 'right';
  position?: 'top' | 'bottom';
  ariaLabel?: string;
  className?: string;
}

export function InfoTooltip({
  title,
  description,
  align = 'right',
  position = 'bottom',
  ariaLabel = 'Informasi tambahan',
  className = '',
}: InfoTooltipProps) {
  const [open, setOpen] = useState(false);
  const containerRef = useRef<HTMLDivElement>(null);

  useEffect(() => {
    if (!open) return;
    const handleOutsideClick = (event: MouseEvent | TouchEvent) => {
      if (
        containerRef.current &&
        !containerRef.current.contains(event.target as Node)
      ) {
        setOpen(false);
      }
    };
    document.addEventListener('mousedown', handleOutsideClick);
    document.addEventListener('touchstart', handleOutsideClick);
    return () => {
      document.removeEventListener('mousedown', handleOutsideClick);
      document.removeEventListener('touchstart', handleOutsideClick);
    };
  }, [open]);

  const alignClass = align === 'left' ? 'left-0' : 'right-0';
  const positionClass =
    position === 'top' ? 'bottom-full mb-1.5' : 'top-full mt-1.5';

  const hasCustomPosition =
    className.includes('absolute') || className.includes('fixed');

  return (
    <div
      ref={containerRef}
      className={`group/info ${hasCustomPosition ? '' : 'relative'} inline-block z-20 ${className}`}
      onMouseLeave={() => setOpen(false)}
    >
      <button
        type="button"
        onClick={() => setOpen((prev) => !prev)}
        aria-label={ariaLabel}
        aria-expanded={open}
        className="w-6 h-6 rounded-full bg-white border border-slate-300 text-slate-400 hover:text-slate-600 hover:border-slate-400 flex items-center justify-center transition cursor-pointer"
      >
        <Info size={14} weight="bold" />
      </button>

      <div
        role="tooltip"
        className={`absolute ${alignClass} ${positionClass} w-60 p-3 rounded-2xl bg-slate-50 border border-slate-400/70 shadow-[0_10px_28px_rgba(16,24,40,0.1)] text-[11px] leading-relaxed transition-all duration-150 ${open
          ? 'opacity-100 visible translate-y-0'
          : 'opacity-0 invisible -translate-y-1 group-hover/info:opacity-100 group-hover/info:visible group-hover/info:translate-y-0 group-focus-within/info:opacity-100 group-focus-within/info:visible group-focus-within/info:translate-y-0'
          }`}
      >
        {title && (
          <p className="font-bold text-green-700 mb-0.5">{title}</p>
        )}
        <p className="text-slate-600 font-medium">{description}</p>
      </div>
    </div>
  );
}
