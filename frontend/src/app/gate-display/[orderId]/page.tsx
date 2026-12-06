'use client';

import React, { Suspense, useCallback, useEffect, useState } from 'react';
import { useParams } from 'next/navigation';
import { QRCodeSVG } from 'qrcode.react';
import {
  AlertCircle,
  Check,
  CheckCircle2,
  Copy,
  ExternalLink,
  MapPin,
  QrCode,
} from 'lucide-react';
import { BrandLoader, BrandLogo, LoadingDots } from '@/components/ui';
import { apiFetch } from '@/lib/api';
import type { GateDisplayData } from '@/types/api';

const MIDTRANS_QRIS_SIMULATOR_URL =
  'https://simulator.sandbox.midtrans.com/v2/qris/index';

function GateDisplayContent() {
  const params = useParams<{ orderId: string }>();
  const orderId = params?.orderId ?? '';

  const [data, setData] = useState<GateDisplayData | null>(null);
  const [error, setError] = useState<string | null>(null);
  const [copiedUrl, setCopiedUrl] = useState(false);

  const fetchDisplay = useCallback(async () => {
    if (!orderId) return;
    try {
      const res = await apiFetch<GateDisplayData>(
        `/payment/display/${encodeURIComponent(orderId)}`,
        { token: null },
      );
      setData(res);
      setError(null);
    } catch (err) {
      setError(
        err instanceof Error
          ? err.message
          : 'Gagal memuat layar pembayaran gerbang',
      );
    }
  }, [orderId]);

  useEffect(() => {
    const timer = window.setTimeout(() => {
      void fetchDisplay();
    }, 0);
    return () => window.clearTimeout(timer);
  }, [fetchDisplay]);

  // Auto-polling tiap 2.5 detik selama masih pending
  useEffect(() => {
    if (!data || data.status !== 'pending') return;
    const interval = setInterval(fetchDisplay, 2500);
    return () => clearInterval(interval);
  }, [data, fetchDisplay]);

  const handleCopyQrUrl = async () => {
    if (!data?.payment_url) return;
    await navigator.clipboard.writeText(data.payment_url);
    setCopiedUrl(true);
    setTimeout(() => setCopiedUrl(false), 2000);
  };

  return (
    <div className="min-h-screen bg-[#F6F8FA] text-[#101828] flex flex-col">
      {/* Top IoT Display Header */}
      <header className="bg-white border-b border-slate-200 px-6 py-4 flex items-center justify-between">
        <div className="flex flex-col">
          <BrandLogo size="sm" suffix="Gate Display" />
          <p className="text-xs text-slate-500 pl-11.5 -mt-1">
            Layar Pembayaran Mandiri Gerbang Keluar
          </p>
        </div>

        {data && (
          <span
            className={`px-3 py-1 rounded-full text-xs font-bold uppercase ${
              data.status === 'paid'
                ? 'bg-[#EBF9ED] text-[#00880C]'
                : data.status === 'pending'
                  ? 'bg-amber-100 text-amber-800'
                  : 'bg-red-100 text-red-700'
            }`}
          >
            {data.status === 'paid'
              ? 'Lunas · Palang Terbuka'
              : data.status === 'pending'
                ? 'Menunggu Pembayaran'
                : data.status}
          </span>
        )}
      </header>

      {/* Main Kiosk Center Stage */}
      <main className="flex-1 flex items-center justify-center p-4 sm:p-8">
        {error ? (
          <div className="max-w-md w-full bg-white rounded-3xl border border-red-200 p-6 text-center space-y-3">
            <AlertCircle className="w-10 h-10 text-red-500 mx-auto" />
            <h2 className="font-bold text-slate-900">Tiket Tidak Ditemukan</h2>
            <p className="text-sm text-slate-500">{error}</p>
          </div>
        ) : !data ? (
          <BrandLoader />
        ) : data.status === 'paid' ? (
          <div className="max-w-lg w-full bg-[#00AA13] text-white rounded-3xl p-8 sm:p-10 text-center space-y-5 shadow-lg">
            <div className="w-20 h-20 rounded-full bg-white/20 flex items-center justify-center mx-auto">
              <CheckCircle2 className="w-12 h-12 text-white" />
            </div>
            <div className="space-y-2">
              <p className="text-xs font-bold uppercase tracking-widest text-white/80">
                Pembayaran Terkonfirmasi
              </p>
              <h1 className="text-3xl sm:text-4xl font-extrabold">
                PALANG TERBUKA
              </h1>
              <p className="text-base text-white/90">
                Kendaraan <span className="font-mono font-bold">{data.plat_nomor}</span> lunas sebesar{' '}
                <span className="font-bold">
                  Rp {data.nominal.toLocaleString('id-ID')}
                </span>
                .
              </p>
            </div>
            <div className="pt-2 text-sm text-white/80">
              Silakan melintas. Terima kasih & hati-hati di jalan!
            </div>
          </div>
        ) : (
          <div className="max-w-lg w-full bg-white rounded-3xl border border-slate-200 shadow-xs overflow-hidden">
            {/* Vehicle & Nominal Header */}
            <div className="p-6 sm:p-7 border-b border-slate-100 flex flex-wrap items-center justify-between gap-4">
              <div className="space-y-1">
                <div className="flex items-center gap-2">
                  <span className="px-3 py-1 rounded-lg bg-slate-900 text-white font-mono font-bold text-sm">
                    {data.plat_nomor}
                  </span>
                  <span className="text-xs font-semibold capitalize text-slate-500">
                    {data.jenis_kendaraan}
                  </span>
                </div>
                <p className="text-xs text-slate-500 flex items-center gap-1">
                  <MapPin className="w-3.5 h-3.5 text-[#00AA13]" />
                  <span>{data.nama_area}</span>
                </p>
              </div>

              <div className="text-left sm:text-right">
                <p className="text-xs font-semibold uppercase text-slate-400">
                  Total Tagihan
                </p>
                <p className="text-3xl font-extrabold text-[#00AA13] tabular-nums">
                  Rp {data.nominal.toLocaleString('id-ID')}
                </p>
              </div>
            </div>

            {/* QRIS Display */}
            <div className="p-6 sm:p-8 text-center space-y-5">
              <div className="inline-flex items-center gap-2 px-3.5 py-1.5 rounded-full bg-[#EBF9ED] text-[#00880C] text-xs font-bold">
                <QrCode className="w-4 h-4" />
                <span>Pindai QRIS untuk Membayar</span>
              </div>

              <div className="flex justify-center">
                <div className="p-4 bg-white rounded-2xl border-2 border-slate-200 inline-block">
                  {data.payment_url ? (
                    // eslint-disable-next-line @next/next/no-img-element
                    <img
                      src={data.payment_url}
                      alt={`QRIS ${data.order_id}`}
                      className="w-60 h-60 object-contain"
                    />
                  ) : data.qr_string ? (
                    <QRCodeSVG value={data.qr_string} size={240} level="M" />
                  ) : (
                    <p className="text-xs text-slate-500 py-10 px-6">
                      QR Code tidak tersedia
                    </p>
                  )}
                </div>
              </div>

              <div className="space-y-1">
                <p className="text-xs font-mono text-slate-400">
                  Order ID: {data.order_id}
                </p>
                {data.status === 'pending' ? (
                  <p className="text-xs font-semibold text-[#00AA13] inline-flex items-center gap-2">
                    <span>Menunggu konfirmasi otomatis dari Midtrans</span>
                    <LoadingDots tone="green" />
                  </p>
                ) : (
                  <p className="text-xs font-bold text-red-600">
                    QRIS sudah kedaluwarsa / gagal. Minta petugas buat ulang.
                  </p>
                )}
              </div>

              {/* Sandbox Simulator Helper Toolbar */}
              {data.payment_url && data.status === 'pending' && (
                <div className="pt-4 border-t border-slate-100 flex flex-wrap items-center justify-center gap-2.5">
                  <button
                    type="button"
                    onClick={handleCopyQrUrl}
                    className="inline-flex items-center gap-1.5 px-3.5 py-2 rounded-xl bg-slate-100 hover:bg-slate-200 text-slate-700 text-xs font-semibold transition cursor-pointer"
                  >
                    {copiedUrl ? (
                      <>
                        <Check className="w-3.5 h-3.5 text-[#00AA13]" />
                        <span>URL QRIS Tersalin!</span>
                      </>
                    ) : (
                      <>
                        <Copy className="w-3.5 h-3.5" />
                        <span>Salin URL Gambar QRIS</span>
                      </>
                    )}
                  </button>

                  <a
                    href={MIDTRANS_QRIS_SIMULATOR_URL}
                    target="_blank"
                    rel="noreferrer"
                    className="inline-flex items-center gap-1.5 px-3.5 py-2 rounded-xl bg-[#EBF9ED] hover:bg-[#d8f3dc] text-[#00880C] text-xs font-semibold transition"
                  >
                    <span>Buka Simulator Midtrans</span>
                    <ExternalLink className="w-3.5 h-3.5" />
                  </a>
                </div>
              )}
            </div>
          </div>
        )}
      </main>
    </div>
  );
}

export default function GateDisplayPage() {
  return (
    <Suspense fallback={<BrandLoader fullScreen />}>
      <GateDisplayContent />
    </Suspense>
  );
}

