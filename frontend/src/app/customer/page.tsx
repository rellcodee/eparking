'use client';

import React, { useCallback, useEffect, useState } from 'react';
import Link from 'next/link';
import {
  ArrowRight,
  Car,
  LockSimple,
  MapPin,
  Ticket,
} from '@phosphor-icons/react';
import { ProtectedShell } from '@/components/protected-shell';
import {
  CustomerHomeSkeleton,
  HeroCarousel,
  type HeroCarouselSlide,
  SectionCard,
  StatusBadge,
} from '@/components/ui';
import { useAuth } from '@/context/auth-context';
import { apiFetch } from '@/lib/api';
import { formatAllowedTypesLabel } from '@/lib/area-rules';
import { fetchAndValidateActiveBooking } from '@/lib/booking-storage';
import type {
  ActiveBooking,
  AreaParkir,
  Kendaraan,
  Tarif,
  Transaksi,
} from '@/types/api';

const HERO_SLIDES: HeroCarouselSlide[] = [
  {
    id: 'free-booking',
    imageSrc: '/carousel/first.webp',
    alt: 'Gratis Booking Slot Parkir eParking dengan masa tahan 30 menit',
    href: '/customer/booking',
  },
  {
    id: 'pesan-tanpa-ribet',
    imageSrc: '/carousel/second.webp',
    alt: 'Pesan Slot Tanpa Ribet dari HP sebelum tiba di area parkir',
    href: '/customer/booking',
  },
  {
    id: 'reserve-your-spot',
    imageSrc: '/carousel/third.webp',
    alt: 'Reservasi Slot Parkir ITC Depok City tanpa antre',
    href: '/customer/booking',
  },
];

export default function CustomerHomePage() {
  const { user } = useAuth();
  const [vehicles, setVehicles] = useState<Kendaraan[]>([]);
  const [areas, setAreas] = useState<AreaParkir[]>([]);
  const [tarifs, setTarifs] = useState<Tarif[]>([]);
  const [activeParking, setActiveParking] = useState<Transaksi[]>([]);
  const [activeBooking, setActiveBooking] = useState<ActiveBooking | null>(
    null,
  );
  const [loading, setLoading] = useState(true);
  const [nowMs, setNowMs] = useState<number>(0);

  const loadOverview = useCallback(async () => {
    if (!user) return;
    try {
      const [myVehicles, areaList, tarifList, myActiveTx, validBooking] =
        await Promise.all([
          apiFetch<Kendaraan[]>('/kendaraan/my'),
          apiFetch<AreaParkir[]>('/area-parkir'),
          apiFetch<Tarif[]>('/tarif'),
          apiFetch<Transaksi[]>('/transaksi/my-active'),
          fetchAndValidateActiveBooking(user.id_user),
        ]);

      setVehicles(myVehicles);
      setAreas(areaList);
      setTarifs(tarifList);
      setActiveParking(myActiveTx);
      setActiveBooking(validBooking);
    } finally {
      setLoading(false);
    }
  }, [user]);

  useEffect(() => {
    void loadOverview();
    const initTimer = window.setTimeout(() => setNowMs(Date.now()), 0);
    const tickTimer = window.setInterval(() => setNowMs(Date.now()), 60000);
    return () => {
      window.clearTimeout(initTimer);
      window.clearInterval(tickTimer);
    };
  }, [loadOverview]);

  const estimateBill = (tx: Transaksi) => {
    const masukMs = new Date(tx.waktu_masuk).getTime();
    const diffMs = Math.max(0, (nowMs || masukMs) - masukMs);
    const jam = Math.max(1, Math.ceil(diffMs / (1000 * 60 * 60)));
    const tarif = tarifs.find(
      (t) => t.jenis_kendaraan === tx.kendaraan.jenis_kendaraan,
    );
    return { jam, total: jam * (tarif?.tarif_per_jam ?? 0) };
  };

  const totalTersedia = areas.reduce((sum, a) => sum + a.tersedia, 0);
  const primaryActiveTx = activeParking[0];
  const hasActivePass = Boolean(activeBooking || primaryActiveTx);

  const stripTitle = activeBooking
    ? `E-Ticket Aktif · ${activeBooking.plat_nomor}`
    : primaryActiveTx
      ? `Sedang Parkir · ${primaryActiveTx.kendaraan.plat_nomor}`
      : 'Belum ada booking aktif';

  const stripSubtitle = activeBooking
    ? `${activeBooking.nama_area} · Tap untuk lihat QR & timer`
    : primaryActiveTx
      ? `${primaryActiveTx.area_parkir.nama_area} · Est. Rp ${estimateBill(primaryActiveTx).total.toLocaleString('id-ID')}`
      : 'Amankan slot parkir gratis sebelum berangkat';

  const stripCta = activeBooking
    ? 'Lihat E-Ticket'
    : primaryActiveTx
      ? 'Lihat QR'
      : 'Booking';

  const launcherItems = [
    {
      href: '/customer/booking',
      label: 'Booking Saya',
      sub: activeBooking
        ? '1 tiket aktif'
        : primaryActiveTx
          ? '1 parkir aktif'
          : 'Hold gratis 30 menit',
      icon: Ticket,
      tileClass: 'bg-[#E6F7E8] text-[#00AA13]',
    },
    {
      href: '/customer/garasi',
      label: 'Garasi Saya',
      sub: `${vehicles.length} kendaraan tersimpan`,
      icon: Car,
      tileClass: 'bg-[#E0F4F8] text-[#0081A0]',
    },
    {
      href: '/customer/area',
      label: 'Area & Tarif',
      sub: `${totalTersedia} slot kosong saat ini`,
      icon: MapPin,
      tileClass: 'bg-amber-50 text-amber-600',
    },
  ];

  return (
    <ProtectedShell
      allowedRoles={['customer']}
      title=""
      subtitle=""
    >
      {loading ? (
        <CustomerHomeSkeleton />
      ) : (
        <div className="space-y-4 sm:space-y-5">
          {/* Editorial Greeting Header */}
          <div className="space-y-0.5">
            <p className="text-xs sm:text-sm font-medium text-slate-500 truncate">
              Halo, {user?.nama_lengkap}! 👋
            </p>
            <h2 className="text-xl sm:text-2xl font-extrabold tracking-tight text-[#101828] leading-snug">
              Parkir Cepat. Tanpa Antre.
            </h2>
          </div>

          {/* Locked Active Location Pill Bar (ITC Depok City Only) */}
          <div
            aria-label="Lokasi parkir aktif terkunci di ITC Depok City"
            className="flex items-center justify-between gap-2.5 rounded-full bg-white border border-slate-200/90 pl-3.5 pr-2 py-2 shadow-[0_2px_10px_rgba(16,24,40,0.03)]"
          >
            <div className="flex items-center gap-2.5 min-w-0 flex-1">
              <div className="w-7 h-7 rounded-full bg-[#E6F7E8] text-[#00AA13] flex items-center justify-center shrink-0">
                <MapPin size={16} weight="fill" />
              </div>
              <input
                type="text"
                readOnly
                aria-readonly="true"
                value="ITC Depok City · Jl. Margonda Raya"
                className="w-full bg-transparent text-xs sm:text-sm font-bold text-[#101828] truncate outline-none cursor-default select-none"
              />
            </div>

            <span className="inline-flex items-center gap-1 px-3 py-1 rounded-full bg-[#F5F6F8] border border-slate-200 text-[11px] font-bold text-slate-600 shrink-0">
              <LockSimple size={12} weight="bold" className="text-[#00AA13]" />
              <span>Lokasi Tetap</span>
            </span>
          </div>

          {/* Mobile: Stacked Full-Width | Desktop: 7:5 Bento Split (Zero Crop 2752x1536) */}
          <div className="grid grid-cols-1 lg:grid-cols-12 gap-4 lg:gap-5 items-stretch">
            <div className="lg:col-span-7">
              <HeroCarousel slides={HERO_SLIDES} autoPlayMs={4500} />
            </div>

            <div className="lg:col-span-5 flex flex-col justify-between gap-3 sm:gap-4 lg:gap-3">
              {/* Gojek-Style Slim Trigger Strip (Hijau Light: Mengajak saat idle, Mengingatkan saat aktif) */}
              <Link
                href="/customer/booking"
                className={`group block w-full rounded-2xl px-4 py-3 sm:px-5 sm:py-3.5 lg:px-4 lg:py-3 transition ${hasActivePass
                  ? 'bg-[#D7F4DB] hover:bg-[#CBEFD0] border-2 border-[#00AA13] shadow-[0_4px_14px_rgba(0,170,19,0.12)]'
                  : 'bg-[#E6F7E8] hover:bg-[#DCF3DF] border border-[#00AA13]/30 hover:border-[#00AA13] shadow-[0_2px_10px_rgba(0,170,19,0.06)]'
                  }`}
              >
                <div className="flex items-center justify-between gap-3">
                  <div className="flex items-center gap-3 min-w-0">
                    <div
                      className={`w-10 h-10 rounded-xl flex items-center justify-center shrink-0 transition ${hasActivePass
                        ? 'bg-[#00AA13] text-white shadow-xs'
                        : 'bg-white text-[#00AA13] shadow-xs'
                        }`}
                    >
                      <Ticket size={20} weight={hasActivePass ? 'fill' : 'duotone'} />
                    </div>
                    <div className="min-w-0">
                      <div className="flex items-center gap-2">
                        <p className="font-extrabold text-xs sm:text-sm text-[#005A09] truncate">
                          {stripTitle}
                        </p>
                        {hasActivePass && (
                          <span className="relative flex h-2.5 w-2.5 shrink-0">
                            <span className="animate-ping absolute inline-flex h-full w-full rounded-full bg-[#00AA13] opacity-75" />
                            <span className="relative inline-flex rounded-full h-2.5 w-2.5 bg-[#00AA13]" />
                          </span>
                        )}
                      </div>
                      <p className="text-[11px] sm:text-xs font-medium text-[#007A0C] truncate">
                        {stripSubtitle}
                      </p>
                    </div>
                  </div>

                  <span className="inline-flex items-center gap-1 px-3.5 py-1.5 rounded-full bg-[#00AA13] group-hover:bg-[#00880D] text-white text-[11px] sm:text-xs font-bold transition shadow-xs shrink-0">
                    <span>{stripCta}</span>
                    <ArrowRight size={13} weight="bold" />
                  </span>
                </div>
              </Link>

              {/* Service Launchers: 3-col Grid on Mobile, 3 Compact Rows on Desktop */}
              <section className="grid grid-cols-3 lg:grid-cols-1 gap-2.5 sm:gap-4 lg:gap-2.5 flex-1">
                {launcherItems.map((item) => {
                  const Icon = item.icon;
                  return (
                    <Link
                      key={item.href}
                      href={item.href}
                      className="group bg-white hover:bg-[#ECEFF3] active:bg-[#E4E8EE] rounded-2xl border border-slate-200/80 hover:border-slate-300/80 p-3.5 sm:p-4 lg:px-4 lg:py-2.5 transition-colors shadow-[0_2px_10px_rgba(16,24,40,0.03)] flex flex-col sm:flex-row items-center justify-between gap-2 sm:gap-3 text-center sm:text-left"
                    >
                      <div className="flex flex-col sm:flex-row items-center gap-2 sm:gap-3 min-w-0">
                        <div
                          className={`w-11 h-11 lg:w-10 lg:h-10 rounded-2xl lg:rounded-xl ${item.tileClass} flex items-center justify-center shrink-0`}
                        >
                          <Icon size={22} weight="duotone" />
                        </div>
                        <div className="min-w-0">
                          <p className="font-bold text-xs sm:text-sm text-[#101828] leading-tight truncate">
                            {item.label}
                          </p>
                          <p className="hidden sm:block text-xs text-slate-500 mt-0.5 truncate">
                            {item.sub}
                          </p>
                        </div>
                      </div>
                      <ArrowRight
                        size={16}
                        weight="bold"
                        className="hidden sm:block text-slate-400 group-hover:text-slate-600 group-hover:translate-x-0.5 transition shrink-0"
                      />
                    </Link>
                  );
                })}
              </section>
            </div>
          </div>

          {/* Compact Live Area Preview */}
          <SectionCard
            title="Ketersediaan Lahan ITC Depok"
            subtitle="Pantau kepadatan tiap blok area secara langsung"
            icon={<MapPin size={20} weight="duotone" />}
            action={
              <Link
                href="/customer/area"
                className="text-xs font-bold text-[#00AA13] hover:text-[#00880D] inline-flex items-center gap-1"
              >
                <span>Lihat Semua & Tarif</span>
                <ArrowRight size={14} weight="bold" />
              </Link>
            }
          >
            {areas.length === 0 ? (
              <p className="text-xs text-slate-500">
                Belum ada area parkir terdaftar.
              </p>
            ) : (
              <div className="grid grid-cols-1 md:grid-cols-2 gap-3.5">
                {areas.slice(0, 4).map((area) => {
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
                      className="p-4 rounded-2xl bg-[#F5F6F8] border border-slate-200/70 space-y-2.5"
                    >
                      <div className="flex items-center justify-between gap-2">
                        <span className="font-bold text-sm text-[#101828] truncate">
                          {area.nama_area}
                        </span>
                        <div className="flex items-center gap-1.5 shrink-0">
                          <StatusBadge
                            label={formatAllowedTypesLabel(area)}
                            tone="blue"
                          />
                          <StatusBadge
                            label={
                              isFull
                                ? 'Penuh'
                                : `${area.tersedia} / ${area.kapasitas} kosong`
                            }
                            tone={isFull ? 'red' : ratio >= 80 ? 'amber' : 'green'}
                          />
                        </div>
                      </div>
                      <div className="w-full h-1.5 rounded-full bg-slate-200 overflow-hidden">
                        <div
                          className={`h-full rounded-full ${isFull
                            ? 'bg-red-500'
                            : ratio >= 80
                              ? 'bg-amber-500'
                              : 'bg-[#00AA13]'
                            }`}
                          style={{ width: `${ratio}%` }}
                        />
                      </div>
                    </div>
                  );
                })}
              </div>
            )}
          </SectionCard>
        </div>
      )}
    </ProtectedShell>
  );
}
