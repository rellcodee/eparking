'use client';

import React, { useCallback, useEffect, useMemo, useState } from 'react';
import {
  ArrowCounterClockwise,
  CalendarBlank,
  Car,
  CheckCircle,
  Clock,
  CurrencyCircleDollar,
  FilePdf,
  FileXls,
  Funnel,
  MapPin,
} from '@phosphor-icons/react';
import { ProtectedShell } from '@/components/protected-shell';
import {
  AlertBanner,
  EmptyState,
  OwnerDashboardSkeleton,
  PaginationBar,
  PlateBadge,
  SectionCard,
  StatCard,
  StatusBadge,
  VehicleIcon,
} from '@/components/ui';
import { apiFetch } from '@/lib/api';
import {
  exportLaporanToExcel,
  exportLaporanToPdf,
} from '@/lib/report-export';
import type { LaporanExportData, LaporanRekap } from '@/types/api';

type PeriodPreset = 'semua' | 'harian' | 'mingguan' | 'bulanan' | 'custom';

const PRESET_OPTIONS: Array<{ key: PeriodPreset; label: string }> = [
  { key: 'semua', label: 'Semua Waktu' },
  { key: 'harian', label: 'Hari Ini' },
  { key: 'mingguan', label: '7 Hari Terakhir' },
  { key: 'bulanan', label: 'Bulan Ini' },
  { key: 'custom', label: 'Pilih Rentang Tanggal' },
];

function toLocalDateInputValue(date: Date): string {
  const y = date.getFullYear();
  const m = String(date.getMonth() + 1).padStart(2, '0');
  const d = String(date.getDate()).padStart(2, '0');
  return `${y}-${m}-${d}`;
}

function formatReadableDate(iso: string | null): string {
  if (!iso) return '-';
  return new Date(iso).toLocaleDateString('id-ID', {
    day: '2-digit',
    month: 'short',
    year: 'numeric',
  });
}

function formatAllowedLabel(
  jenisDiizinkan?: Array<'mobil' | 'motor' | 'lainnya'> | null,
): string {
  if (!Array.isArray(jenisDiizinkan) || jenisDiizinkan.length === 0) {
    return 'Semua Kendaraan';
  }
  return jenisDiizinkan
    .map((j) => (j === 'mobil' ? 'Mobil' : j === 'motor' ? 'Motor' : 'Lainnya'))
    .join(', ');
}

export default function OwnerDashboardPage() {
  const [preset, setPreset] = useState<PeriodPreset>('semua');
  const [startDate, setStartDate] = useState('');
  const [endDate, setEndDate] = useState('');
  const [statusFilter, setStatusFilter] = useState('');
  const [areaFilter, setAreaFilter] = useState('');
  const [page, setPage] = useState(1);

  const [rekap, setRekap] = useState<LaporanRekap | null>(null);
  const [loading, setLoading] = useState(true);
  const [exportingType, setExportingType] = useState<'xlsx' | 'pdf' | null>(
    null,
  );
  const [error, setError] = useState<string | null>(null);

  const todayDate = toLocalDateInputValue(new Date());

  const dateValidationError = useMemo(() => {
    if (preset !== 'custom') return null;
    if (
      (startDate && startDate > todayDate) ||
      (endDate && endDate > todayDate)
    ) {
      return 'Tanggal tidak boleh melebihi hari ini.';
    }
    if (startDate && endDate && startDate > endDate) {
      return 'Tanggal mulai tidak boleh lebih besar dari tanggal akhir.';
    }
    return null;
  }, [preset, startDate, endDate, todayDate]);

  const isDateRangeInvalid = Boolean(dateValidationError);

  const buildFilterParams = useCallback(
    (includePagination: boolean) => {
      const params = new URLSearchParams();
      if (includePagination) {
        params.set('page', String(page));
        params.set('limit', '15');
      }

      if (preset === 'custom') {
        if (startDate) params.set('startDate', startDate);
        if (endDate) params.set('endDate', endDate);
      } else if (preset !== 'semua') {
        params.set('periode', preset);
      }

      if (statusFilter) params.set('status', statusFilter);
      if (areaFilter) params.set('id_area', areaFilter);
      return params;
    },
    [page, preset, startDate, endDate, statusFilter, areaFilter],
  );

  useEffect(() => {
    if (isDateRangeInvalid) return;

    let active = true;
    const params = buildFilterParams(true);

    apiFetch<LaporanRekap>(`/laporan/rekap?${params.toString()}`)
      .then((data) => {
        if (!active) return;
        setRekap(data);
        setError(null);
      })
      .catch((err) => {
        if (!active) return;
        setError(
          err instanceof Error ? err.message : 'Gagal memuat rekapitulasi laporan',
        );
      })
      .finally(() => {
        if (active) setLoading(false);
      });

    return () => {
      active = false;
    };
  }, [buildFilterParams, isDateRangeInvalid]);

  const handlePresetChange = (next: PeriodPreset) => {
    setPage(1);
    setPreset(next);
    if (next === 'custom') {
      // Isi default 7 hari terakhir agar pengguna langsung melihat cara kerja rentang tanggal
      if (!startDate && !endDate) {
        const today = new Date();
        const weekAgo = new Date(today);
        weekAgo.setDate(today.getDate() - 6);
        setStartDate(toLocalDateInputValue(weekAgo));
        setEndDate(toLocalDateInputValue(today));
      }
    } else {
      setStartDate('');
      setEndDate('');
    }
  };

  const handleResetFilters = () => {
    setPage(1);
    setPreset('semua');
    setStartDate('');
    setEndDate('');
    setAreaFilter('');
    setStatusFilter('');
    setError(null);
  };

  const periodContext = useMemo(() => {
    const selectedPresetLabel =
      PRESET_OPTIONS.find((item) => item.key === preset)?.label ?? 'Semua Waktu';

    let dateRangeLabel = 'Semua waktu (tanpa batas tanggal)';
    if (rekap?.filter.start_date || rekap?.filter.end_date) {
      const from = rekap.filter.start_date
        ? formatReadableDate(rekap.filter.start_date)
        : 'Awal';
      const to = rekap.filter.end_date
        ? formatReadableDate(rekap.filter.end_date)
        : 'Sekarang';
      dateRangeLabel = `${from} – ${to}`;
    } else if (preset === 'custom' && (startDate || endDate)) {
      dateRangeLabel = `${startDate || 'Awal'} s/d ${endDate || 'Sekarang'}`;
    }

    const areaName = areaFilter
      ? rekap?.okupansi_area.find((a) => a.id_area === areaFilter)?.nama_area ??
      'Area Terpilih'
      : 'Semua Area Parkir';

    const statusLabel =
      statusFilter === 'keluar'
        ? 'Sudah Keluar (Selesai)'
        : statusFilter === 'masuk'
          ? 'Sedang Parkir'
          : 'Semua Status';

    return {
      periodLabel: selectedPresetLabel,
      dateRangeLabel,
      areaLabel: areaName,
      statusLabel,
    };
  }, [preset, rekap, startDate, endDate, areaFilter, statusFilter]);

  const handleExport = async (format: 'xlsx' | 'pdf') => {
    if (isDateRangeInvalid) {
      setError('Perbaiki rentang tanggal terlebih dahulu sebelum mengekspor.');
      return;
    }

    setExportingType(format);
    setError(null);
    try {
      const params = buildFilterParams(false);
      const exportData = await apiFetch<LaporanExportData>(
        `/laporan/export?${params.toString()}`,
      );

      if (format === 'xlsx') {
        exportLaporanToExcel(exportData, periodContext);
      } else {
        exportLaporanToPdf(exportData, periodContext);
      }
    } catch (err) {
      setError(
        err instanceof Error
          ? err.message
          : `Gagal mengekspor laporan ke ${format.toUpperCase()}`,
      );
    } finally {
      setExportingType(null);
    }
  };

  const hasActiveFilter = Boolean(
    preset !== 'semua' || areaFilter || statusFilter,
  );

  return (
    <ProtectedShell
      allowedRoles={['owner', 'admin']}
      title="Dashboard Eksekutif Owner"
      subtitle="Rekapitulasi Pendapatan & Okupansi Area Parkir"
    >
      <div className="space-y-6">
        {/* Filter & Export Controls */}
        <SectionCard
          title="Filter & Ekspor Laporan"
          subtitle="Pilih periode waktu untuk melihat ringkasan dan mengunduh laporan"
          icon={<Funnel size={20} weight="duotone" />}
          action={
            <div className="flex flex-wrap items-center gap-2 print:hidden">
              <button
                type="button"
                disabled={Boolean(exportingType) || isDateRangeInvalid || loading}
                onClick={() => handleExport('xlsx')}
                className="inline-flex items-center gap-2 px-4 py-2.5 rounded-full bg-[#00AA13] hover:bg-[#008E10] disabled:opacity-50 disabled:cursor-not-allowed text-white text-xs font-bold transition shadow-xs cursor-pointer"
              >
                <FileXls size={16} weight="duotone" />
                <span>
                  {exportingType === 'xlsx' ? 'Menyiapkan...' : 'Export Excel (.xlsx)'}
                </span>
              </button>

              <button
                type="button"
                disabled={Boolean(exportingType) || isDateRangeInvalid || loading}
                onClick={() => handleExport('pdf')}
                className="inline-flex items-center gap-2 px-4 py-2.5 rounded-full bg-[#101828] hover:bg-slate-800 disabled:opacity-50 disabled:cursor-not-allowed text-white text-xs font-bold transition shadow-xs cursor-pointer"
              >
                <FilePdf size={16} weight="duotone" />
                <span>
                  {exportingType === 'pdf' ? 'Menyiapkan...' : 'Export PDF (.pdf)'}
                </span>
              </button>
            </div>
          }
        >
          {/* Quick Period Presets */}
          <div className="space-y-3 print:hidden">
            <div className="flex flex-wrap items-center gap-2">
              {PRESET_OPTIONS.map((item) => (
                <button
                  key={item.key}
                  type="button"
                  onClick={() => handlePresetChange(item.key)}
                  className={`px-4 py-2 rounded-full text-xs font-bold border transition cursor-pointer ${preset === item.key
                    ? 'bg-[#00AA13] text-white border-[#00AA13]'
                    : 'bg-[#F5F6F8] text-slate-600 border-slate-200 hover:border-slate-300 hover:bg-white'
                    }`}
                >
                  {item.label}
                </button>
              ))}

              {hasActiveFilter && (
                <button
                  type="button"
                  onClick={handleResetFilters}
                  className="inline-flex items-center gap-1.5 px-3.5 py-2 rounded-full text-xs font-semibold text-slate-600 hover:text-[#101828] bg-white border border-slate-200 hover:border-slate-300 transition cursor-pointer"
                >
                  <ArrowCounterClockwise size={14} weight="bold" />
                  <span>Reset</span>
                </button>
              )}
            </div>

            {/* Active Date Window Clarity Pill */}
            <div className="flex flex-wrap items-center gap-2 px-3.5 py-2.5 rounded-2xl bg-[#E6F7E8]/70 border border-[#00AA13]/20 text-xs text-[#007A0E]">
              <CalendarBlank size={16} weight="duotone" className="shrink-0" />
              <span className="font-semibold">
                Rentang aktif (berdasarkan Waktu Masuk):
              </span>
              <span className="font-bold text-[#101828]">
                {periodContext.dateRangeLabel}
              </span>
            </div>

            {/* Explicit Date Range Inputs when Custom */}
            {preset === 'custom' && (
              <div className="p-4 rounded-2xl bg-[#F5F6F8] border border-slate-200/80 space-y-3">
                <div className="flex flex-wrap items-center justify-between gap-2">
                  <p className="text-xs font-bold text-[#101828]">
                    Atur Rentang Tanggal Manual
                  </p>
                  <p className="text-[11px] text-slate-500">
                    Menyaring transaksi dari pukul 00:00 tanggal mulai s/d 23:59 tanggal akhir
                  </p>
                </div>

                <div className="grid grid-cols-1 sm:grid-cols-2 gap-3">
                  <label className="block space-y-1.5">
                    <span className="block text-[11px] font-bold uppercase tracking-wider text-slate-500">
                      Dari Tanggal (Mulai)
                    </span>
                    <div className="relative">
                      <CalendarBlank
                        size={16}
                        weight="duotone"
                        className="text-[#00AA13] absolute left-3.5 top-1/2 -translate-y-1/2 pointer-events-none"
                      />
                      <input
                        type="date"
                        value={startDate}
                        max={endDate && endDate < todayDate ? endDate : todayDate}
                        onChange={(e) => {
                          const val = e.target.value;
                          setPage(1);
                          setStartDate(val && val > todayDate ? todayDate : val);
                        }}
                        className="w-full pl-10 pr-3.5 py-2.5 rounded-xl border border-slate-200 bg-white text-xs font-semibold text-[#101828] outline-none focus:border-[#00AA13] focus:ring-2 focus:ring-[#00AA13]/15"
                      />
                    </div>
                  </label>

                  <label className="block space-y-1.5">
                    <span className="block text-[11px] font-bold uppercase tracking-wider text-slate-500">
                      Sampai Tanggal (Akhir)
                    </span>
                    <div className="relative">
                      <CalendarBlank
                        size={16}
                        weight="duotone"
                        className="text-[#00AA13] absolute left-3.5 top-1/2 -translate-y-1/2 pointer-events-none"
                      />
                      <input
                        type="date"
                        value={endDate}
                        min={startDate || undefined}
                        max={todayDate}
                        onChange={(e) => {
                          const val = e.target.value;
                          setPage(1);
                          setEndDate(val && val > todayDate ? todayDate : val);
                        }}
                        className="w-full pl-10 pr-3.5 py-2.5 rounded-xl border border-slate-200 bg-white text-xs font-semibold text-[#101828] outline-none focus:border-[#00AA13] focus:ring-2 focus:ring-[#00AA13]/15"
                      />
                    </div>
                  </label>
                </div>
              </div>
            )}

            {/* Area & Status Filters */}
            <div className="grid grid-cols-1 sm:grid-cols-2 gap-3 pt-1">
              <label className="block space-y-1">
                <span className="block text-[11px] font-bold uppercase tracking-wider text-slate-500">
                  Filter Area Parkir
                </span>
                <select
                  value={areaFilter}
                  onChange={(e) => {
                    setPage(1);
                    setAreaFilter(e.target.value);
                  }}
                  className="w-full px-3.5 py-2.5 rounded-xl border border-slate-200 bg-[#F5F6F8] text-xs font-semibold text-[#101828] outline-none focus:border-[#00AA13] focus:bg-white"
                >
                  <option value="">Semua Area Parkir</option>
                  {rekap?.okupansi_area.map((area) => (
                    <option key={area.id_area} value={area.id_area}>
                      {area.nama_area}
                    </option>
                  ))}
                </select>
              </label>

              <label className="block space-y-1">
                <span className="block text-[11px] font-bold uppercase tracking-wider text-slate-500">
                  Filter Status Transaksi
                </span>
                <select
                  value={statusFilter}
                  onChange={(e) => {
                    setPage(1);
                    setStatusFilter(e.target.value);
                  }}
                  className="w-full px-3.5 py-2.5 rounded-xl border border-slate-200 bg-[#F5F6F8] text-xs font-semibold text-[#101828] outline-none focus:border-[#00AA13] focus:bg-white"
                >
                  <option value="">Semua Status</option>
                  <option value="keluar">Sudah Keluar (Selesai)</option>
                  <option value="masuk">Sedang Parkir (Aktif)</option>
                </select>
              </label>
            </div>
          </div>

          {(dateValidationError || error) && (
            <AlertBanner
              variant="error"
              message={dateValidationError ?? (error as string)}
              onDismiss={error ? () => setError(null) : undefined}
            />
          )}
        </SectionCard>

        {loading && !rekap ? (
          <OwnerDashboardSkeleton />
        ) : rekap ? (
          <>
            {/* Executive Summary Cards */}
            <section className="grid grid-cols-1 sm:grid-cols-2 lg:grid-cols-4 gap-4">
              <StatCard
                variant="green"
                label="Total Pendapatan"
                value={`Rp ${rekap.ringkasan.total_pendapatan.toLocaleString('id-ID')}`}
                icon={<CurrencyCircleDollar size={20} weight="duotone" />}
              />
              <StatCard
                label="Transaksi Selesai"
                value={rekap.ringkasan.total_transaksi_selesai}
                suffix="kendaraan"
                variant="green"
                icon={<CheckCircle size={20} weight="duotone" />}
              />
              <StatCard
                label="Sedang Parkir"
                value={rekap.ringkasan.kendaraan_sedang_parkir}
                suffix="aktif"
                icon={<Car size={20} weight="duotone" />}
              />
              <StatCard
                label="Akumulasi Durasi"
                value={rekap.ringkasan.total_durasi_jam}
                suffix="Jam"
                icon={<Clock size={20} weight="duotone" />}
              />
            </section>

            {/* Occupancy Rate per Area */}
            <SectionCard
              title="Tingkat Okupansi Area Real-Time"
              subtitle="Kapasitas slot terpakai di seluruh zona parkir"
              icon={<MapPin size={20} weight="duotone" />}
            >
              <div className="grid grid-cols-1 md:grid-cols-2 lg:grid-cols-3 gap-4">
                {rekap.okupansi_area.map((area) => (
                  <div
                    key={area.id_area}
                    className="p-4 rounded-2xl bg-[#F5F6F8] border border-slate-200/80 space-y-2.5"
                  >
                    <div className="flex items-start justify-between gap-2">
                      <div className="min-w-0">
                        <p className="font-bold text-sm text-[#101828] truncate">
                          {area.nama_area}
                        </p>
                        <p className="text-[11px] font-medium text-slate-500">
                          Khusus: {formatAllowedLabel(area.jenis_diizinkan)}
                        </p>
                      </div>
                      <StatusBadge
                        label={`${area.occupancy_rate_persen}%`}
                        tone={
                          area.occupancy_rate_persen >= 85
                            ? 'red'
                            : area.occupancy_rate_persen >= 60
                              ? 'amber'
                              : 'green'
                        }
                      />
                    </div>

                    <div className="w-full h-2 rounded-full bg-slate-200 overflow-hidden">
                      <div
                        className={`h-full rounded-full transition-all ${area.occupancy_rate_persen >= 85
                          ? 'bg-red-500'
                          : area.occupancy_rate_persen >= 60
                            ? 'bg-amber-500'
                            : 'bg-[#00AA13]'
                          }`}
                        style={{
                          width: `${Math.min(100, area.occupancy_rate_persen)}%`,
                        }}
                      />
                    </div>

                    <p className="text-xs text-slate-600 font-medium tabular-nums">
                      Terisi {area.terisi} dari {area.kapasitas} slot (
                      <span className="text-[#00AA13] font-bold">
                        {area.tersedia} kosong
                      </span>
                      )
                    </p>
                  </div>
                ))}
              </div>
            </SectionCard>

            {/* Transaction History Table */}
            <SectionCard
              title={`Rincian Transaksi (${rekap.transaksi.meta.total})`}
              subtitle={`Periode: ${periodContext.periodLabel} • ${periodContext.dateRangeLabel}`}
              icon={<Clock size={20} weight="duotone" />}
            >
              {rekap.transaksi.data.length === 0 ? (
                <EmptyState
                  icon={<Car size={24} weight="duotone" />}
                  title="Belum ada transaksi pada filter ini"
                  description="Ubah rentang tanggal, area, atau status untuk melihat transaksi lainnya."
                />
              ) : (
                <>
                  <div className="overflow-x-auto">
                    <table className="w-full text-left border-collapse text-sm">
                      <thead>
                        <tr className="border-b border-slate-200 text-[11px] uppercase tracking-wider text-slate-500">
                          <th className="py-3 px-3 font-bold">Kendaraan</th>
                          <th className="py-3 px-3 font-bold">
                            Area &amp; Petugas
                          </th>
                          <th className="py-3 px-3 font-bold">
                            Masuk / Keluar
                          </th>
                          <th className="py-3 px-3 font-bold">Durasi</th>
                          <th className="py-3 px-3 font-bold">Status</th>
                          <th className="py-3 px-3 font-bold">Pembayaran</th>
                          <th className="py-3 px-3 font-bold text-right">
                            Biaya
                          </th>
                        </tr>
                      </thead>
                      <tbody className="divide-y divide-slate-100">
                        {rekap.transaksi.data.map((tx) => {
                          const paidPayment = tx.pembayaran?.[0];
                          return (
                            <tr
                              key={tx.id_parkir}
                              className="hover:bg-[#F5F6F8]/80 transition-colors"
                            >
                              <td className="py-3.5 px-3">
                                <div className="flex items-center gap-2.5">
                                  <VehicleIcon
                                    jenis={tx.kendaraan.jenis_kendaraan}
                                    size="sm"
                                  />
                                  <div className="space-y-0.5">
                                    <PlateBadge
                                      platNomor={tx.kendaraan.plat_nomor}
                                    />
                                    <p className="text-[11px] text-slate-500 capitalize">
                                      {tx.kendaraan.jenis_kendaraan}
                                    </p>
                                  </div>
                                </div>
                              </td>

                              <td className="py-3.5 px-3">
                                <p className="text-xs font-bold text-[#101828]">
                                  {tx.area_parkir.nama_area}
                                </p>
                                {tx.petugas && (
                                  <p className="text-[11px] text-slate-500">
                                    Gate: {tx.petugas.nama_lengkap}
                                  </p>
                                )}
                              </td>

                              <td className="py-3.5 px-3 text-xs text-slate-600 tabular-nums space-y-0.5">
                                <p>
                                  In:{' '}
                                  {new Date(tx.waktu_masuk).toLocaleString(
                                    'id-ID',
                                    {
                                      dateStyle: 'short',
                                      timeStyle: 'short',
                                    },
                                  )}
                                </p>
                                {tx.waktu_keluar && (
                                  <p className="text-slate-400">
                                    Out:{' '}
                                    {new Date(tx.waktu_keluar).toLocaleString(
                                      'id-ID',
                                      {
                                        dateStyle: 'short',
                                        timeStyle: 'short',
                                      },
                                    )}
                                  </p>
                                )}
                              </td>

                              <td className="py-3.5 px-3 text-xs font-semibold text-slate-700 tabular-nums">
                                {tx.durasi_jam ? `${tx.durasi_jam} Jam` : '-'}
                              </td>

                              <td className="py-3.5 px-3">
                                <StatusBadge
                                  label={
                                    tx.status === 'keluar'
                                      ? 'Keluar'
                                      : 'Sedang Parkir'
                                  }
                                  tone={tx.status === 'keluar' ? 'green' : 'amber'}
                                  dot
                                />
                              </td>

                              <td className="py-3.5 px-3">
                                {paidPayment ? (
                                  <StatusBadge
                                    label={
                                      paidPayment.metode === 'qris'
                                        ? 'QRIS'
                                        : 'Tunai'
                                    }
                                    tone={
                                      paidPayment.metode === 'qris'
                                        ? 'blue'
                                        : 'slate'
                                    }
                                  />
                                ) : (
                                  <span className="text-xs text-slate-400">
                                    -
                                  </span>
                                )}
                              </td>

                              <td className="py-3.5 px-3 text-right font-extrabold text-[#101828] tabular-nums">
                                {tx.biaya_total !== null
                                  ? `Rp ${tx.biaya_total.toLocaleString('id-ID')}`
                                  : '-'}
                              </td>
                            </tr>
                          );
                        })}
                      </tbody>
                    </table>
                  </div>

                  <PaginationBar
                    page={page}
                    totalPages={rekap.transaksi.meta.total_pages}
                    total={rekap.transaksi.meta.total}
                    limit={rekap.transaksi.meta.limit}
                    onPageChange={setPage}
                  />
                </>
              )}
            </SectionCard>
          </>
        ) : null}
      </div>
    </ProtectedShell>
  );
}
