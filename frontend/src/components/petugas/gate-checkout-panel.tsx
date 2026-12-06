'use client';

import React, { useCallback, useEffect, useState } from 'react';
import Link from 'next/link';
import { QRCodeSVG } from 'qrcode.react';
import {
  ArrowSquareOut,
  Camera,
  Car,
  Check,
  Clock,
  Copy,
  MagnifyingGlass,
  Money,
  Monitor,
  QrCode,
  Receipt,
  Scan,
} from '@phosphor-icons/react';
import {
  AlertBanner,
  EmptyState,
  ListRowSkeleton,
  LoadingDots,
  PaginationBar,
  PlateBadge,
  QrScannerModal,
  SectionCard,
  SectionCardSkeleton,
  StatusBadge,
} from '@/components/ui';
import { apiFetch } from '@/lib/api';
import type {
  PaginatedResponse,
  PaymentPreview,
  PaymentStatusResponse,
  QrisChargeResponse,
  Transaksi,
} from '@/types/api';

interface GateCheckoutPanelProps {
  refreshTrigger: number;
  onCheckoutSuccess: (tx: Transaksi, metode: string) => void;
}

export function GateCheckoutPanel({
  refreshTrigger,
  onCheckoutSuccess,
}: GateCheckoutPanelProps) {
  const [activeList, setActiveList] = useState<Transaksi[]>([]);
  const [page, setPage] = useState(1);
  const [totalPages, setTotalPages] = useState(1);
  const [totalActive, setTotalActive] = useState(0);
  const [searchPlat, setSearchPlat] = useState('');
  const [loadingList, setLoadingList] = useState(false);

  const [scanInput, setScanInput] = useState('');
  const [scannerOpen, setScannerOpen] = useState(false);
  const [preview, setPreview] = useState<PaymentPreview | null>(null);
  const [loadingPreview, setLoadingPreview] = useState(false);
  const [checkoutError, setCheckoutError] = useState<string | null>(null);

  const [cashReceived, setCashReceived] = useState<string>('');
  const [processingCash, setProcessingCash] = useState(false);

  const [qrisCharge, setQrisCharge] = useState<
    QrisChargeResponse['data'] | null
  >(null);
  const [loadingQris, setLoadingQris] = useState(false);
  const [copiedQrUrl, setCopiedQrUrl] = useState(false);

  const fetchActiveVehicles = useCallback(async () => {
    try {
      const params = new URLSearchParams({
        page: String(page),
        limit: '8',
      });
      if (searchPlat.trim()) {
        params.set('search', searchPlat.trim());
      }
      const res = await apiFetch<PaginatedResponse<Transaksi>>(
        `/transaksi/active?${params.toString()}`,
      );
      setActiveList(res.data);
      setTotalPages(Math.max(1, res.meta.total_pages));
      setTotalActive(res.meta.total);
    } catch {
      // Abaikan sementara jika gagal memuat daftar
    } finally {
      setLoadingList(false);
    }
  }, [page, searchPlat]);

  useEffect(() => {
    const timer = window.setTimeout(() => {
      void fetchActiveVehicles();
    }, 0);
    return () => window.clearTimeout(timer);
  }, [fetchActiveVehicles, refreshTrigger]);

  const handleLoadPreview = async (idParkir: string) => {
    const cleanId = idParkir.trim();
    if (!cleanId) return;

    setCheckoutError(null);
    setQrisCharge(null);
    setCashReceived('');
    setLoadingPreview(true);
    try {
      const res = await apiFetch<PaymentPreview>(
        `/payment/preview/${encodeURIComponent(cleanId)}`,
      );
      setPreview(res);
      setCashReceived(String(res.nominal));
    } catch (err) {
      setPreview(null);
      setCheckoutError(
        err instanceof Error ? err.message : 'Tiket parkir tidak ditemukan',
      );
    } finally {
      setLoadingPreview(false);
    }
  };

  const handlePayCash = async () => {
    if (!preview) return;
    setCheckoutError(null);
    setProcessingCash(true);
    try {
      const res = await apiFetch<{
        message: string;
        data: { transaksi: Transaksi };
      }>('/payment/cash', {
        method: 'POST',
        body: {
          id_parkir: preview.id_parkir,
          uang_diterima: cashNumeric,
        },
      });
      setPreview(null);
      setScanInput('');
      setCashReceived('');
      await fetchActiveVehicles();
      onCheckoutSuccess(res.data.transaksi, 'CASH');
    } catch (err) {
      setCheckoutError(
        err instanceof Error ? err.message : 'Gagal memproses pembayaran tunai',
      );
    } finally {
      setProcessingCash(false);
    }
  };

  const handleGenerateQris = async () => {
    if (!preview) return;
    setCheckoutError(null);
    setLoadingQris(true);
    try {
      const res = await apiFetch<QrisChargeResponse>('/payment/qris', {
        method: 'POST',
        body: { id_parkir: preview.id_parkir },
      });
      setQrisCharge(res.data);
    } catch (err) {
      setCheckoutError(
        err instanceof Error ? err.message : 'Gagal membuat QRIS Midtrans',
      );
    } finally {
      setLoadingQris(false);
    }
  };

  // Auto-polling status pembayaran QRIS Midtrans tiap 3 detik
  useEffect(() => {
    if (!qrisCharge?.order_id || qrisCharge.status !== 'pending' || !preview) {
      return;
    }

    const interval = setInterval(async () => {
      try {
        const res = await apiFetch<PaymentStatusResponse>(
          `/payment/status/${qrisCharge.order_id}`,
        );
        if (res.status === 'paid') {
          const finalTx = await apiFetch<Transaksi>(
            `/transaksi/${preview.id_parkir}`,
          );
          setQrisCharge(null);
          setPreview(null);
          setScanInput('');
          await fetchActiveVehicles();
          onCheckoutSuccess(finalTx, 'QRIS');
        } else if (res.status === 'expired' || res.status === 'failed') {
          setQrisCharge(null);
          setCheckoutError(
            'QRIS pembayaran sudah kedaluwarsa atau gagal. Silakan buat ulang.',
          );
        }
      } catch {
        // Abaikan error polling sesaat
      }
    }, 3000);

    return () => clearInterval(interval);
  }, [qrisCharge, preview, fetchActiveVehicles, onCheckoutSuccess]);

  const cashNumeric = Number(cashReceived) || 0;
  const kembalian = preview ? Math.max(0, cashNumeric - preview.nominal) : 0;
  const cashKurang = preview ? cashNumeric < preview.nominal : false;

  return (
    <div className="grid grid-cols-1 lg:grid-cols-12 gap-6 items-start">
      {/* Left: Scan Barcode Tiket + Daftar Kendaraan Aktif */}
      <div className="lg:col-span-7 space-y-5">
        <SectionCard
          title="Scan / Input ID Tiket Masuk"
          subtitle="Scan barcode karcis atau masukkan UUID transaksi parkir"
          icon={<Scan size={20} weight="duotone" />}
        >
          <form
            onSubmit={(e) => {
              e.preventDefault();
              handleLoadPreview(scanInput);
            }}
            className="flex flex-wrap sm:flex-nowrap gap-2"
          >
            <input
              type="text"
              value={scanInput}
              onChange={(e) => setScanInput(e.target.value)}
              placeholder="Scan barcode atau paste UUID id_parkir..."
              className="flex-1 min-w-[180px] px-4 py-2.5 rounded-2xl border border-slate-200 bg-[#F5F6F8] focus:bg-white font-mono text-sm focus:ring-2 focus:ring-[#00AA13]/20 focus:border-[#00AA13] outline-none"
            />
            <button
              type="button"
              onClick={() => setScannerOpen(true)}
              title="Scan QR / Barcode karcis dengan kamera"
              className="inline-flex items-center gap-1.5 px-4 py-2.5 rounded-full bg-[#E6F7E8] hover:bg-[#d4f2d8] text-[#00880D] font-bold text-sm transition cursor-pointer shrink-0"
            >
              <Camera size={18} weight="bold" />
              <span>Scan</span>
            </button>
            <button
              type="submit"
              disabled={loadingPreview || !scanInput.trim()}
              className="px-5 py-2.5 rounded-full bg-[#00AA13] hover:bg-[#008E10] disabled:bg-slate-200 disabled:text-slate-400 text-white font-bold text-sm transition cursor-pointer shrink-0"
            >
              {loadingPreview ? 'Mencari...' : 'Cek Tagihan'}
            </button>
          </form>
        </SectionCard>

        <SectionCard
          title={`Kendaraan Sedang Parkir (${totalActive})`}
          subtitle="Pilih kendaraan untuk menghitung tarif dan proses keluar"
          icon={<Car size={20} weight="duotone" />}
          action={
            <div className="relative">
              <MagnifyingGlass
                size={15}
                weight="bold"
                className="text-slate-400 absolute left-3 top-2.5"
              />
              <input
                type="text"
                value={searchPlat}
                onChange={(e) => {
                  setPage(1);
                  setSearchPlat(e.target.value.toUpperCase());
                }}
                placeholder="Cari plat..."
                className="w-36 sm:w-44 pl-8 pr-3 py-1.5 rounded-full border border-slate-200 bg-[#F5F6F8] text-xs font-mono uppercase focus:bg-white focus:border-[#00AA13] outline-none"
              />
            </div>
          }
        >
          {loadingList && activeList.length === 0 ? (
            <ListRowSkeleton variant="table" count={4} />
          ) : activeList.length === 0 ? (
            <EmptyState
              icon={<Car size={26} weight="duotone" />}
              title="Belum ada kendaraan aktif"
              description={
                searchPlat
                  ? `Tidak ada kendaraan aktif dengan plat "${searchPlat}".`
                  : 'Semua slot gerbang sedang kosong saat ini.'
              }
            />
          ) : (
            <div className="space-y-2.5">
              {activeList.map((tx) => {
                const isSelected = preview?.id_parkir === tx.id_parkir;
                return (
                  <div
                    key={tx.id_parkir}
                    className={`flex flex-wrap items-center justify-between gap-3 p-3.5 rounded-2xl border transition ${
                      isSelected
                        ? 'border-[#00AA13] bg-[#E6F7E8]/55'
                        : 'border-slate-200/90 hover:border-slate-300 bg-white'
                    }`}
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
                      <p className="text-xs text-slate-500 flex items-center gap-1.5">
                        <Clock size={14} weight="duotone" className="text-slate-400" />
                        <span>
                          {new Date(tx.waktu_masuk).toLocaleTimeString('id-ID', {
                            hour: '2-digit',
                            minute: '2-digit',
                          })}
                        </span>
                        <span>·</span>
                        <span className="truncate font-medium text-slate-600">
                          {tx.area_parkir.nama_area}
                        </span>
                      </p>
                    </div>

                    <button
                      type="button"
                      onClick={() => {
                        setScanInput(tx.id_parkir);
                        handleLoadPreview(tx.id_parkir);
                      }}
                      className={`px-4 py-2 rounded-full font-bold text-xs transition cursor-pointer ${
                        isSelected
                          ? 'bg-[#00AA13] text-white'
                          : 'bg-[#E6F7E8] hover:bg-[#d4f2d8] text-[#00880D]'
                      }`}
                    >
                      {isSelected ? 'Sedang Diproses' : 'Proses Keluar'}
                    </button>
                  </div>
                );
              })}
            </div>
          )}

          <PaginationBar
            page={page}
            totalPages={totalPages}
            total={totalActive}
            limit={8}
            onPageChange={setPage}
          />
        </SectionCard>
      </div>

      {/* Right: Layar Pembayaran Gerbang (Cash & QRIS Dinamis) */}
      <div className="lg:col-span-5 lg:sticky lg:top-24">
        <SectionCard
          title="Kasir Pembayaran Gerbang"
          subtitle="Kalkulasi tarif otomatis & konfirmasi palang keluar"
          icon={<Receipt size={20} weight="duotone" />}
        >
          {checkoutError && (
            <AlertBanner
              variant="error"
              message={checkoutError}
              onDismiss={() => setCheckoutError(null)}
            />
          )}

          {loadingPreview ? (
            <SectionCardSkeleton rows={3} />
          ) : !preview ? (
            <EmptyState
              icon={<Scan size={28} weight="duotone" />}
              title="Belum ada tiket dipilih"
              description="Scan barcode karcis masuk atau pilih kendaraan di daftar sebelah kiri untuk menghitung tagihan."
            />
          ) : (
            <div className="space-y-5">
              {/* Tagihan Summary Card */}
              <div className="p-4 rounded-2xl bg-[#F5F6F8] border border-slate-200 space-y-3">
                <div className="flex items-center justify-between gap-2">
                  <PlateBadge platNomor={preview.kendaraan.plat_nomor} size="md" />
                  <span className="text-xs font-semibold capitalize text-slate-600">
                    {preview.kendaraan.jenis_kendaraan} · Rp{' '}
                    {preview.tarif_per_jam.toLocaleString('id-ID')}/jam
                  </span>
                </div>

                <div className="text-xs text-slate-500 space-y-1.5">
                  <div className="flex justify-between">
                    <span>Blok Parkir</span>
                    <span className="font-semibold text-slate-700">
                      {preview.area_parkir.nama_area}
                    </span>
                  </div>
                  <div className="flex justify-between">
                    <span>Waktu Masuk</span>
                    <span className="font-medium text-slate-700">
                      {new Date(preview.waktu_masuk).toLocaleString('id-ID', {
                        dateStyle: 'short',
                        timeStyle: 'short',
                      })}
                    </span>
                  </div>
                  <div className="flex justify-between">
                    <span>Durasi Terhitung</span>
                    <span className="font-bold text-[#101828]">
                      {preview.durasi_jam} Jam
                    </span>
                  </div>
                </div>

                <div className="pt-2.5 border-t border-slate-200 flex items-baseline justify-between">
                  <span className="text-xs font-bold uppercase tracking-wide text-slate-500">
                    Total Tagihan
                  </span>
                  <span className="text-2xl font-extrabold text-[#00AA13] tabular-nums">
                    Rp {preview.nominal.toLocaleString('id-ID')}
                  </span>
                </div>
              </div>

              {preview.sudah_lunas && (
                <AlertBanner variant="success" message="Tiket ini sudah lunas!" />
              )}

              {/* Jika QRIS Dinamis sedang tampil */}
              {qrisCharge ? (
                <div className="p-4 rounded-2xl border-2 border-[#00AA13] bg-white text-center space-y-3">
                  <div className="inline-flex items-center gap-1.5 px-3 py-1 rounded-full bg-[#E6F7E8] text-[#00880D] text-xs font-bold">
                    <QrCode size={15} weight="duotone" />
                    <span>QRIS Dinamis Midtrans</span>
                  </div>

                  <div className="inline-block p-3 bg-white rounded-2xl border border-slate-200">
                    {qrisCharge.payment_url ? (
                      // eslint-disable-next-line @next/next/no-img-element
                      <img
                        src={qrisCharge.payment_url}
                        alt={`QRIS ${qrisCharge.order_id}`}
                        className="w-44 h-44 object-contain"
                      />
                    ) : qrisCharge.qr_string ? (
                      <QRCodeSVG
                        value={qrisCharge.qr_string}
                        size={180}
                        level="M"
                      />
                    ) : null}
                  </div>

                  <div className="space-y-1">
                    <p className="text-[11px] font-mono text-slate-400">
                      {qrisCharge.order_id}
                    </p>
                    <p className="text-xs font-bold text-[#00AA13] inline-flex items-center gap-2">
                      <span>Menunggu scan & pelunasan pengendara</span>
                      <LoadingDots tone="green" />
                    </p>
                  </div>

                  <div className="space-y-2 pt-1">
                    <Link
                      href={`/gate-display/${qrisCharge.order_id}`}
                      target="_blank"
                      className="w-full inline-flex items-center justify-center gap-2 py-2.5 px-4 rounded-full bg-[#00AA13] hover:bg-[#008E10] text-white text-xs font-bold transition"
                    >
                      <Monitor size={16} weight="duotone" />
                      <span>Buka Layar LED Pengemudi</span>
                      <ArrowSquareOut size={14} weight="bold" />
                    </Link>

                    {qrisCharge.payment_url && (
                      <div className="grid grid-cols-2 gap-2">
                        <button
                          type="button"
                          onClick={async () => {
                            if (!qrisCharge.payment_url) return;
                            await navigator.clipboard.writeText(
                              qrisCharge.payment_url,
                            );
                            setCopiedQrUrl(true);
                            setTimeout(() => setCopiedQrUrl(false), 2000);
                          }}
                          className="inline-flex items-center justify-center gap-1.5 py-2 px-3 rounded-full bg-slate-100 hover:bg-slate-200 text-slate-700 text-xs font-bold cursor-pointer"
                        >
                          {copiedQrUrl ? (
                            <>
                              <Check
                                size={14}
                                weight="bold"
                                className="text-[#00AA13]"
                              />
                              <span>Tersalin!</span>
                            </>
                          ) : (
                            <>
                              <Copy size={14} weight="bold" />
                              <span>Salin URL QR</span>
                            </>
                          )}
                        </button>

                        <a
                          href="https://simulator.sandbox.midtrans.com/v2/qris/index"
                          target="_blank"
                          rel="noreferrer"
                          className="inline-flex items-center justify-center gap-1.5 py-2 px-3 rounded-full bg-[#E6F7E8] hover:bg-[#d4f2d8] text-[#00880D] text-xs font-bold"
                        >
                          <span>Simulator</span>
                          <ArrowSquareOut size={14} weight="bold" />
                        </a>
                      </div>
                    )}
                  </div>

                  <button
                    type="button"
                    onClick={() => setQrisCharge(null)}
                    className="w-full py-2.5 rounded-full bg-slate-100 hover:bg-slate-200 text-slate-700 text-xs font-bold cursor-pointer"
                  >
                    Batal QRIS / Ganti Tunai
                  </button>
                </div>
              ) : (
                <div className="space-y-4">
                  {/* Cash Input & Change Calculator */}
                  <div className="space-y-2">
                    <label className="block text-xs font-bold uppercase tracking-wide text-slate-600">
                      Uang Diterima (Tunai / Cash)
                    </label>
                    <input
                      type="number"
                      min={0}
                      value={cashReceived}
                      onChange={(e) => setCashReceived(e.target.value)}
                      className="w-full px-4 py-2.5 rounded-2xl border border-slate-200 bg-[#F5F6F8] focus:bg-white font-mono text-sm font-bold focus:ring-2 focus:ring-[#00AA13]/20 focus:border-[#00AA13] outline-none"
                    />
                    <div className="flex flex-wrap gap-1.5">
                      {[preview.nominal, 10000, 20000, 50000].map((amt) => (
                        <button
                          key={amt}
                          type="button"
                          onClick={() => setCashReceived(String(amt))}
                          className="px-3 py-1 rounded-full bg-slate-100 hover:bg-slate-200 text-xs font-bold text-slate-700 cursor-pointer transition"
                        >
                          {amt === preview.nominal
                            ? 'Uang Pas'
                            : `Rp ${amt.toLocaleString('id-ID')}`}
                        </button>
                      ))}
                    </div>
                    <div className="flex justify-between text-xs pt-1">
                      <span className="text-slate-500">Kembalian:</span>
                      <span
                        className={`font-bold tabular-nums ${
                          cashKurang ? 'text-red-600' : 'text-[#00AA13]'
                        }`}
                      >
                        {cashKurang
                          ? 'Uang kurang'
                          : `Rp ${kembalian.toLocaleString('id-ID')}`}
                      </span>
                    </div>
                  </div>

                  {/* Two Payment Buttons */}
                  <div className="space-y-2.5 pt-1">
                    <button
                      type="button"
                      disabled={processingCash || cashKurang}
                      onClick={handlePayCash}
                      className="w-full inline-flex items-center justify-center gap-2 py-3 px-5 rounded-full bg-[#00AA13] hover:bg-[#008E10] disabled:bg-slate-200 disabled:text-slate-400 text-white font-bold text-sm transition cursor-pointer"
                    >
                      <Money size={18} weight="bold" />
                      {processingCash ? (
                        <span className="inline-flex items-center gap-2">
                          <span>Memproses Tunai</span>
                          <LoadingDots tone="white" />
                        </span>
                      ) : (
                        <span>Lunas Tunai (Cash) & Buka Palang</span>
                      )}
                    </button>

                    <button
                      type="button"
                      disabled={loadingQris}
                      onClick={handleGenerateQris}
                      className="w-full inline-flex items-center justify-center gap-2 py-3 px-5 rounded-full bg-[#101828] hover:bg-slate-800 disabled:bg-slate-300 text-white font-bold text-sm transition cursor-pointer"
                    >
                      <QrCode size={18} weight="bold" />
                      {loadingQris ? (
                        <span className="inline-flex items-center gap-2">
                          <span>Menghubungkan Midtrans</span>
                          <LoadingDots tone="white" />
                        </span>
                      ) : (
                        <span>Bayar via QRIS Dinamis (Midtrans)</span>
                      )}
                    </button>
                  </div>
                </div>
              )}
            </div>
          )}
        </SectionCard>
      </div>

      {/* Camera QR / Barcode Scanner Modal */}
      <QrScannerModal
        open={scannerOpen}
        title="Scan Tiket Parkir Keluar"
        subtitle="Arahkan kamera ke QR pada karcis thermal atau layar HP pengendara"
        onScan={(decoded) => {
          const clean = decoded.trim();
          setScanInput(clean);
          handleLoadPreview(clean);
        }}
        onClose={() => setScannerOpen(false)}
      />
    </div>
  );
}
