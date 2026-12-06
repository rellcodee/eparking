'use client';

import React, { useCallback, useEffect, useState } from 'react';
import { MagnifyingGlass, Scroll } from '@phosphor-icons/react';
import {
  AlertBanner,
  EmptyState,
  ListRowSkeleton,
  PaginationBar,
  SectionCard,
  StatusBadge,
} from '@/components/ui';
import { apiFetch } from '@/lib/api';
import type { LogAktivitas, PaginatedResponse } from '@/types/api';

export function LogTab() {
  const [logs, setLogs] = useState<LogAktivitas[]>([]);
  const [page, setPage] = useState(1);
  const [totalPages, setTotalPages] = useState(1);
  const [total, setTotal] = useState(0);
  const [search, setSearch] = useState('');
  const [startDate, setStartDate] = useState('');
  const [endDate, setEndDate] = useState('');
  const [loading, setLoading] = useState(false);
  const [error, setError] = useState<string | null>(null);

  const loadLogs = useCallback(async () => {
    try {
      const params = new URLSearchParams({
        page: String(page),
        limit: '15',
      });
      if (search.trim()) params.set('search', search.trim());
      if (startDate) params.set('startDate', startDate);
      if (endDate) params.set('endDate', endDate);

      const res = await apiFetch<PaginatedResponse<LogAktivitas>>(
        `/log-aktivitas?${params.toString()}`,
      );
      setLogs(res.data);
      setTotal(res.meta.total);
      setTotalPages(Math.max(1, res.meta.total_pages));
      setError(null);
    } catch (err) {
      setError(
        err instanceof Error ? err.message : 'Gagal memuat log aktivitas',
      );
    } finally {
      setLoading(false);
    }
  }, [page, search, startDate, endDate]);

  useEffect(() => {
    const timer = window.setTimeout(() => {
      void loadLogs();
    }, 0);
    return () => window.clearTimeout(timer);
  }, [loadLogs]);

  return (
    <SectionCard
      title={`Audit Log Aktivitas (${total})`}
      subtitle="Memantau login/logout staf internal, perubahan master data, dan transaksi gerbang"
      icon={<Scroll size={22} weight="duotone" />}
    >
      {/* Filters */}
      <div className="grid grid-cols-1 sm:grid-cols-12 gap-2.5">
        <div className="relative sm:col-span-6">
          <MagnifyingGlass
            size={16}
            weight="bold"
            className="text-slate-400 absolute left-3.5 top-3"
          />
          <input
            type="text"
            value={search}
            onChange={(e) => {
              setPage(1);
              setSearch(e.target.value);
            }}
            placeholder="Cari aktivitas (contoh: Check-out, Login, Tarif)..."
            className="w-full pl-10 pr-4 py-2.5 rounded-2xl border border-slate-200 bg-[#F5F6F8] focus:bg-white text-sm outline-none focus:border-[#00AA13]"
          />
        </div>
        <input
          type="date"
          value={startDate}
          onChange={(e) => {
            setPage(1);
            setStartDate(e.target.value);
          }}
          className="sm:col-span-3 px-3.5 py-2.5 rounded-2xl border border-slate-200 bg-[#F5F6F8] text-xs font-medium outline-none focus:border-[#00AA13]"
        />
        <input
          type="date"
          value={endDate}
          onChange={(e) => {
            setPage(1);
            setEndDate(e.target.value);
          }}
          className="sm:col-span-3 px-3.5 py-2.5 rounded-2xl border border-slate-200 bg-[#F5F6F8] text-xs font-medium outline-none focus:border-[#00AA13]"
        />
      </div>

      {error && (
        <AlertBanner
          variant="error"
          message={error}
          onDismiss={() => setError(null)}
        />
      )}

      <div className="overflow-x-auto">
        <table className="w-full text-left border-collapse text-sm">
          <thead>
            <tr className="border-b border-slate-200 text-xs uppercase text-slate-500">
              <th className="py-3 px-3 font-bold">Waktu</th>
              <th className="py-3 px-3 font-bold">Pelaku</th>
              <th className="py-3 px-3 font-bold">Aktivitas</th>
            </tr>
          </thead>
          <tbody className="divide-y divide-slate-100">
            {loading ? (
              <tr>
                <td colSpan={3} className="py-4 px-1">
                  <ListRowSkeleton variant="table" count={4} />
                </td>
              </tr>
            ) : logs.length === 0 ? (
              <tr>
                <td colSpan={3} className="py-6">
                  <EmptyState
                    icon={<Scroll size={26} weight="duotone" />}
                    title="Belum ada catatan aktivitas"
                    description="Aktivitas login, transaksi, dan master data akan terekam di sini."
                  />
                </td>
              </tr>
            ) : (
              logs.map((log) => (
                <tr key={log.id_log} className="hover:bg-[#F5F6F8]/70">
                  <td className="py-3.5 px-3 text-xs text-slate-500 whitespace-nowrap tabular-nums">
                    {new Date(log.waktu_aktivitas).toLocaleString('id-ID', {
                      dateStyle: 'short',
                      timeStyle: 'medium',
                    })}
                  </td>
                  <td className="py-3.5 px-3 whitespace-nowrap">
                    <div className="inline-flex items-center gap-2">
                      <span className="font-bold text-[#101828] text-xs">
                        {log.user.nama_lengkap}
                      </span>
                      <StatusBadge
                        label={log.user.role}
                        tone="slate"
                        uppercase
                      />
                    </div>
                  </td>
                  <td className="py-3.5 px-3 text-xs sm:text-sm text-slate-700">
                    {log.aktivitas}
                  </td>
                </tr>
              ))
            )}
          </tbody>
        </table>
      </div>

      <PaginationBar
        page={page}
        totalPages={totalPages}
        total={total}
        limit={15}
        onPageChange={setPage}
      />
    </SectionCard>
  );
}
