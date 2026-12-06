'use client';

import React, { useCallback, useEffect, useState } from 'react';
import Link from 'next/link';
import {
  ArrowRight,
  Car,
  ChartBar,
  CheckCircle,
  Gauge,
  MapPin,
  SignIn,
  SignOut,
  SquaresFour,
  Warning,
} from '@phosphor-icons/react';
import { ProtectedShell } from '@/components/protected-shell';
import {
  EmptyState,
  PlateBadge,
  SectionCard,
  SlotInfographicSkeleton,
  StatCard,
  StatusBadge,
  VehicleIcon,
} from '@/components/ui';
import { apiFetch } from '@/lib/api';
import { formatAllowedTypesLabel } from '@/lib/area-rules';
import type { AreaParkir, PaginatedResponse, Transaksi } from '@/types/api';

const MAX_VISUAL_BAYS = 36;

export default function PetugasSlotInfografisPage() {
  const [areas, setAreas] = useState<AreaParkir[]>([]);
  const [activeVehicles, setActiveVehicles] = useState<Transaksi[]>([]);
  const [totalActive, setTotalActive] = useState(0);
  const [loading, setLoading] = useState(true);
  const [lastSyncedAt, setLastSyncedAt] = useState<Date | null>(null);

  const loadSlotInfographic = useCallback(async () => {
    try {
      const [areaList, activeRes] = await Promise.all([
        apiFetch<AreaParkir[]>('/area-parkir'),
        apiFetch<PaginatedResponse<Transaksi>>('/transaksi/active?limit=100'),
      ]);
      setAreas(areaList);
      setActiveVehicles(activeRes.data);
      setTotalActive(activeRes.meta.total);
      setLastSyncedAt(new Date());
    } finally {
      setLoading(false);
    }
  }, []);

  useEffect(() => {
    const initTimer = window.setTimeout(() => {
      void loadSlotInfographic();
    }, 0);
    const timer = window.setInterval(() => {
      void loadSlotInfographic();
    }, 15000);
    return () => {
      window.clearTimeout(initTimer);
      window.clearInterval(timer);
    };
  }, [loadSlotInfographic]);

  const totalKapasitas = areas.reduce((acc, a) => acc + a.kapasitas, 0);
  const totalTerisi = areas.reduce((acc, a) => acc + a.terisi, 0);
  const totalTersedia = areas.reduce((acc, a) => acc + a.tersedia, 0);
  const occupancyPct =
    totalKapasitas > 0 ? Math.round((totalTerisi / totalKapasitas) * 100) : 0;
  const fullAreasCount = areas.filter((a) => a.tersedia <= 0).length;

  // Ring progress geometry
  const ringRadius = 44;
  const ringCircumference = 2 * Math.PI * ringRadius;
  const ringDashOffset =
    ringCircumference - (occupancyPct / 100) * ringCircumference;

  // Distribusi kendaraan aktif
  const mobilCount = activeVehicles.filter(
    (t) => t.kendaraan.jenis_kendaraan === 'mobil',
  ).length;
  const motorCount = activeVehicles.filter(
    (t) => t.kendaraan.jenis_kendaraan === 'motor',
  ).length;
  const lainnyaCount = activeVehicles.filter(
    (t) => t.kendaraan.jenis_kendaraan === 'lainnya',
  ).length;
  const sampleTotal = Math.max(1, activeVehicles.length);

  return (
    <ProtectedShell
      allowedRoles={['petugas', 'admin']}
      title="Infografis Slot Parkir"
      subtitle="Pantauan kapasitas area, denah slot visual & distribusi kendaraan aktif"
    >
      {loading && areas.length === 0 ? (
        <SlotInfographicSkeleton />
      ) : (
        <div className="space-y-6">
          {/* Hero Occupancy Infographic Banner */}
          <section className="rounded-3xl bg-[#00AA13] text-white p-6 sm:p-7 shadow-[0_6px_24px_rgba(0,170,19,0.18)]">
            <div className="flex flex-col lg:flex-row lg:items-center justify-between gap-6">
              <div className="flex items-center gap-5">
                {/* Circular Occupancy Donut Gauge */}
                <div className="relative w-28 h-28 shrink-0 flex items-center justify-center">
                  <svg className="w-28 h-28 -rotate-90" viewBox="0 0 108 108">
                    <circle
                      cx="54"
                      cy="54"
                      r={ringRadius}
                      fill="none"
                      stroke="rgba(255,255,255,0.22)"
                      strokeWidth="10"
                    />
                    <circle
                      cx="54"
                      cy="54"
                      r={ringRadius}
                      fill="none"
                      stroke="#FFFFFF"
                      strokeWidth="10"
                      strokeLinecap="round"
                      strokeDasharray={ringCircumference}
                      strokeDashoffset={ringDashOffset}
                      className="transition-all duration-500"
                    />
                  </svg>
                  <div className="absolute inset-0 flex flex-col items-center justify-center">
                    <span className="text-2xl font-extrabold tabular-nums leading-none">
                      {occupancyPct}%
                    </span>
                    <span className="text-[10px] font-bold uppercase tracking-wider text-white/80 mt-0.5">
                      Terisi
                    </span>
                  </div>
                </div>

                <div className="space-y-1.5">
                  <div className="inline-flex items-center gap-2 px-3 py-1 rounded-full bg-white/20 text-xs font-bold">
                    <SquaresFour size={14} weight="fill" />
                    <span>Status Okupansi Real-Time</span>
                  </div>
                  <h2 className="text-2xl sm:text-3xl font-extrabold tracking-tight">
                    {totalTersedia} Slot Kosong Tersedia
                  </h2>
                  <p className="text-xs sm:text-sm text-white/90">
                    {totalTerisi} dari {totalKapasitas} total kapasitas sedang
                    terpakai
                    {lastSyncedAt
                      ? ''
                      : ''}
                  </p>
                </div>
              </div>

              {/* Action Controls */}
              <div className="flex flex-wrap items-center gap-2.5">
                <Link
                  href="/petugas/masuk"
                  className="inline-flex items-center gap-2 px-5 py-2.5 rounded-full bg-white text-[#00880D] hover:bg-slate-50 font-bold text-sm transition shadow-xs"
                >
                  <SignIn size={18} weight="bold" />
                  <span>Gerbang Masuk</span>
                </Link>
                <Link
                  href="/petugas/keluar"
                  className="inline-flex items-center gap-2 px-5 py-2.5 rounded-full bg-[#00880D] hover:bg-[#00740B] text-white border border-white/25 font-bold text-sm transition"
                >
                  <SignOut size={18} weight="bold" />
                  <span>Gerbang Keluar</span>
                </Link>
              </div>
            </div>
          </section>

          {/* 4 KPI Summary Cards */}
          <div className="grid grid-cols-2 lg:grid-cols-4 gap-4">
            <StatCard
              label="Total Kapasitas"
              value={totalKapasitas}
              suffix="slot"
              icon={<SquaresFour size={20} weight="duotone" />}
            />
            <StatCard
              label="Slot Tersedia"
              value={totalTersedia}
              suffix="kosong"
              variant="green"
              icon={<CheckCircle size={20} weight="duotone" />}
            />
            <StatCard
              label="Kendaraan Aktif"
              value={totalActive}
              suffix="parkir"
              icon={<Car size={20} weight="duotone" />}
            />
            <StatCard
              label="Blok Penuh"
              value={fullAreasCount}
              suffix={`/${areas.length} blok`}
              icon={
                fullAreasCount > 0 ? (
                  <Warning size={20} weight="duotone" />
                ) : (
                  <Gauge size={20} weight="duotone" />
                )
              }
            />
          </div>

          {/* Visual Infographic Grid per Area Parkir */}
          <SectionCard
            title="Peta Infografis Slot per Blok Area"
            subtitle="Visualisasi kepadatan dan denah bay parkir setiap blok"
            icon={<MapPin size={22} weight="duotone" />}
            action={
              <div className="hidden sm:flex items-center gap-4 text-xs text-slate-500 font-medium">
                <span className="inline-flex items-center gap-1.5">
                  <span className="w-3 h-3 rounded-sm bg-[#E6F7E8] border border-[#00AA13]/40" />
                  <span>Kosong</span>
                </span>
                <span className="inline-flex items-center gap-1.5">
                  <span className="w-3 h-3 rounded-sm bg-[#101828]" />
                  <span>Terisi</span>
                </span>
              </div>
            }
          >
            {areas.length === 0 ? (
              <EmptyState
                icon={<MapPin size={28} weight="duotone" />}
                title="Belum ada area parkir"
                description="Tambahkan area parkir melalui panel Admin untuk memantau kapasitas slot."
              />
            ) : (
              <div className="grid grid-cols-1 md:grid-cols-2 gap-5">
                {areas.map((area) => {
                  const areaPct =
                    area.kapasitas > 0
                      ? Math.round((area.terisi / area.kapasitas) * 100)
                      : 0;
                  const isFull = area.tersedia <= 0;
                  const isCrowded = !isFull && areaPct >= 80;

                  const barColor = isFull
                    ? 'bg-red-500'
                    : isCrowded
                      ? 'bg-amber-500'
                      : 'bg-[#00AA13]';

                  const statusLabel = isFull
                    ? 'Penuh'
                    : isCrowded
                      ? 'Hampir Penuh'
                      : 'Tersedia';
                  const statusTone = isFull
                    ? 'red'
                    : isCrowded
                      ? 'amber'
                      : 'green';

                  const visualBayCount = Math.min(
                    area.kapasitas,
                    MAX_VISUAL_BAYS,
                  );
                  const visualFilledCount =
                    area.kapasitas > 0
                      ? Math.round(
                        (area.terisi / area.kapasitas) * visualBayCount,
                      )
                      : 0;

                  const vehiclesInBlock = activeVehicles.filter(
                    (tx) => tx.id_area === area.id_area,
                  );

                  return (
                    <div
                      key={area.id_area}
                      className="rounded-3xl border border-slate-200/90 bg-[#F5F6F8]/60 p-5 space-y-4 flex flex-col justify-between"
                    >
                      <div className="space-y-3.5">
                        {/* Header Block */}
                        <div className="flex items-start justify-between gap-3">
                          <div className="space-y-1">
                            <h3 className="text-base font-extrabold text-[#101828]">
                              {area.nama_area}
                            </h3>
                            <p className="text-xs text-slate-500 tabular-nums">
                              {area.terisi} terisi ·{' '}
                              <span className="font-bold text-[#00880D]">
                                {area.tersedia} kosong
                              </span>{' '}
                              dari {area.kapasitas} slot
                            </p>
                            <div className="pt-0.5">
                              <StatusBadge
                                label={formatAllowedTypesLabel(area)}
                                tone="blue"
                              />
                            </div>
                          </div>

                          <div className="text-right space-y-1 shrink-0">
                            <StatusBadge
                              label={statusLabel}
                              tone={statusTone}
                              dot
                            />
                            <p className="text-xs font-extrabold tabular-nums text-slate-600">
                              {areaPct}% penuh
                            </p>
                          </div>
                        </div>

                        {/* Occupancy Progress Bar */}
                        <div className="h-2.5 w-full rounded-full bg-slate-200 overflow-hidden">
                          <div
                            className={`h-full rounded-full transition-all duration-500 ${barColor}`}
                            style={{ width: `${Math.min(100, areaPct)}%` }}
                          />
                        </div>

                        {/* Visual Parking Bays Grid */}
                        <div className="bg-white rounded-2xl border border-slate-200/80 p-3.5 space-y-2.5">
                          <div className="flex items-center justify-between text-[11px] font-bold text-slate-500">
                            <span>Denah Slot Visual</span>
                            {area.kapasitas > MAX_VISUAL_BAYS && (
                              <span>
                                Skala {MAX_VISUAL_BAYS} dari {area.kapasitas} bay
                              </span>
                            )}
                          </div>
                          <div className="grid grid-cols-6 sm:grid-cols-9 gap-1.5">
                            {Array.from({ length: visualBayCount }, (_, idx) => {
                              const occupied = idx < visualFilledCount;
                              return (
                                <div
                                  key={idx}
                                  title={
                                    occupied
                                      ? `Bay ${idx + 1}: Terisi`
                                      : `Bay ${idx + 1}: Kosong`
                                  }
                                  className={`h-7 rounded-lg flex items-center justify-center text-[10px] font-bold tabular-nums border transition ${occupied
                                    ? 'bg-[#101828] border-[#101828] text-white'
                                    : 'bg-[#E6F7E8] border-[#00AA13]/30 text-[#00880D]'
                                    }`}
                                >
                                  {occupied ? (
                                    <Car size={13} weight="fill" />
                                  ) : (
                                    String(idx + 1).padStart(2, '0')
                                  )}
                                </div>
                              );
                            })}
                          </div>
                        </div>

                        {/* Latest plates inside this area */}
                        {vehiclesInBlock.length > 0 && (
                          <div className="flex flex-wrap items-center gap-1.5 pt-0.5">
                            <span className="text-[11px] font-semibold text-slate-500 mr-1">
                              Di dalam:
                            </span>
                            {vehiclesInBlock.slice(0, 3).map((tx) => (
                              <PlateBadge
                                key={tx.id_parkir}
                                platNomor={tx.kendaraan.plat_nomor}
                              />
                            ))}
                            {vehiclesInBlock.length > 3 && (
                              <span className="text-[11px] font-bold text-slate-500">
                                +{vehiclesInBlock.length - 3} lainnya
                              </span>
                            )}
                          </div>
                        )}
                      </div>

                      <div className="pt-2 border-t border-slate-200/70 flex items-center justify-between gap-2">
                        <Link
                          href={`/petugas/masuk?area=${area.id_area}`}
                          className={`inline-flex items-center gap-1.5 px-4 py-2 rounded-full text-xs font-bold transition ${isFull
                            ? 'bg-slate-200 text-slate-500 pointer-events-none'
                            : 'bg-[#00AA13] hover:bg-[#008E10] text-white'
                            }`}
                        >
                          <span>
                            {isFull ? 'Blok Penuh' : 'Check-In di Blok Ini'}
                          </span>
                          {!isFull && <ArrowRight size={14} weight="bold" />}
                        </Link>

                        <Link
                          href="/petugas/keluar"
                          className="text-xs font-bold text-slate-600 hover:text-[#00880D] transition"
                        >
                          Keluar Gerbang →
                        </Link>
                      </div>
                    </div>
                  );
                })}
              </div>
            )}
          </SectionCard>

          {/* Vehicle Type Breakdown Infographic */}
          <SectionCard
            title="Komposisi Kendaraan Terparkir"
            subtitle={`Breakdown jenis kendaraan aktif (${activeVehicles.length} sampel terbaru dari ${totalActive} kendaraan)`}
            icon={<ChartBar size={22} weight="duotone" />}
            action={
              <Link
                href="/petugas/keluar"
                className="inline-flex items-center gap-1.5 px-4 py-2 rounded-full bg-[#E6F7E8] hover:bg-[#d4f2d8] text-[#00880D] text-xs font-bold transition"
              >
                <span>Proses Keluar Gerbang</span>
                <ArrowRight size={14} weight="bold" />
              </Link>
            }
          >
            {activeVehicles.length === 0 ? (
              <p className="text-sm text-slate-500">
                Belum ada kendaraan aktif yang sedang parkir.
              </p>
            ) : (
              <div className="space-y-4">
                {/* Stacked Segmented Bar */}
                <div className="h-4 w-full rounded-full bg-slate-100 overflow-hidden flex">
                  {mobilCount > 0 && (
                    <div
                      className="h-full bg-[#00AA13] transition-all duration-500"
                      style={{
                        width: `${(mobilCount / sampleTotal) * 100}%`,
                      }}
                      title={`Mobil: ${mobilCount}`}
                    />
                  )}
                  {motorCount > 0 && (
                    <div
                      className="h-full bg-[#0081A0] transition-all duration-500"
                      style={{
                        width: `${(motorCount / sampleTotal) * 100}%`,
                      }}
                      title={`Motor: ${motorCount}`}
                    />
                  )}
                  {lainnyaCount > 0 && (
                    <div
                      className="h-full bg-amber-500 transition-all duration-500"
                      style={{
                        width: `${(lainnyaCount / sampleTotal) * 100}%`,
                      }}
                      title={`Lainnya: ${lainnyaCount}`}
                    />
                  )}
                </div>

                <div className="grid grid-cols-1 sm:grid-cols-3 gap-3">
                  {[
                    {
                      jenis: 'mobil' as const,
                      label: 'Mobil',
                      count: mobilCount,
                      colorDot: 'bg-[#00AA13]',
                    },
                    {
                      jenis: 'motor' as const,
                      label: 'Motor',
                      count: motorCount,
                      colorDot: 'bg-[#0081A0]',
                    },
                    {
                      jenis: 'lainnya' as const,
                      label: 'Lainnya',
                      count: lainnyaCount,
                      colorDot: 'bg-amber-500',
                    },
                  ].map((item) => {
                    const pct = Math.round((item.count / sampleTotal) * 100);
                    return (
                      <div
                        key={item.label}
                        className="flex items-center justify-between p-3.5 rounded-2xl bg-[#F5F6F8] border border-slate-200/80"
                      >
                        <div className="flex items-center gap-3">
                          <div className="w-10 h-10 rounded-2xl bg-white border border-slate-200 flex items-center justify-center">
                            <VehicleIcon jenis={item.jenis} size="sm" />
                          </div>
                          <div>
                            <div className="flex items-center gap-1.5">
                              <span
                                className={`w-2 h-2 rounded-full ${item.colorDot}`}
                              />
                              <span className="text-xs font-bold text-[#101828]">
                                {item.label}
                              </span>
                            </div>
                            <p className="text-[11px] text-slate-500">
                              {pct}% komposisi aktif
                            </p>
                          </div>
                        </div>
                        <span className="text-lg font-extrabold tabular-nums text-[#101828]">
                          {item.count}
                        </span>
                      </div>
                    );
                  })}
                </div>
              </div>
            )}
          </SectionCard>
        </div>
      )}
    </ProtectedShell>
  );
}
