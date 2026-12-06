'use client';

import React from 'react';
import { QRCodeSVG } from 'qrcode.react';
import { CheckCircle, Printer, X } from '@phosphor-icons/react';
import { Barcode128 } from '@/components/ui';
import type { JenisKendaraan, Transaksi } from '@/types/api';

interface ThermalReceiptModalProps {
  transaksi: Transaksi;
  mode: 'masuk' | 'keluar';
  metodeBayar?: string;
  onClose: () => void;
}

const VEHICLE_TICKET_LABEL: Record<JenisKendaraan, string> = {
  motor: 'MOTORCYCLE',
  mobil: 'CAR',
  lainnya: 'OPERATIONAL',
};

function formatTicketTimestamp(iso: string): string {
  const d = new Date(iso);
  const months = [
    'Jan',
    'Feb',
    'Mar',
    'Apr',
    'Mei',
    'Jun',
    'Jul',
    'Agu',
    'Sep',
    'Okt',
    'Nov',
    'Des',
  ];
  const day = String(d.getDate()).padStart(2, '0');
  const month = months[d.getMonth()] ?? 'Jan';
  const year = d.getFullYear();
  const hh = String(d.getHours()).padStart(2, '0');
  const mm = String(d.getMinutes()).padStart(2, '0');
  const ss = String(d.getSeconds()).padStart(2, '0');
  return `${day} ${month} ${year} ${hh}:${mm}:${ss}`;
}

export function ThermalReceiptModal({
  transaksi,
  mode,
  metodeBayar,
  onClose,
}: ThermalReceiptModalProps) {
  const handlePrint = () => {
    window.print();
  };

  const vehicleLabel =
    VEHICLE_TICKET_LABEL[transaksi.kendaraan.jenis_kendaraan] ?? 'VEHICLE';
  const paidPayment =
    transaksi.pembayaran?.find((p) => p.status === 'paid') ??
    transaksi.pembayaran?.[0];
  const resolvedMethod = (
    metodeBayar ??
    paidPayment?.metode ??
    'CASH'
  ).toUpperCase();
  const uangDiterima = paidPayment?.uang_diterima ?? null;
  const kembalian = paidPayment?.kembalian ?? null;

  return (
    <div className="fixed inset-0 z-50 bg-slate-900/50 backdrop-blur-xs flex items-center justify-center p-4 print:static print:bg-white print:p-0 print:block">
      <div className="bg-white rounded-3xl max-w-sm w-full border border-slate-200 shadow-xl overflow-hidden print:border-0 print:shadow-none print:rounded-none print:w-[70mm] print:max-w-full print:mx-auto">
        {/* Top Bar (Hidden when printing) */}
        <div className="px-5 py-3.5 border-b border-slate-100 flex items-center justify-between print:hidden">
          <div className="flex items-center gap-2 text-[#00AA13]">
            <CheckCircle size={20} weight="fill" />
            <span className="font-bold text-sm text-[#101828]">
              {mode === 'masuk' ? 'Karcis Masuk Siap' : 'Struk Keluar Lunas'}
            </span>
          </div>
          <button
            type="button"
            onClick={onClose}
            aria-label="Tutup modal struk"
            className="p-1.5 rounded-xl text-slate-400 hover:text-slate-600 hover:bg-slate-100 transition cursor-pointer"
          >
            <X size={18} weight="bold" />
          </button>
        </div>

        {/* Printable Thermal Ticket Area (Pas 70mm di 80mm / A4 & aman di 58mm) */}
        <div className="p-5 sm:p-6 font-mono text-[11px] text-slate-900 space-y-3 print:p-1 print:text-[10px] print:space-y-2.5">
          {/* Header Lokasi */}
          <div className="text-center border-b border-slate-900 pb-2.5 leading-snug">
            <p className="text-xs print:text-[11px] font-extrabold tracking-wide uppercase">
              ITC DEPOK CITY
            </p>
            <p className="text-xs print:text-[11px] font-bold tracking-wide uppercase">
              DEPOK
            </p>
            <p className="text-[11px] print:text-[10px] font-medium">
              Managed by eParking Team
            </p>
          </div>

          {mode === 'masuk' ? (
            <>
              {/* Dual Code Area: 1D Barcode + 2D QR Code + ID */}
              <div className="pt-1 pb-1.5 flex flex-col items-center space-y-2.5">
                <div className="w-full max-w-[236px] print:max-w-[64mm]">
                  <Barcode128 value={transaksi.id_parkir} height={48} />
                </div>

                <div className="p-1 bg-white">
                  <QRCodeSVG
                    value={transaksi.id_parkir}
                    size={120}
                    level="M"
                    fgColor="#0F172A"
                  />
                </div>

                <p className="text-[10px] print:text-[9px] font-bold tracking-wider uppercase text-center break-all px-1">
                  {transaksi.id_parkir}
                </p>
              </div>

              {/* 2-Column Compact Ticket Metadata */}
              <div className="flex flex-wrap items-start justify-between gap-x-2 gap-y-0.5 pt-1 text-[11px] print:text-[9.5px] leading-snug">
                <div className="space-y-0.5 min-w-0">
                  <p className="font-bold uppercase">
                    {vehicleLabel}: {transaksi.kendaraan.plat_nomor || '-'}
                  </p>
                  <p className="tabular-nums">
                    ENTRY: {formatTicketTimestamp(transaksi.waktu_masuk)}
                  </p>
                </div>

                <p className="font-bold uppercase text-right shrink-0">
                  {transaksi.area_parkir.nama_area}
                </p>
              </div>

              {/* Bottom Security Notice */}
              <div className="border-t border-slate-900 pt-2 text-center text-[11px] print:text-[9.5px] leading-snug space-y-0.5">
                <p>Kunci kendaraan anda dengan rapat</p>
                <p>Jangan tinggalkan karcis parkir di dalam kendaraan anda</p>
              </div>
            </>
          ) : (
            <>
              <div className="text-center pb-1">
                <p className="text-[11px] font-extrabold tracking-wider uppercase">
                  STRUK PEMBAYARAN KELUAR
                </p>
              </div>

              <div className="space-y-1.5 text-[11px]">
                <div className="flex justify-between gap-2">
                  <span className="uppercase">{vehicleLabel}:</span>
                  <span className="font-bold">
                    {transaksi.kendaraan.plat_nomor}
                  </span>
                </div>
                <div className="flex justify-between gap-2">
                  <span>AREA:</span>
                  <span className="font-bold uppercase text-right">
                    {transaksi.area_parkir.nama_area}
                  </span>
                </div>
                <div className="flex justify-between gap-2">
                  <span>ENTRY:</span>
                  <span className="tabular-nums">
                    {formatTicketTimestamp(transaksi.waktu_masuk)}
                  </span>
                </div>
                {transaksi.waktu_keluar && (
                  <div className="flex justify-between gap-2">
                    <span>EXIT:</span>
                    <span className="tabular-nums">
                      {formatTicketTimestamp(transaksi.waktu_keluar)}
                    </span>
                  </div>
                )}
                <div className="flex justify-between gap-2">
                  <span>DURATION:</span>
                  <span className="font-bold">
                    {transaksi.durasi_jam ?? 1} Jam
                  </span>
                </div>
                <div className="flex justify-between gap-2">
                  <span>METHOD:</span>
                  <span className="font-bold uppercase">{resolvedMethod}</span>
                </div>
              </div>

              <div className="border-t border-slate-900 pt-2 space-y-1">
                <div className="flex justify-between items-center text-sm font-extrabold">
                  <span>TOTAL BAYAR</span>
                  <span className="tabular-nums">
                    Rp {(transaksi.biaya_total ?? 0).toLocaleString('id-ID')}
                  </span>
                </div>

                {resolvedMethod === 'CASH' && uangDiterima !== null && (
                  <div className="space-y-1 text-[11px] pt-1">
                    <div className="flex justify-between gap-2">
                      <span>TUNAI DITERIMA:</span>
                      <span className="font-bold tabular-nums">
                        Rp {uangDiterima.toLocaleString('id-ID')}
                      </span>
                    </div>
                    <div className="flex justify-between gap-2">
                      <span>KEMBALIAN:</span>
                      <span className="font-bold tabular-nums">
                        Rp {(kembalian ?? 0).toLocaleString('id-ID')}
                      </span>
                    </div>
                  </div>
                )}
              </div>

              <div className="border-t border-slate-900 pt-2.5 text-center text-[11px] leading-snug space-y-0.5">
                <p className="font-bold uppercase">LUNAS · TERIMA KASIH</p>
                <p>Hati-hati di jalan, selamat sampai tujuan.</p>
              </div>
            </>
          )}
        </div>

        {/* Action Buttons (Hidden when printing) */}
        <div className="px-5 py-4 bg-[#F5F6F8] border-t border-slate-100 flex items-center gap-2.5 print:hidden">
          <button
            type="button"
            onClick={handlePrint}
            className="flex-1 inline-flex items-center justify-center gap-2 py-2.5 px-4 rounded-full bg-[#00AA13] hover:bg-[#008E10] text-white font-bold text-sm transition cursor-pointer"
          >
            <Printer size={18} weight="bold" />
            <span>Cetak Struk</span>
          </button>
          <button
            type="button"
            onClick={onClose}
            className="py-2.5 px-5 rounded-full bg-white border border-slate-200 hover:bg-slate-100 text-slate-700 font-bold text-sm transition cursor-pointer"
          >
            Tutup
          </button>
        </div>
      </div>
    </div>
  );
}
