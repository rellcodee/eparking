'use client';

import React, { useEffect, useState } from 'react';
import { QRCodeSVG } from 'qrcode.react';
import { Clock, MapPin, Ticket, XCircle } from '@phosphor-icons/react';
import { PlateBadge, StatusBadge } from '@/components/ui';
import type { ActiveBooking } from '@/types/api';

interface ETicketCardProps {
  booking: ActiveBooking;
  onCancel: (kodeBooking: string) => Promise<void>;
  onExpired: () => void;
}

export function ETicketCard({
  booking,
  onCancel,
  onExpired,
}: ETicketCardProps) {
  const [secondsLeft, setSecondsLeft] = useState<number>(() =>
    Math.max(0, Math.floor((booking.expires_at - Date.now()) / 1000)),
  );
  const [canceling, setCanceling] = useState(false);
  const [confirmCancel, setConfirmCancel] = useState(false);

  useEffect(() => {
    const updateRemaining = () => {
      const rem = Math.max(
        0,
        Math.floor((booking.expires_at - Date.now()) / 1000),
      );
      setSecondsLeft(rem);
      if (rem === 0) {
        onExpired();
      }
    };

    updateRemaining();
    const timer = setInterval(updateRemaining, 1000);
    return () => clearInterval(timer);
  }, [booking.expires_at, onExpired]);

  const minutes = String(Math.floor(secondsLeft / 60)).padStart(2, '0');
  const seconds = String(secondsLeft % 60).padStart(2, '0');
  const isUrgent = secondsLeft <= 300;

  const handleConfirmCancel = async () => {
    setCanceling(true);
    try {
      await onCancel(booking.kode_booking);
    } finally {
      setCanceling(false);
      setConfirmCancel(false);
    }
  };

  return (
    <div className="bg-white rounded-3xl border-2 border-[#00AA13] overflow-hidden shadow-[0_4px_16px_rgba(0,170,19,0.08)]">
      <div className="bg-[#00AA13] text-white px-5 py-3.5 flex flex-wrap items-center justify-between gap-3">
        <div className="flex items-center gap-2">
          <Ticket size={20} weight="fill" />
          <span className="font-bold text-sm sm:text-base">
            E-Ticket Reservasi Aktif
          </span>
        </div>
        <div
          className={`inline-flex items-center gap-1.5 px-3 py-1 rounded-full text-xs font-bold tabular-nums ${
            isUrgent
              ? 'bg-amber-400 text-[#101828]'
              : 'bg-white/20 text-white'
          }`}
        >
          <Clock size={14} weight="bold" />
          <span>
            Berlaku {minutes}:{seconds}
          </span>
        </div>
      </div>

      <div className="p-5 sm:p-6 flex flex-col sm:flex-row items-center gap-6">
        <div className="bg-white p-3 rounded-2xl border border-slate-200 shrink-0">
          <QRCodeSVG
            value={booking.kode_booking}
            size={144}
            level="M"
            fgColor="#101828"
          />
        </div>

        <div className="flex-1 w-full space-y-3 text-center sm:text-left">
          <div>
            <p className="text-[11px] font-bold uppercase tracking-wider text-slate-400">
              Kode Booking Gerbang
            </p>
            <p className="text-2xl font-extrabold font-mono tracking-wider text-[#101828]">
              {booking.kode_booking}
            </p>
          </div>

          <div className="flex flex-wrap items-center justify-center sm:justify-start gap-2">
            <PlateBadge platNomor={booking.plat_nomor} size="md" />
            <StatusBadge
              label={booking.jenis_kendaraan}
              tone="green"
              uppercase
            />
          </div>

          <div className="flex items-center justify-center sm:justify-start gap-1.5 text-sm text-slate-600">
            <MapPin size={16} weight="duotone" className="text-[#00AA13] shrink-0" />
            <span className="font-semibold">{booking.nama_area}</span>
          </div>

          <p className="text-xs text-slate-500">
            Tunjukkan QR Code ini ke petugas gerbang masuk sebelum timer berakhir.
          </p>

          <div className="pt-1 flex items-center justify-center sm:justify-start gap-2">
            {!confirmCancel ? (
              <button
                type="button"
                onClick={() => setConfirmCancel(true)}
                className="inline-flex items-center gap-1.5 px-4 py-2 rounded-full text-xs font-bold text-red-600 bg-red-50 hover:bg-red-100 transition cursor-pointer"
              >
                <XCircle size={16} weight="duotone" />
                <span>Batalkan Booking</span>
              </button>
            ) : (
              <div className="flex items-center gap-2">
                <button
                  type="button"
                  disabled={canceling}
                  onClick={handleConfirmCancel}
                  className="px-4 py-2 rounded-full text-xs font-bold bg-red-600 hover:bg-red-700 text-white transition cursor-pointer"
                >
                  {canceling ? 'Membatalkan...' : 'Ya, Batalkan'}
                </button>
                <button
                  type="button"
                  disabled={canceling}
                  onClick={() => setConfirmCancel(false)}
                  className="px-4 py-2 rounded-full text-xs font-bold bg-slate-100 hover:bg-slate-200 text-slate-700 transition cursor-pointer"
                >
                  Tidak
                </button>
              </div>
            )}
          </div>
        </div>
      </div>
    </div>
  );
}
