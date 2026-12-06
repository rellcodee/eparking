'use client';

import React, { Suspense, useCallback, useEffect, useState } from 'react';
import Link from 'next/link';
import { useSearchParams } from 'next/navigation';
import { QRCodeSVG } from 'qrcode.react';
import {
  Car,
  Clock,
  MapPin,
  Plus,
  Ticket,
} from '@phosphor-icons/react';
import { ProtectedShell } from '@/components/protected-shell';
import { ETicketCard } from '@/components/customer/eticket-card';
import {
  AlertBanner,
  BookingPageSkeleton,
  BrandLoader,
  EmptyState,
  LoadingDots,
  PlateBadge,
  SectionCard,
  StatusBadge,
  VehicleIcon,
} from '@/components/ui';
import { useAuth } from '@/context/auth-context';
import { apiFetch } from '@/lib/api';
import {
  formatAllowedTypesLabel,
  isVehicleAllowedInArea,
} from '@/lib/area-rules';
import {
  clearActiveBookingCode,
  fetchAndValidateActiveBooking,
  saveActiveBookingCode,
} from '@/lib/booking-storage';
import type {
  ActiveBooking,
  AreaParkir,
  BookingResponse,
  Kendaraan,
  Tarif,
  Transaksi,
} from '@/types/api';

function BookingPageContent() {
  const { user } = useAuth();
  const searchParams = useSearchParams();
  const preselectedAreaId = searchParams.get('area') ?? '';

  const [vehicles, setVehicles] = useState<Kendaraan[]>([]);
  const [areas, setAreas] = useState<AreaParkir[]>([]);
  const [tarifs, setTarifs] = useState<Tarif[]>([]);
  const [activeParking, setActiveParking] = useState<Transaksi[]>([]);
  const [activeBooking, setActiveBooking] = useState<ActiveBooking | null>(
    null,
  );
  const [selectedVehicleId, setSelectedVehicleId] = useState('');
  const [selectedAreaId, setSelectedAreaId] = useState('');
  const [loading, setLoading] = useState(true);
  const [submitting, setSubmitting] = useState(false);
  const [error, setError] = useState<string | null>(null);
  const [nowMs, setNowMs] = useState<number>(0);

  const loadData = useCallback(async () => {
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

      const preselectedArea = preselectedAreaId
        ? areaList.find((a) => a.id_area === preselectedAreaId)
        : undefined;

      const initialVehicle =
        myVehicles.find((v) =>
          preselectedArea
            ? isVehicleAllowedInArea(preselectedArea, v.jenis_kendaraan)
            : true,
        ) ?? myVehicles[0];

      setSelectedVehicleId((prev) =>
        prev && myVehicles.some((v) => v.id_kendaraan === prev)
          ? prev
          : initialVehicle?.id_kendaraan ?? '',
      );

      setSelectedAreaId((prev) => {
        if (
          preselectedArea &&
          preselectedArea.tersedia > 0 &&
          isVehicleAllowedInArea(preselectedArea, initialVehicle?.jenis_kendaraan)
        ) {
          return preselectedArea.id_area;
        }
        const currentPrev = areaList.find((a) => a.id_area === prev);
        if (
          currentPrev &&
          currentPrev.tersedia > 0 &&
          isVehicleAllowedInArea(currentPrev, initialVehicle?.jenis_kendaraan)
        ) {
          return currentPrev.id_area;
        }
        return (
          areaList.find(
            (a) =>
              a.tersedia > 0 &&
              isVehicleAllowedInArea(a, initialVehicle?.jenis_kendaraan),
          )?.id_area ?? ''
        );
      });
    } finally {
      setLoading(false);
    }
  }, [user, preselectedAreaId]);

  useEffect(() => {
    void loadData();
    const initTimer = window.setTimeout(() => setNowMs(Date.now()), 0);
    const tickTimer = window.setInterval(() => setNowMs(Date.now()), 60000);
    return () => {
      window.clearTimeout(initTimer);
      window.clearInterval(tickTimer);
    };
  }, [loadData]);

  const selectedVehicle = vehicles.find(
    (v) => v.id_kendaraan === selectedVehicleId,
  );

  const handleSelectVehicle = (vehicle: Kendaraan) => {
    setSelectedVehicleId(vehicle.id_kendaraan);
    const currentArea = areas.find((a) => a.id_area === selectedAreaId);
    const currentValid =
      currentArea &&
      currentArea.tersedia > 0 &&
      isVehicleAllowedInArea(currentArea, vehicle.jenis_kendaraan);
    if (!currentValid) {
      const nextCompatible = areas.find(
        (a) =>
          a.tersedia > 0 &&
          isVehicleAllowedInArea(a, vehicle.jenis_kendaraan),
      );
      setSelectedAreaId(nextCompatible?.id_area ?? '');
    }
  };

  const handleCreateBooking = async (e: React.FormEvent) => {
    e.preventDefault();
    if (!user || !selectedVehicleId || !selectedAreaId) return;

    setError(null);
    setSubmitting(true);
    try {
      const res = await apiFetch<BookingResponse>('/booking', {
        method: 'POST',
        body: {
          id_kendaraan: selectedVehicleId,
          id_area: selectedAreaId,
        },
      });
      saveActiveBookingCode(user.id_user, res.data.kode_booking);
      setActiveBooking(res.data);
      await loadData();
    } catch (err) {
      setError(err instanceof Error ? err.message : 'Gagal membuat booking');
    } finally {
      setSubmitting(false);
    }
  };

  const handleCancelBooking = async (kodeBooking: string) => {
    if (!user) return;
    await apiFetch(`/booking/${kodeBooking}`, { method: 'DELETE' });
    clearActiveBookingCode(user.id_user);
    setActiveBooking(null);
    await loadData();
  };

  const handleBookingExpired = useCallback(() => {
    if (!user) return;
    clearActiveBookingCode(user.id_user);
    setActiveBooking(null);
    loadData();
  }, [user, loadData]);

  const estimateBill = (tx: Transaksi) => {
    const masukMs = new Date(tx.waktu_masuk).getTime();
    const diffMs = Math.max(0, (nowMs || masukMs) - masukMs);
    const jam = Math.max(1, Math.ceil(diffMs / (1000 * 60 * 60)));
    const tarif = tarifs.find(
      (t) => t.jenis_kendaraan === tx.kendaraan.jenis_kendaraan,
    );
    return { jam, total: jam * (tarif?.tarif_per_jam ?? 0) };
  };

  return (
    <ProtectedShell
      allowedRoles={['customer']}
      title="Booking Saya"
      subtitle="Tiket parkir aktif, QR E-Ticket & reservasi slot 30 menit"
    >
      <div className="max-w-3xl space-y-6">
        {/* QR Parkir Aktif (Dipindahkan dari Beranda agar Beranda bersih) */}
        {!loading && activeParking.length > 0 && (
          <section className="space-y-3">
            {activeParking.map((tx) => {
              const { jam, total } = estimateBill(tx);
              return (
                <div
                  key={tx.id_parkir}
                  className="bg-white rounded-3xl border border-slate-200/80 p-5 flex flex-col sm:flex-row sm:items-center justify-between gap-4 shadow-[0_2px_10px_rgba(16,24,40,0.03)]"
                >
                  <div className="flex items-center gap-4">
                    <div className="p-2 rounded-2xl border border-slate-200 bg-white shrink-0">
                      <QRCodeSVG value={tx.id_parkir} size={84} level="M" />
                    </div>
                    <div className="space-y-1.5">
                      <div className="flex flex-wrap items-center gap-2">
                        <StatusBadge label="Sedang Parkir" tone="green" dot />
                        <PlateBadge platNomor={tx.kendaraan.plat_nomor} />
                      </div>
                      <p className="text-xs font-medium text-slate-600 flex items-center gap-1.5">
                        <MapPin
                          size={15}
                          weight="duotone"
                          className="text-[#00AA13]"
                        />
                        <span>{tx.area_parkir.nama_area}</span>
                      </p>
                      <p className="text-xs text-slate-500 flex items-center gap-1.5">
                        <Clock size={14} weight="duotone" />
                        <span>
                          Masuk{' '}
                          {new Date(tx.waktu_masuk).toLocaleTimeString(
                            'id-ID',
                            { hour: '2-digit', minute: '2-digit' },
                          )}{' '}
                          · Estimasi {jam} jam
                        </span>
                      </p>
                    </div>
                  </div>

                  <div className="sm:text-right border-t sm:border-t-0 pt-3 sm:pt-0 border-slate-100">
                    <p className="text-xs font-medium text-slate-500">
                      Estimasi Bayar di Gerbang
                    </p>
                    <p className="text-xl font-extrabold text-[#101828] tabular-nums">
                      Rp {total.toLocaleString('id-ID')}
                    </p>
                    <p className="text-[11px] text-slate-400">
                      Tunjukkan QR ini saat keluar palang petugas
                    </p>
                  </div>
                </div>
              );
            })}
          </section>
        )}

        {loading ? (
          <BookingPageSkeleton />
        ) : activeBooking ? (
          <div className="space-y-4">
            <ETicketCard
              booking={activeBooking}
              onCancel={handleCancelBooking}
              onExpired={handleBookingExpired}
            />
            <AlertBanner
              variant="info"
              message="Kamu sudah memiliki 1 reservasi aktif. Selesaikan check-in di gerbang atau batalkan terlebih dahulu sebelum membuat booking baru."
            />
          </div>
        ) : vehicles.length === 0 ? (
          <SectionCard>
            <EmptyState
              icon={<Car size={28} weight="duotone" />}
              title="Garasi Kamu Masih Kosong"
              description="Tambahkan minimal satu kendaraan di Garasi Saya sebelum melakukan booking slot parkir."
              action={
                <Link
                  href="/customer/garasi"
                  className="inline-flex items-center gap-2 px-5 py-2.5 rounded-full bg-[#00AA13] hover:bg-[#00880D] text-white text-sm font-bold transition"
                >
                  <Plus size={16} weight="bold" />
                  <span>Tambah Kendaraan Sekarang</span>
                </Link>
              }
            />
          </SectionCard>
        ) : (
          <SectionCard
            title="Buat Reservasi Baru"
            subtitle="Gratis tanpa DP · Kuota area otomatis terkunci untukmu"
            icon={<Ticket size={22} weight="duotone" />}
            action={
              <StatusBadge label="Hold 30 Menit" tone="green" uppercase />
            }
          >
            {error && (
              <AlertBanner
                variant="error"
                message={error}
                onDismiss={() => setError(null)}
              />
            )}

            <form onSubmit={handleCreateBooking} className="space-y-6">
              {/* Step 1: Pilih Kendaraan */}
              <div className="space-y-2.5">
                <div className="flex items-center justify-between">
                  <label className="text-xs font-bold uppercase tracking-wider text-slate-500">
                    1. Pilih Kendaraan
                  </label>
                  <Link
                    href="/customer/garasi"
                    className="text-xs font-bold text-[#00AA13] hover:underline"
                  >
                    + Kelola Garasi
                  </Link>
                </div>

                <div className="grid grid-cols-1 sm:grid-cols-2 gap-3">
                  {vehicles.map((v) => {
                    const selected = selectedVehicleId === v.id_kendaraan;

                    return (
                      <button
                        key={v.id_kendaraan}
                        type="button"
                        onClick={() => handleSelectVehicle(v)}
                        className={`flex items-center gap-3.5 p-3.5 rounded-2xl border text-left transition cursor-pointer ${
                          selected
                            ? 'border-[#00AA13] bg-[#E6F7E8]/60 ring-2 ring-[#00AA13]/20'
                            : 'border-slate-200 bg-white hover:border-slate-300'
                        }`}
                      >
                        <div
                          className={`w-12 h-12 rounded-2xl flex items-center justify-center shrink-0 ${
                            selected
                              ? 'bg-white border border-[#00AA13]/30'
                              : 'bg-[#F5F6F8]'
                          }`}
                        >
                          <VehicleIcon jenis={v.jenis_kendaraan} size="lg" />
                        </div>
                        <div className="min-w-0 space-y-1">
                          <PlateBadge platNomor={v.plat_nomor} />
                          <p className="text-xs text-slate-500 capitalize truncate">
                            {v.jenis_kendaraan} · {v.warna}
                          </p>
                        </div>
                      </button>
                    );
                  })}
                </div>
              </div>

              {/* Step 2: Pilih Blok Area */}
              <div className="space-y-2.5">
                <label className="block text-xs font-bold uppercase tracking-wider text-slate-500">
                  2. Pilih Blok Area Parkir
                </label>

                {selectedVehicle &&
                  !areas.some(
                    (a) =>
                      a.tersedia > 0 &&
                      isVehicleAllowedInArea(a, selectedVehicle.jenis_kendaraan),
                  ) && (
                    <AlertBanner
                      variant="warning"
                      message={`Saat ini tidak ada blok parkir yang tersedia untuk kategori ${selectedVehicle.jenis_kendaraan}.`}
                    />
                  )}

                <div className="space-y-2.5">
                  {areas.map((area) => {
                    const isFull = area.tersedia <= 0;
                    const isAllowed = isVehicleAllowedInArea(
                      area,
                      selectedVehicle?.jenis_kendaraan,
                    );
                    const isDisabled = isFull || !isAllowed;
                    const selected = selectedAreaId === area.id_area && !isDisabled;
                    const allowedLabel = formatAllowedTypesLabel(area);
                    const ratio =
                      area.kapasitas > 0
                        ? Math.min(
                            100,
                            Math.round((area.terisi / area.kapasitas) * 100),
                          )
                        : 100;

                    return (
                      <button
                        key={area.id_area}
                        type="button"
                        disabled={isDisabled}
                        onClick={() => setSelectedAreaId(area.id_area)}
                        className={`w-full p-4 rounded-2xl border text-left transition ${
                          isDisabled
                            ? 'border-slate-200 bg-slate-50 opacity-60 cursor-not-allowed'
                            : selected
                              ? 'border-[#00AA13] bg-[#E6F7E8]/50 ring-2 ring-[#00AA13]/20 cursor-pointer'
                              : 'border-slate-200 bg-white hover:border-slate-300 cursor-pointer'
                        }`}
                      >
                        <div className="flex flex-wrap items-center justify-between gap-2 mb-2">
                          <div className="flex items-center gap-2 min-w-0">
                            <MapPin
                              size={18}
                              weight="duotone"
                              className={
                                selected ? 'text-[#00AA13]' : 'text-slate-400'
                              }
                            />
                            <span className="font-bold text-sm text-[#101828] truncate">
                              {area.nama_area}
                            </span>
                          </div>
                          <div className="flex items-center gap-1.5 shrink-0">
                            <StatusBadge label={allowedLabel} tone="blue" />
                            <StatusBadge
                              label={
                                !isAllowed
                                  ? 'Tidak Cocok'
                                  : isFull
                                    ? 'Penuh'
                                    : `${area.tersedia} / ${area.kapasitas} kosong`
                              }
                              tone={
                                !isAllowed
                                  ? 'slate'
                                  : isFull
                                    ? 'red'
                                    : ratio >= 80
                                      ? 'amber'
                                      : 'green'
                              }
                            />
                          </div>
                        </div>

                        <div className="w-full h-1.5 rounded-full bg-slate-100 overflow-hidden">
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
                      </button>
                    );
                  })}
                </div>
              </div>

              <button
                type="submit"
                disabled={submitting || !selectedVehicleId || !selectedAreaId}
                className="w-full py-3.5 px-6 rounded-full bg-[#00AA13] hover:bg-[#00880D] disabled:bg-slate-200 disabled:text-slate-400 text-white font-bold text-sm transition cursor-pointer disabled:cursor-not-allowed inline-flex items-center justify-center gap-2"
              >
                {submitting ? (
                  <>
                    <span>Memproses Reservasi</span>
                    <LoadingDots tone="white" />
                  </>
                ) : (
                  'Amankan Slot Gratis (30 Menit)'
                )}
              </button>
            </form>
          </SectionCard>
        )}
      </div>
    </ProtectedShell>
  );
}

export default function CustomerBookingPage() {
  return (
    <Suspense fallback={<BrandLoader fullScreen />}>
      <BookingPageContent />
    </Suspense>
  );
}

