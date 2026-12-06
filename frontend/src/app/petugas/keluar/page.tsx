'use client';

import React, { useState } from 'react';
import Link from 'next/link';
import { SignIn, SquaresFour } from '@phosphor-icons/react';
import { ProtectedShell } from '@/components/protected-shell';
import { GateCheckoutPanel } from '@/components/petugas/gate-checkout-panel';
import { ThermalReceiptModal } from '@/components/petugas/thermal-receipt-modal';
import type { Transaksi } from '@/types/api';

export default function PetugasGerbangKeluarPage() {
  const [refreshTrigger, setRefreshTrigger] = useState(0);
  const [receiptModal, setReceiptModal] = useState<{
    transaksi: Transaksi;
    metodeBayar?: string;
  } | null>(null);

  return (
    <ProtectedShell
      allowedRoles={['petugas', 'admin']}
      title="Gerbang Keluar & Kasir"
      subtitle="Scan karcis masuk, hitung durasi parkir, serta terima pembayaran Tunai & QRIS"
    >
      <div className="space-y-6 print:hidden">
        {/* Quick Links Bar */}
        <div className="flex flex-wrap items-center justify-end gap-2">
          <Link
            href="/petugas"
            className="inline-flex items-center gap-1.5 px-4 py-2 rounded-full bg-white border border-slate-200 hover:border-slate-300 text-xs font-bold text-slate-700 transition"
          >
            <SquaresFour size={15} weight="duotone" className="text-[#00AA13]" />
            <span>Infografis Slot</span>
          </Link>
          <Link
            href="/petugas/masuk"
            className="inline-flex items-center gap-1.5 px-4 py-2 rounded-full bg-[#E6F7E8] hover:bg-[#d4f2d8] text-xs font-bold text-[#00880D] transition"
          >
            <SignIn size={15} weight="bold" />
            <span>Buka Gerbang Masuk</span>
          </Link>
        </div>

        <GateCheckoutPanel
          refreshTrigger={refreshTrigger}
          onCheckoutSuccess={(tx, metode) => {
            setRefreshTrigger((n) => n + 1);
            setReceiptModal({ transaksi: tx, metodeBayar: metode });
          }}
        />
      </div>

      {/* Thermal Receipt Modal (Keluar Lunas) */}
      {receiptModal && (
        <ThermalReceiptModal
          transaksi={receiptModal.transaksi}
          mode="keluar"
          metodeBayar={receiptModal.metodeBayar}
          onClose={() => setReceiptModal(null)}
        />
      )}
    </ProtectedShell>
  );
}

