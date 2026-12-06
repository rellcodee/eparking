'use client';

import React, { Suspense, useCallback, useEffect, useState } from 'react';
import { useSearchParams } from 'next/navigation';
import {
  Camera,
  Car,
  CheckCircle,
  Motorcycle,
  Printer,
  QrCode,
  SignIn,
  Ticket,
  Truck,
} from '@phosphor-icons/react';
import { ProtectedShell } from '@/components/protected-shell';
import { ThermalReceiptModal } from '@/components/petugas/thermal-receipt-modal';
import {
  AlertBanner,
  BrandLoader,
  EmptyState,
  LoadingDots,
  PlateBadge,
  QrScannerModal,
  SectionCard,
  StatusBadge,
} from '@/components/ui';
import { apiFetch } from '@/lib/api';
import {
  formatAllowedTypesLabel,
  isVehicleAllowedInArea,
} from '@/lib/area-rules';
import type {
  ActiveBooking,
  AreaParkir,
  JenisKendaraan,
  Transaksi,
} from '@/types/api';

type EntryMode = 'prebook' | 'goshow';

function GerbangMasukContent() {
  const searchParams = useSearchParams();
  const initialAreaParam = searchParams.get('area');

  const [entryMode, setEntryMode] = useState<EntryMode>(
    initialAreaParam ? 'goshow' : 'prebook',
  );
  const [areas, setAreas] = useState<AreaParkir[]>([]);

  // Pre-book Check-In state
  const [kodeBooking, setKodeBooking] = useState('');
  const [bookingPreview, setBookingPreview] = useState<ActiveBooking | null>(
    null,
  );
  const [checkingCode, setCheckingCode] = useState(false);

  // Go-Show Check-In state
  const [platNomor, setPlatNomor] = useState('');
  const [jenisKendaraan, setJenisKendaraan] = useState<JenisKendaraan>('mobil');
  const [warna, setWarna] = useState('');
  const [pemilik, setPemilik] = useState('Pengendara Umum');
  const [selectedAreaId, setSelectedAreaId] = useState('');

  const [submittingEntry, setSubmittingEntry] = useState(false);
  const [entryError, setEntryError] = useState<string | null>(null);
  const [refreshTrigger, setRefreshTrigger] = useState(0);

  // Daftar karcis yang baru terbit pada shift/sesi ini (untuk cetak ulang cepat)
  const [recentTickets, setRecentTickets] = useState<Transaksi[]>([]);
  const [receiptModal, setReceiptModal] = useState<Transaksi | null>(null);
  const [scannerOpen, setScannerOpen] = useState(false);

  const loadAreas = useCallback(async () => {
    try {
      const list = await apiFetch<AreaParkir[]>('/area-parkir');
      setAreas(list);
      setSelectedAreaId((prev) => {
        if (
          initialAreaParam &&
          list.some((a) => a.id_area === initialAreaParam && a.tersedia > 0)
        ) {
          return prev && list.some((a) => a.id_area === prev && a.tersedia > 0)
            ? prev
            : initialAreaParam;
        }
        return prev && list.some((a) => a.id_area === prev && a.tersedia > 0)
          ? prev
          : list.find((a) => a.tersedia > 0)?.id_area ?? list[0]?.id_area ?? '';
      });
    } catch {
      // Abaikan jika gagal memuat area
    }
  }, [initialAreaParam]);

  useEffect(() => {
    const timer = window.setTimeout(() => {
      void loadAreas();
    }, 0);
    return () => window.clearTimeout(timer);
  }, [loadAreas, refreshTrigger]);

  const handleSelectJenisKendaraan = (nextJenis: JenisKendaraan) => {
    setJenisKendaraan(nextJenis);
    if (areas.length === 0) return;
    const current = areas.find((a) => a.id_area === selectedAreaId);
    if (
      !current ||
      current.tersedia <= 0 ||
      !isVehicleAllowedInArea(current, nextJenis)
    ) {
      const firstCompatible = areas.find(
        (a) => a.tersedia > 0 && isVehicleAllowedInArea(a, nextJenis),
      );
      setSelectedAreaId(firstCompatible?.id_area ?? '');
    }
  };

  const handlePreviewBooking = async (overrideCode?: string) => {
    const clean = (overrideCode ?? kodeBooking).trim().toUpperCase();
    if (!clean) return;
    setEntryError(null);
    setCheckingCode(true);
    try {
      const data = await apiFetch<ActiveBooking>(`/booking/${clean}`);
      setBookingPreview(data);
    } catch (err) {
      setBookingPreview(null);
      setEntryError(
        err instanceof Error ? err.message : 'Kode booking tidak ditemukan',
      );
    } finally {
      setCheckingCode(false);
    }
  };

  const handleCheckInBooking = async (e: React.FormEvent) => {
    e.preventDefault();
    const clean = kodeBooking.trim().toUpperCase();
    if (!clean) return;

    setEntryError(null);
    setSubmittingEntry(true);
    try {
      const res = await apiFetch<{ message: string; data: Transaksi }>(
        '/transaksi/checkin-booking',
        {
          method: 'POST',
          body: { kode_booking: clean },
        },
      );
      setKodeBooking('');
      setBookingPreview(null);
      setRefreshTrigger((n) => n + 1);
      setRecentTickets((prev) => [res.data, ...prev].slice(0, 6));
      setReceiptModal(res.data);
    } catch (err) {
      setEntryError(
        err instanceof Error ? err.message : 'Gagal check-in booking',
      );
    } finally {
      setSubmittingEntry(false);
    }
  };

  const handleCheckInGoShow = async (e: React.FormEvent) => {
    e.preventDefault();
    if (!selectedAreaId) return;

    setEntryError(null);
    setSubmittingEntry(true);
    try {
      const res = await apiFetch<{ message: string; data: Transaksi }>(
        '/transaksi/checkin-goshow',
        {
          method: 'POST',
          body: {
            plat_nomor: platNomor,
            jenis_kendaraan: jenisKendaraan,
            warna,
            pemilik,
            id_area: selectedAreaId,
          },
        },
      );
      setPlatNomor('');
      setWarna('');
      setPemilik('Pengendara Umum');
      setRefreshTrigger((n) => n + 1);
      setRecentTickets((prev) => [res.data, ...prev].slice(0, 6));
      setReceiptModal(res.data);
    } catch (err) {
      setEntryError(
        err instanceof Error ? err.message : 'Gagal check-in Go-Show',
      );
    } finally {
      setSubmittingEntry(false);
    }
  };

  return (
    <ProtectedShell
      allowedRoles={['petugas', 'admin']}
      title="Gerbang Masuk (Check-In)"
      subtitle="Input masuk kendaraan Pre-Book QR & Go-Show dan terbitkan karcis"
    >
      <div className="space-y-6 print:hidden">


        <div className="grid grid-cols-1 lg:grid-cols-12 gap-6 items-start">
          {/* Left: Form Check-In Gerbang Masuk */}
          <div className="lg:col-span-7">
            <SectionCard
              title="Terminal Gerbang Masuk"
              subtitle="Pilih metode masuk: scan kode booking customer atau input manual Go-Show"
              icon={<SignIn size={22} weight="duotone" />}
            >
              {/* Mode Switcher */}
              <div className="grid grid-cols-2 gap-2 p-1.5 rounded-2xl bg-[#F5F6F8] border border-slate-200">
                <button
                  type="button"
                  onClick={() => {
                    setEntryError(null);
                    setEntryMode('prebook');
                  }}
                  className={`py-2.5 px-3 rounded-xl text-xs sm:text-sm font-bold transition cursor-pointer ${entryMode === 'prebook'
                      ? 'bg-white text-[#00880D] shadow-xs border border-slate-200'
                      : 'text-slate-500 hover:text-slate-700'
                    }`}
                >
                  Scan / Kode Booking QR
                </button>
                <button
                  type="button"
                  onClick={() => {
                    setEntryError(null);
                    setEntryMode('goshow');
                  }}
                  className={`py-2.5 px-3 rounded-xl text-xs sm:text-sm font-bold transition cursor-pointer ${entryMode === 'goshow'
                      ? 'bg-white text-[#00880D] shadow-xs border border-slate-200'
                      : 'text-slate-500 hover:text-slate-700'
                    }`}
                >
                  Drive-In Manual (Go-Show)
                </button>
              </div>

              {entryError && (
                <AlertBanner
                  variant="error"
                  message={entryError}
                  onDismiss={() => setEntryError(null)}
                />
              )}

              {entryMode === 'prebook' ? (
                <form onSubmit={handleCheckInBooking} className="space-y-4">
                  <div>
                    <label className="block text-xs font-bold uppercase tracking-wide text-slate-600 mb-1.5">
                      Kode Booking Customer
                    </label>
                    <div className="flex flex-wrap sm:flex-nowrap gap-2">
                      <div className="relative flex-1 min-w-[180px]">
                        <QrCode
                          size={18}
                          weight="duotone"
                          className="text-slate-400 absolute left-3.5 top-3"
                        />
                        <input
                          type="text"
                          required
                          value={kodeBooking}
                          onChange={(e) =>
                            setKodeBooking(e.target.value.toUpperCase())
                          }
                          placeholder="BKG-XXXXXX"
                          className="w-full pl-10 pr-3.5 py-2.5 rounded-2xl border border-slate-200 bg-[#F5F6F8] focus:bg-white font-mono uppercase text-sm focus:ring-2 focus:ring-[#00AA13]/20 focus:border-[#00AA13] outline-none"
                        />
                      </div>
                      <button
                        type="button"
                        onClick={() => setScannerOpen(true)}
                        title="Scan QR Booking dengan kamera"
                        className="px-4 py-2.5 rounded-full bg-[#E6F7E8] hover:bg-[#d4f2d8] text-[#00880D] text-xs sm:text-sm font-bold transition cursor-pointer inline-flex items-center gap-1.5 shrink-0"
                      >
                        <Camera size={17} weight="bold" />
                        <span>Scan</span>
                      </button>
                      <button
                        type="button"
                        disabled={checkingCode || !kodeBooking.trim()}
                        onClick={() => handlePreviewBooking()}
                        className="px-5 py-2.5 rounded-full bg-slate-100 hover:bg-slate-200 disabled:opacity-50 text-slate-700 text-xs sm:text-sm font-bold transition cursor-pointer inline-flex items-center gap-1.5 shrink-0"
                      >
                        {checkingCode ? <LoadingDots tone="slate" /> : 'Verifikasi'}
                      </button>
                    </div>
                  </div>

                  {bookingPreview && (
                    <div className="p-4 rounded-2xl bg-[#E6F7E8] border border-[#00AA13]/30 space-y-2 text-xs">
                      <div className="flex items-center justify-between gap-2">
                        <span className="inline-flex items-center gap-1.5 font-bold text-[#00880D]">
                          <CheckCircle size={16} weight="fill" />
                          <span>Booking Valid & Siap Masuk</span>
                        </span>
                        <StatusBadge
                          label={bookingPreview.jenis_kendaraan}
                          tone="green"
                          uppercase
                        />
                      </div>
                      <div className="flex flex-wrap items-center gap-2 text-slate-700">
                        <PlateBadge platNomor={bookingPreview.plat_nomor} />
                        <span>·</span>
                        <span className="font-semibold">
                          {bookingPreview.nama_area}
                        </span>
                      </div>
                    </div>
                  )}

                  <button
                    type="submit"
                    disabled={submittingEntry || !kodeBooking.trim()}
                    className="w-full py-3.5 px-6 rounded-full bg-[#00AA13] hover:bg-[#008E10] disabled:bg-slate-200 disabled:text-slate-400 text-white font-bold text-sm transition cursor-pointer inline-flex items-center justify-center gap-2"
                  >
                    {submittingEntry ? (
                      <>
                        <span>Memproses Check-In</span>
                        <LoadingDots tone="white" />
                      </>
                    ) : (
                      'Check-In & Terbitkan Karcis Masuk'
                    )}
                  </button>
                </form>
              ) : (
                <form onSubmit={handleCheckInGoShow} className="space-y-4">
                  <div className="grid grid-cols-1 sm:grid-cols-2 gap-4">
                    <div>
                      <label className="block text-xs font-bold uppercase tracking-wide text-slate-600 mb-1.5">
                        Plat Nomor
                      </label>
                      <input
                        type="text"
                        required
                        value={platNomor}
                        onChange={(e) =>
                          setPlatNomor(e.target.value.toUpperCase())
                        }
                        placeholder="B 4455 GSW"
                        className="w-full px-4 py-2.5 rounded-2xl border border-slate-200 bg-[#F5F6F8] focus:bg-white font-mono uppercase text-sm focus:ring-2 focus:ring-[#00AA13]/20 focus:border-[#00AA13] outline-none"
                      />
                    </div>
                    <div>
                      <label className="block text-xs font-bold uppercase tracking-wide text-slate-600 mb-1.5">
                        Warna Kendaraan
                      </label>
                      <input
                        type="text"
                        required
                        value={warna}
                        onChange={(e) => setWarna(e.target.value)}
                        placeholder="Merah / Hitam"
                        className="w-full px-4 py-2.5 rounded-2xl border border-slate-200 bg-[#F5F6F8] focus:bg-white text-sm focus:ring-2 focus:ring-[#00AA13]/20 focus:border-[#00AA13] outline-none"
                      />
                    </div>
                  </div>

                  <div>
                    <label className="block text-xs font-bold uppercase tracking-wide text-slate-600 mb-1.5">
                      Jenis Kendaraan
                    </label>
                    <div className="grid grid-cols-3 gap-2.5">
                      {[
                        { value: 'mobil' as const, label: 'Mobil', icon: Car },
                        {
                          value: 'motor' as const,
                          label: 'Motor',
                          icon: Motorcycle,
                        },
                        {
                          value: 'lainnya' as const,
                          label: 'Lainnya',
                          icon: Truck,
                        },
                      ].map((opt) => {
                        const Icon = opt.icon;
                        const active = jenisKendaraan === opt.value;
                        return (
                          <button
                            key={opt.value}
                            type="button"
                            onClick={() => handleSelectJenisKendaraan(opt.value)}
                            className={`flex items-center justify-center gap-2 py-2.5 rounded-2xl text-xs font-bold border transition cursor-pointer ${active
                                ? 'bg-[#00AA13] text-white border-[#00AA13]'
                                : 'bg-white text-slate-600 border-slate-200 hover:border-slate-300'
                              }`}
                          >
                            <Icon
                              size={18}
                              weight={active ? 'fill' : 'duotone'}
                            />
                            <span>{opt.label}</span>
                          </button>
                        );
                      })}
                    </div>
                  </div>

                  <div className="grid grid-cols-1 sm:grid-cols-2 gap-4">
                    <div>
                      <label className="block text-xs font-bold uppercase tracking-wide text-slate-600 mb-1.5">
                        Nama Pengemudi / Pemilik
                      </label>
                      <input
                        type="text"
                        required
                        value={pemilik}
                        onChange={(e) => setPemilik(e.target.value)}
                        className="w-full px-4 py-2.5 rounded-2xl border border-slate-200 bg-[#F5F6F8] focus:bg-white text-sm focus:ring-2 focus:ring-[#00AA13]/20 focus:border-[#00AA13] outline-none"
                      />
                    </div>

                    <div>
                      <label className="block text-xs font-bold uppercase tracking-wide text-slate-600 mb-1.5">
                        Blok Area Parkir
                      </label>
                      <select
                        required
                        value={selectedAreaId}
                        onChange={(e) => setSelectedAreaId(e.target.value)}
                        className="w-full px-4 py-2.5 rounded-2xl border border-slate-200 bg-[#F5F6F8] focus:bg-white text-sm focus:ring-2 focus:ring-[#00AA13]/20 focus:border-[#00AA13] outline-none"
                      >
                        <option value="" disabled>
                          Pilih blok area yang sesuai...
                        </option>
                        {areas.map((a) => {
                          const allowed = isVehicleAllowedInArea(
                            a,
                            jenisKendaraan,
                          );
                          return (
                            <option
                              key={a.id_area}
                              value={a.id_area}
                              disabled={a.tersedia <= 0 || !allowed}
                            >
                              {a.nama_area} · {formatAllowedTypesLabel(a)} (
                              {!allowed
                                ? 'Tidak sesuai jenis'
                                : `${a.tersedia} kosong`}
                              )
                            </option>
                          );
                        })}
                      </select>
                    </div>
                  </div>

                  <button
                    type="submit"
                    disabled={submittingEntry || !selectedAreaId}
                    className="w-full py-3.5 px-6 rounded-full bg-[#00AA13] hover:bg-[#008E10] disabled:bg-slate-200 disabled:text-slate-400 text-white font-bold text-sm transition cursor-pointer inline-flex items-center justify-center gap-2"
                  >
                    {submittingEntry ? (
                      <>
                        <span>Menerbitkan Karcis</span>
                        <LoadingDots tone="white" />
                      </>
                    ) : (
                      'Input Masuk & Terbitkan Karcis'
                    )}
                  </button>
                </form>
              )}
            </SectionCard>
          </div>

          {/* Right: Karcis Baru Terbit Sesi Ini */}
          <div className="lg:col-span-5">
            <SectionCard
              title="Karcis Terbit Sesi Ini"
              subtitle="Cetak ulang cepat jika printer thermal bermasalah"
              icon={<Ticket size={22} weight="duotone" />}
            >
              {recentTickets.length === 0 ? (
                <EmptyState
                  icon={<Ticket size={26} weight="duotone" />}
                  title="Belum ada check-in"
                  description="Karcis kendaraan yang baru Anda terbitkan pada sesi ini akan muncul di sini."
                />
              ) : (
                <div className="space-y-2.5">
                  {recentTickets.map((tx) => (
                    <div
                      key={tx.id_parkir}
                      className="flex items-center justify-between gap-3 p-3.5 rounded-2xl bg-[#F5F6F8] border border-slate-200/80"
                    >
                      <div className="space-y-1 min-w-0">
                        <div className="flex items-center gap-2">
                          <PlateBadge platNomor={tx.kendaraan.plat_nomor} />
                          <StatusBadge
                            label={tx.kendaraan.jenis_kendaraan}
                            tone="slate"
                            uppercase
                          />
                        </div>
                        <p className="text-xs text-slate-500 truncate">
                          {tx.area_parkir.nama_area} ·{' '}
                          {new Date(tx.waktu_masuk).toLocaleTimeString(
                            'id-ID',
                            {
                              hour: '2-digit',
                              minute: '2-digit',
                            },
                          )}
                        </p>
                      </div>

                      <button
                        type="button"
                        onClick={() => setReceiptModal(tx)}
                        className="inline-flex items-center gap-1.5 px-3.5 py-2 rounded-full bg-white border border-slate-200 hover:border-[#00AA13] text-xs font-bold text-slate-700 hover:text-[#00880D] transition cursor-pointer shrink-0"
                      >
                        <Printer size={14} weight="bold" />
                        <span>Cetak</span>
                      </button>
                    </div>
                  ))}
                </div>
              )}
            </SectionCard>
          </div>
        </div>
      </div>

      {/* Thermal Receipt Modal (Masuk) */}
      {receiptModal && (
        <ThermalReceiptModal
          transaksi={receiptModal}
          mode="masuk"
          onClose={() => setReceiptModal(null)}
        />
      )}

      {/* Camera QR / Barcode Scanner Modal */}
      <QrScannerModal
        open={scannerOpen}
        title="Scan QR E-Ticket Booking"
        subtitle="Arahkan kamera ke QR Code pada HP pengendara"
        onScan={(decoded) => {
          const clean = decoded.trim().toUpperCase();
          setKodeBooking(clean);
          handlePreviewBooking(clean);
        }}
        onClose={() => setScannerOpen(false)}
      />
    </ProtectedShell>
  );
}

export default function PetugasGerbangMasukPage() {
  return (
    <Suspense fallback={<BrandLoader fullScreen />}>
      <GerbangMasukContent />
    </Suspense>
  );
}
