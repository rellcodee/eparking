'use client';

import React from 'react';
import { CaretLeft, CaretRight } from '@phosphor-icons/react';

interface PaginationBarProps {
  page: number;
  totalPages: number;
  total?: number;
  limit?: number;
  onPageChange: (nextPage: number) => void;
  className?: string;
}

function buildPageNumbers(current: number, total: number): Array<number | 'ellipsis'> {
  if (total <= 5) {
    return Array.from({ length: total }, (_, i) => i + 1);
  }

  const pages: Array<number | 'ellipsis'> = [1];
  const start = Math.max(2, current - 1);
  const end = Math.min(total - 1, current + 1);

  if (start > 2) pages.push('ellipsis');
  for (let i = start; i <= end; i++) pages.push(i);
  if (end < total - 1) pages.push('ellipsis');
  pages.push(total);

  return pages;
}

export function PaginationBar({
  page,
  totalPages,
  total,
  limit,
  onPageChange,
  className = '',
}: PaginationBarProps) {
  if (totalPages <= 1 && total === undefined) return null;

  const safeTotalPages = Math.max(1, totalPages);
  const pageNumbers = buildPageNumbers(page, safeTotalPages);

  const rangeText =
    total !== undefined && limit !== undefined && total > 0
      ? `Menampilkan ${(page - 1) * limit + 1}–${Math.min(page * limit, total)} dari ${total} data`
      : `Halaman ${page} dari ${safeTotalPages}`;

  return (
    <div
      className={`flex flex-wrap items-center justify-between gap-3 pt-4 border-t border-slate-100 text-xs text-slate-500 print:hidden ${className}`}
    >
      <span className="font-medium tabular-nums">{rangeText}</span>

      {safeTotalPages > 1 && (
        <div className="flex items-center gap-1">
          <button
            type="button"
            disabled={page <= 1}
            onClick={() => onPageChange(Math.max(1, page - 1))}
            aria-label="Halaman sebelumnya"
            className="w-8 h-8 rounded-full border border-slate-200 bg-white hover:bg-slate-50 disabled:opacity-40 disabled:cursor-not-allowed flex items-center justify-center text-slate-600 transition cursor-pointer"
          >
            <CaretLeft size={14} weight="bold" />
          </button>

          {pageNumbers.map((item, idx) =>
            item === 'ellipsis' ? (
              <span key={`e-${idx}`} className="px-1.5 text-slate-400 select-none">
                ...
              </span>
            ) : (
              <button
                key={item}
                type="button"
                onClick={() => onPageChange(item)}
                className={`w-8 h-8 rounded-full text-xs font-bold tabular-nums transition cursor-pointer ${
                  item === page
                    ? 'bg-[#00AA13] text-white'
                    : 'bg-white border border-slate-200 text-slate-600 hover:border-slate-300 hover:bg-slate-50'
                }`}
              >
                {item}
              </button>
            ),
          )}

          <button
            type="button"
            disabled={page >= safeTotalPages}
            onClick={() => onPageChange(Math.min(safeTotalPages, page + 1))}
            aria-label="Halaman berikutnya"
            className="w-8 h-8 rounded-full border border-slate-200 bg-white hover:bg-slate-50 disabled:opacity-40 disabled:cursor-not-allowed flex items-center justify-center text-slate-600 transition cursor-pointer"
          >
            <CaretRight size={14} weight="bold" />
          </button>
        </div>
      )}
    </div>
  );
}

