'use client';

import React, { useCallback, useEffect, useState } from 'react';
import Link from 'next/link';
import {
  ArrowRight,
  Car,
  MapPin,
  Scroll,
  SquaresFour,
  Tag,
  Users,
} from '@phosphor-icons/react';
import { ProtectedShell } from '@/components/protected-shell';
import {
  AlertBanner,
  SectionCard,
  SectionCardSkeleton,
  StatCard,
  StatCardSkeleton,
  StatusBadge,
  VehicleIcon,
} from '@/components/ui';
import { apiFetch } from '@/lib/api';
import type {
  AreaParkir,
  AuthUser,
  Kendaraan,
  LogAktivitas,
  PaginatedResponse,
  Tarif,
} from '@/types/api';

const ADMIN_MODULES = [
  {
    href: '/admin/users',
    label: 'Manajemen User',
    desc: 'Kelola akun admin, petugas, owner & customer',
    icon: Users,
    tileClass: 'bg-[#E6F7E8] text-[#00AA13]',
  },
  {
    href: '/admin/tarif',
    label: 'Tarif Parkir',
    desc: 'Atur biaya per jam motor, mobil & operasional',
    icon: Tag,
    tileClass: 'bg-[#E0F4F8] text-[#0081A0]',
  },
  {
    href: '/admin/area',
    label: 'Area Parkir',
    desc: 'Atur blok & kuota kapasitas parkir',
    icon: MapPin,
    tileClass: 'bg-amber-50 text-amber-600',
  },
  {
    href: '/admin/kendaraan',
    label: 'Kendaraan Global',
    desc: 'Daftar seluruh kendaraan tercatat di sistem',
    icon: Car,
    tileClass: 'bg-slate-100 text-slate-700',
  },
  {
    href: '/admin/log',
    label: 'Log Aktivitas',
    desc: 'Audit aktivitas login & perubahan data',
    icon: Scroll,
    tileClass: 'bg-[#E6F7E8] text-[#00880D]',
  },
];

export default function AdminRingkasanPage() {
  const [totalUsers, setTotalUsers] = useState(0);
  const [totalVehicles, setTotalVehicles] = useState(0);
  const [areas, setAreas] = useState<AreaParkir[]>([]);
  const [tarifs, setTarifs] = useState<Tarif[]>([]);
  const [recentLogs, setRecentLogs] = useState<LogAktivitas[]>([]);
  const [loading, setLoading] = useState(true);
  const [error, setError] = useState<string | null>(null);

  const loadSummary = useCallback(async () => {
    try {
      const [usersRes, areaList, tarifList, kendaraanRes, logsRes] =
        await Promise.all([
          apiFetch<PaginatedResponse<AuthUser>>('/user?limit=1'),
          apiFetch<AreaParkir[]>('/area-parkir'),
          apiFetch<Tarif[]>('/tarif'),
          apiFetch<PaginatedResponse<Kendaraan>>('/kendaraan?limit=1'),
          apiFetch<PaginatedResponse<LogAktivitas>>('/log-aktivitas?limit=5'),
        ]);

      setTotalUsers(usersRes.meta.total);
      setAreas(areaList);
      setTarifs(tarifList);
      setTotalVehicles(kendaraanRes.meta.total);
      setRecentLogs(logsRes.data);
      setError(null);
    } catch (err) {
      setError(
        err instanceof Error ? err.message : 'Gagal memuat ringkasan sistem',
      );
    } finally {
      setLoading(false);
    }
  }, []);

  useEffect(() => {
    const timer = window.setTimeout(() => {
      void loadSummary();
    }, 0);
    return () => window.clearTimeout(timer);
  }, [loadSummary]);

  const totalKapasitas = areas.reduce((sum, a) => sum + a.kapasitas, 0);
  const totalTersedia = areas.reduce((sum, a) => sum + a.tersedia, 0);

  return (
    <ProtectedShell
      allowedRoles={['admin']}
      title="Ringkasan Sistem"
      subtitle="Pusat kontrol master data, tarif, area & audit aktivitas ITC Depok City"
    >
      {loading ? (
        <div className="space-y-6">
          <div className="grid grid-cols-2 lg:grid-cols-4 gap-4">
            <StatCardSkeleton />
            <StatCardSkeleton />
            <StatCardSkeleton />
            <StatCardSkeleton />
          </div>
          <div className="grid grid-cols-1 lg:grid-cols-2 gap-5">
            <SectionCardSkeleton rows={3} />
            <SectionCardSkeleton rows={3} />
          </div>
        </div>
      ) : (
        <div className="space-y-6">
          {error && (
            <AlertBanner
              variant="error"
              message={error}
              onDismiss={() => setError(null)}
            />
          )}

          {/* 4 KPI Summary Cards */}
          <div className="grid grid-cols-2 lg:grid-cols-4 gap-4">
            <StatCard
              label="Total Pengguna"
              value={totalUsers}
              suffix="akun"
              variant="green"
              icon={<Users size={20} weight="duotone" />}
            />
            <StatCard
              label="Slot Tersedia"
              value={totalTersedia}
              suffix={`/ ${totalKapasitas}`}
              variant="green"
              icon={<MapPin size={20} weight="duotone" />}
            />
            <StatCard
              label="Kendaraan Tercatat"
              value={totalVehicles}
              variant="green"
              suffix="unit"
              icon={<Car size={20} weight="duotone" />}
            />
            <StatCard
              label="Skema Tarif"
              variant="green"
              value={tarifs.length}
              suffix="kategori"
              icon={<Tag size={20} weight="duotone" />}
            />
          </div>

          {/* 5 Master Data Module Launchers */}
          <SectionCard
            title="Modul Administrasi"
            subtitle="Pilih modul pengelolaan master data dan audit sistem"
            icon={<SquaresFour size={22} weight="duotone" />}
          >
            <div className="grid grid-cols-1 sm:grid-cols-2 lg:grid-cols-3 gap-3.5">
              {ADMIN_MODULES.map((mod) => {
                const Icon = mod.icon;
                return (
                  <Link
                    key={mod.href}
                    href={mod.href}
                    className="group bg-[#F5F6F8] hover:bg-[#ECEFF3] rounded-2xl border border-slate-200/80 hover:border-slate-300/80 p-4 transition-colors flex items-center justify-between gap-3"
                  >
                    <div className="flex items-center gap-3.5 min-w-0">
                      <div
                        className={`w-11 h-11 rounded-2xl ${mod.tileClass} flex items-center justify-center shrink-0`}
                      >
                        <Icon size={22} weight="duotone" />
                      </div>
                      <div className="min-w-0">
                        <p className="font-bold text-sm text-[#101828] truncate">
                          {mod.label}
                        </p>
                        <p className="text-xs text-slate-500 line-clamp-1">
                          {mod.desc}
                        </p>
                      </div>
                    </div>
                    <ArrowRight
                      size={16}
                      weight="bold"
                      className="text-slate-400 group-hover:text-slate-600 group-hover:translate-x-0.5 transition shrink-0"
                    />
                  </Link>
                );
              })}
            </div>
          </SectionCard>

          {/* Bottom 2-Col Overview: Tarif & Area vs Recent Audit Logs */}
          <div className="grid grid-cols-1 lg:grid-cols-2 gap-5">
            <SectionCard
              title="Tarif & Kapasitas Blok"
              subtitle="Status ringkas tarif berlaku dan blok area"
              icon={<Tag size={20} weight="duotone" />}
              action={
                <Link
                  href="/admin/tarif"
                  className="text-xs font-bold text-[#00AA13] hover:text-[#00880D] inline-flex items-center gap-1"
                >
                  <span>Kelola</span>
                  <ArrowRight size={13} weight="bold" />
                </Link>
              }
            >
              <div className="space-y-4">
                <div className="grid grid-cols-3 gap-2.5">
                  {tarifs.map((t) => (
                    <div
                      key={t.id_tarif}
                      className="p-3 rounded-2xl bg-[#F5F6F8] border border-slate-200/70 flex flex-col items-center text-center gap-1.5"
                    >
                      <VehicleIcon jenis={t.jenis_kendaraan} size="sm" />
                      <span className="text-[10px] font-bold uppercase text-slate-500">
                        {t.jenis_kendaraan}
                      </span>
                      <span className="text-xs font-extrabold text-[#101828] tabular-nums">
                        Rp {t.tarif_per_jam.toLocaleString('id-ID')}
                      </span>
                    </div>
                  ))}
                </div>

                <div className="space-y-2.5 pt-1">
                  {areas.slice(0, 4).map((area) => {
                    const pct =
                      area.kapasitas > 0
                        ? Math.min(
                          100,
                          Math.round((area.terisi / area.kapasitas) * 100),
                        )
                        : 0;
                    return (
                      <div key={area.id_area} className="space-y-1">
                        <div className="flex items-center justify-between text-xs">
                          <span className="font-bold text-[#101828] truncate">
                            {area.nama_area}
                          </span>
                          <span className="text-slate-500 tabular-nums font-medium">
                            {area.tersedia}/{area.kapasitas} kosong
                          </span>
                        </div>
                        <div className="h-1.5 w-full rounded-full bg-slate-100 overflow-hidden">
                          <div
                            className={`h-full rounded-full ${area.tersedia <= 0
                              ? 'bg-red-500'
                              : pct >= 80
                                ? 'bg-amber-500'
                                : 'bg-[#00AA13]'
                              }`}
                            style={{ width: `${pct}%` }}
                          />
                        </div>
                      </div>
                    );
                  })}
                </div>
              </div>
            </SectionCard>

            <SectionCard
              title="Aktivitas Terbaru"
              subtitle="5 catatan log sistem paling baru"
              icon={<Scroll size={20} weight="duotone" />}
              action={
                <Link
                  href="/admin/log"
                  className="text-xs font-bold text-[#00AA13] hover:text-[#00880D] inline-flex items-center gap-1"
                >
                  <span>Semua Log</span>
                  <ArrowRight size={13} weight="bold" />
                </Link>
              }
            >
              {recentLogs.length === 0 ? (
                <p className="text-xs text-slate-500">
                  Belum ada catatan aktivitas terbaru.
                </p>
              ) : (
                <div className="space-y-2.5">
                  {recentLogs.map((log) => (
                    <div
                      key={log.id_log}
                      className="p-3 rounded-2xl bg-[#F5F6F8] border border-slate-200/70 space-y-1"
                    >
                      <div className="flex items-center justify-between gap-2">
                        <div className="inline-flex items-center gap-2 min-w-0">
                          <span className="font-bold text-xs text-[#101828] truncate">
                            {log.user.nama_lengkap}
                          </span>
                          <StatusBadge
                            label={log.user.role}
                            tone="slate"
                            uppercase
                          />
                        </div>
                        <span className="text-[10px] text-slate-400 tabular-nums shrink-0">
                          {new Date(log.waktu_aktivitas).toLocaleTimeString(
                            'id-ID',
                            { hour: '2-digit', minute: '2-digit' },
                          )}
                        </span>
                      </div>
                      <p className="text-xs text-slate-600 line-clamp-2">
                        {log.aktivitas}
                      </p>
                    </div>
                  ))}
                </div>
              )}
            </SectionCard>
          </div>
        </div>
      )}
    </ProtectedShell>
  );
}
