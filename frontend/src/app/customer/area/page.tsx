'use client';

import React, { useCallback, useEffect, useState } from 'react';
import Link from 'next/link';
import {
  ArrowRight,
  MapPin,
  Tag,
} from '@phosphor-icons/react';
import { ProtectedShell } from '@/components/protected-shell';
import {
  AreaGridSkeleton,
  InfoTooltip,
  SectionCard,
  SkeletonBlock,
  StatusBadge,
  VehicleIcon,
} from '@/components/ui';
import { apiFetch } from '@/lib/api';
import { formatAllowedTypesLabel } from '@/lib/area-rules';
import type { AreaParkir, Tarif } from '@/types/api';

export default function CustomerAreaTarifPage() {
  const [areas, setAreas] = useState<AreaParkir[]>([]);
  const [tarifs, setTarifs] = useState<Tarif[]>([]);
  const [loading, setLoading] = useState(true);

  const loadData = useCallback(async () => {
    try {
      const [areaList, tarifList] = await Promise.all([
        apiFetch<AreaParkir[]>('/area-parkir'),
        apiFetch<Tarif[]>('/tarif'),
      ]);
      setAreas(areaList);
      setTarifs(tarifList);
    } finally {
      setLoading(false);
    }
  }, []);

  useEffect(() => {
    void loadData();
  }, [loadData]);

  return (
    <ProtectedShell
      allowedRoles={['customer']}
      title="Area & Tarif Parkir"
      subtitle="Pantau ketersediaan slot real-time dan tarif per jam"
    >
      <div className="space-y-6">
        {/* Tarif Parkir Berlaku */}
        <SectionCard
          title="Tarif Parkir Berlaku"
          subtitle="Dihitung per jam (pembulatan ke atas saat keluar gerbang)"
          icon={<Tag size={22} weight="duotone" />}
        >
          <div className="grid grid-cols-3 gap-2 sm:gap-4">
            {loading && tarifs.length === 0
              ? Array.from({ length: 3 }, (_, idx) => (
                  <div
                    key={idx}
                    className="p-3 sm:p-4 rounded-2xl bg-[#F5F6F8] border border-slate-200/70 flex flex-col sm:flex-row items-center gap-2 sm:gap-3.5"
                  >
                    <SkeletonBlock className="w-9 h-9 sm:w-11 sm:h-11 rounded-xl sm:rounded-2xl shrink-0" />
                    <div className="space-y-1.5 flex-1 w-full flex flex-col items-center sm:items-start">
                      <SkeletonBlock className="h-3 w-12 sm:w-16 rounded-full" />
                      <SkeletonBlock className="h-4 sm:h-5 w-16 sm:w-28 rounded-lg" />
                    </div>
                  </div>
                ))
              : tarifs.map((t) => {
                const isLainnya = t.jenis_kendaraan === 'lainnya';
                return (
                  <div
                    key={t.id_tarif}
                    className="relative p-3 sm:p-4 rounded-2xl bg-[#F5F6F8] border border-slate-200/70 flex flex-col sm:flex-row items-center text-center sm:text-left gap-2 sm:gap-3.5"
                  >
                    {isLainnya && (
                      <InfoTooltip
                        title="Kategori Lainnya"
                        description="Kendaraan operasional seperti Bus, Truk, Kontainer, dan kendaraan besar sejenisnya."
                        ariaLabel="Informasi kategori Lainnya"
                        className="absolute top-2 right-2 sm:top-2.5 sm:right-2.5"
                      />
                    )}

                    <div className="w-11 h-11 rounded-2xl bg-white border border-slate-200/70 flex items-center justify-center shrink-0">
                      <VehicleIcon jenis={t.jenis_kendaraan} size="md" />
                    </div>
                    <div className={isLainnya ? 'sm:pr-6' : ''}>
                      <p className="text-[10px] sm:text-xs font-semibold uppercase tracking-wide text-slate-500">
                        {t.jenis_kendaraan}
                      </p>
                      <p className="text-sm sm:text-lg font-extrabold text-[#101828] tabular-nums leading-tight">
                        Rp {t.tarif_per_jam.toLocaleString('id-ID')}
                        <span className="block sm:inline text-[10px] sm:text-xs font-medium text-slate-500">
                          {' '}
                          / jam
                        </span>
                      </p>
                    </div>
                  </div>
                );
            })}
          </div>
        </SectionCard>

        {/* Daftar Blok Area Parkir */}
        <SectionCard
          title="Ketersediaan Blok Area"
          subtitle="Pilih blok yang masih tersedia untuk langsung booking"
          icon={<MapPin size={22} weight="duotone" />}
        >
          {loading ? (
            <AreaGridSkeleton count={4} />
          ) : (
            <div className="grid grid-cols-1 md:grid-cols-2 gap-4">
              {areas.map((area) => {
                const isFull = area.tersedia <= 0;
                const ratio =
                  area.kapasitas > 0
                    ? Math.min(
                        100,
                        Math.round((area.terisi / area.kapasitas) * 100),
                      )
                    : 100;

                return (
                  <div
                    key={area.id_area}
                    className="p-5 rounded-2xl border border-slate-200 bg-white space-y-4"
                  >
                    <div className="flex items-start justify-between gap-3">
                      <div className="min-w-0 space-y-1">
                        <h3 className="font-bold text-base text-[#101828] truncate">
                          {area.nama_area}
                        </h3>
                        <p className="text-xs text-slate-500 tabular-nums">
                          Terisi {area.terisi} dari {area.kapasitas} kapasitas
                        </p>
                      </div>
                      <div className="flex flex-col items-end gap-1 shrink-0">
                        <StatusBadge
                          label={
                            isFull ? 'Penuh' : `${area.tersedia} slot kosong`
                          }
                          tone={isFull ? 'red' : ratio >= 80 ? 'amber' : 'green'}
                        />
                        <StatusBadge
                          label={formatAllowedTypesLabel(area)}
                          tone="blue"
                        />
                      </div>
                    </div>

                    <div className="w-full h-2 rounded-full bg-slate-100 overflow-hidden">
                      <div
                        className={`h-full rounded-full ${
                          isFull
                            ? 'bg-red-500'
                            : ratio >= 80
                              ? 'bg-amber-500'
                              : 'bg-[#00AA13]'
                        }`}
                        style={{ width: `${ratio}%` }}
                      />
                    </div>

                    {!isFull && (
                      <Link
                        href={`/customer/booking?area=${area.id_area}`}
                        className="inline-flex items-center gap-1.5 px-4 py-2 rounded-full bg-[#E6F7E8] hover:bg-[#d5f0d9] text-[#00880D] text-xs font-bold transition"
                      >
                        <span>Booking Blok Ini</span>
                        <ArrowRight size={14} weight="bold" />
                      </Link>
                    )}
                  </div>
                );
              })}
            </div>
          )}
        </SectionCard>
      </div>
    </ProtectedShell>
  );
}

