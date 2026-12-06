'use client';

import React, { useCallback, useEffect, useState } from 'react';
import {
  Car,
  Motorcycle,
  PencilSimple,
  Plus,
  Trash,
  Truck,
  X,
} from '@phosphor-icons/react';
import { ProtectedShell } from '@/components/protected-shell';
import {
  AlertBanner,
  ListRowSkeleton,
  LoadingDots,
  PlateBadge,
  SectionCard,
  StatusBadge,
  VehicleIcon,
} from '@/components/ui';
import { apiFetch } from '@/lib/api';
import type { JenisKendaraan, Kendaraan } from '@/types/api';

const JENIS_OPTIONS: Array<{
  value: JenisKendaraan;
  label: string;
  icon: React.ComponentType<{ size?: number; weight?: 'duotone' | 'fill' }>;
}> = [
  { value: 'mobil', label: 'Mobil', icon: Car },
  { value: 'motor', label: 'Motor', icon: Motorcycle },
  { value: 'lainnya', label: 'Lainnya', icon: Truck },
];

export default function CustomerGarasiPage() {
  const [vehicles, setVehicles] = useState<Kendaraan[]>([]);
  const [loading, setLoading] = useState(true);
  const [error, setError] = useState<string | null>(null);
  const [successMsg, setSuccessMsg] = useState<string | null>(null);

  const [showForm, setShowForm] = useState(false);
  const [editing, setEditing] = useState<Kendaraan | null>(null);
  const [platNomor, setPlatNomor] = useState('');
  const [jenisKendaraan, setJenisKendaraan] = useState<JenisKendaraan>('mobil');
  const [warna, setWarna] = useState('');
  const [submitting, setSubmitting] = useState(false);
  const [deletingId, setDeletingId] = useState<string | null>(null);

  const loadVehicles = useCallback(async () => {
    try {
      const list = await apiFetch<Kendaraan[]>('/kendaraan/my');
      setVehicles(list);
    } catch (err) {
      setError(
        err instanceof Error ? err.message : 'Gagal memuat daftar kendaraan',
      );
    } finally {
      setLoading(false);
    }
  }, []);

  useEffect(() => {
    const timer = window.setTimeout(() => {
      void loadVehicles();
    }, 0);
    return () => window.clearTimeout(timer);
  }, [loadVehicles]);

  const openCreate = () => {
    setEditing(null);
    setPlatNomor('');
    setJenisKendaraan('mobil');
    setWarna('');
    setError(null);
    setSuccessMsg(null);
    setShowForm(true);
  };

  const openEdit = (v: Kendaraan) => {
    setEditing(v);
    setPlatNomor(v.plat_nomor);
    setJenisKendaraan(v.jenis_kendaraan);
    setWarna(v.warna);
    setError(null);
    setSuccessMsg(null);
    setShowForm(true);
  };

  const handleSubmit = async (e: React.FormEvent) => {
    e.preventDefault();
    setError(null);
    setSuccessMsg(null);
    setSubmitting(true);

    try {
      if (editing) {
        await apiFetch(`/kendaraan/${editing.id_kendaraan}`, {
          method: 'PATCH',
          body: {
            plat_nomor: platNomor,
            jenis_kendaraan: jenisKendaraan,
            warna,
          },
        });
        setSuccessMsg(`Kendaraan ${platNomor} berhasil diperbarui.`);
      } else {
        await apiFetch('/kendaraan', {
          method: 'POST',
          body: {
            plat_nomor: platNomor,
            jenis_kendaraan: jenisKendaraan,
            warna,
          },
        });
        setSuccessMsg(`Kendaraan ${platNomor} ditambahkan ke Garasi.`);
      }
      setShowForm(false);
      await loadVehicles();
    } catch (err) {
      setError(
        err instanceof Error ? err.message : 'Gagal menyimpan kendaraan',
      );
    } finally {
      setSubmitting(false);
    }
  };

  const handleDelete = async (v: Kendaraan) => {
    setError(null);
    setSuccessMsg(null);
    setDeletingId(v.id_kendaraan);
    try {
      await apiFetch(`/kendaraan/${v.id_kendaraan}`, { method: 'DELETE' });
      setSuccessMsg(`Kendaraan ${v.plat_nomor} dihapus dari Garasi.`);
      await loadVehicles();
    } catch (err) {
      setError(
        err instanceof Error ? err.message : 'Gagal menghapus kendaraan',
      );
    } finally {
      setDeletingId(null);
    }
  };

  return (
    <ProtectedShell
      allowedRoles={['customer']}
      title="Garasi Saya"
      subtitle="Kelola daftar mobil & motor pribadimu untuk booking cepat"
    >
      <div className="max-w-4xl space-y-6">
        <SectionCard
          title={`Kendaraan Tersimpan (${vehicles.length})`}
          subtitle="Nama pemilik otomatis terikat dari akunmu"
          icon={<Car size={22} weight="duotone" />}
          action={
            <button
              type="button"
              onClick={() => (showForm ? setShowForm(false) : openCreate())}
              className={`inline-flex items-center gap-1.5 px-4 py-2.5 rounded-full text-xs sm:text-sm font-bold transition cursor-pointer ${showForm
                  ? 'bg-slate-100 text-slate-700 hover:bg-slate-200'
                  : 'bg-[#00AA13] hover:bg-[#00880D] text-white'
                }`}
            >
              {showForm ? (
                <>
                  <X size={16} weight="bold" />
                  <span>Tutup Form</span>
                </>
              ) : (
                <>
                  <Plus size={16} weight="bold" />
                  <span>Tambah Kendaraan</span>
                </>
              )}
            </button>
          }
        >
          {error && (
            <AlertBanner
              variant="error"
              message={error}
              onDismiss={() => setError(null)}
            />
          )}
          {successMsg && (
            <AlertBanner
              variant="success"
              message={successMsg}
              onDismiss={() => setSuccessMsg(null)}
            />
          )}

          {showForm && (
            <form
              onSubmit={handleSubmit}
              className="p-5 rounded-2xl bg-[#F5F6F8] border border-slate-200 space-y-4"
            >
              <h3 className="text-sm font-bold text-[#101828]">
                {editing
                  ? `Edit Kendaraan (${editing.plat_nomor})`
                  : 'Tambah Kendaraan Baru'}
              </h3>

              <div className="grid grid-cols-1 sm:grid-cols-2 gap-4">
                <div>
                  <label className="block text-xs font-bold uppercase tracking-wide text-slate-500 mb-1.5">
                    Plat Nomor
                  </label>
                  <input
                    type="text"
                    required
                    value={platNomor}
                    onChange={(e) => setPlatNomor(e.target.value.toUpperCase())}
                    placeholder="B 1234 ABC"
                    className="w-full px-3.5 py-2.5 rounded-xl border border-slate-200 bg-white font-mono uppercase text-sm outline-none focus:border-[#00AA13]"
                  />
                </div>

                <div>
                  <label className="block text-xs font-bold uppercase tracking-wide text-slate-500 mb-1.5">
                    Warna
                  </label>
                  <input
                    type="text"
                    required
                    value={warna}
                    onChange={(e) => setWarna(e.target.value)}
                    placeholder="Hitam Metalik"
                    className="w-full px-3.5 py-2.5 rounded-xl border border-slate-200 bg-white text-sm outline-none focus:border-[#00AA13]"
                  />
                </div>
              </div>

              <div>
                <label className="block text-xs font-bold uppercase tracking-wide text-slate-500 mb-1.5">
                  Jenis Kendaraan
                </label>
                <div className="grid grid-cols-3 gap-2.5">
                  {JENIS_OPTIONS.map((opt) => {
                    const Icon = opt.icon;
                    const active = jenisKendaraan === opt.value;
                    return (
                      <button
                        key={opt.value}
                        type="button"
                        onClick={() => setJenisKendaraan(opt.value)}
                        className={`flex items-center justify-center gap-2 py-2.5 px-3 rounded-xl text-xs font-bold border transition cursor-pointer ${
                          active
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

              <div className="flex flex-wrap gap-2 pt-1">
                <button
                  type="submit"
                  disabled={submitting}
                  className="px-6 py-2.5 rounded-full bg-[#00AA13] hover:bg-[#00880D] disabled:bg-emerald-300 text-white font-bold text-xs sm:text-sm transition cursor-pointer inline-flex items-center gap-2"
                >
                  {submitting ? (
                    <>
                      <span>Menyimpan</span>
                      <LoadingDots tone="white" />
                    </>
                  ) : editing ? (
                    'Simpan Perubahan'
                  ) : (
                    'Simpan ke Garasi'
                  )}
                </button>
                <button
                  type="button"
                  onClick={() => setShowForm(false)}
                  className="px-5 py-2.5 rounded-full bg-white border border-slate-200 text-slate-600 font-bold text-xs sm:text-sm cursor-pointer"
                >
                  Batal
                </button>
              </div>
            </form>
          )}

          {loading ? (
            <ListRowSkeleton count={4} variant="vehicle" />
          ) : vehicles.length === 0 ? (
            <div className="py-8 px-4 text-center rounded-2xl border border-dashed border-slate-200 bg-[#F5F6F8]/60 space-y-3">
              <div className="w-36 h-36 mx-auto rounded-3xl bg-white p-2 border border-slate-200 overflow-hidden">
                {/* eslint-disable-next-line @next/next/no-img-element */}
                <img
                  src="/illustrations/empty-garage.jpg"
                  alt="Garasi Kosong"
                  className="w-full h-full object-contain"
                />
              </div>
              <div className="space-y-1">
                <p className="font-bold text-sm text-[#101828]">
                  Belum Ada Kendaraan di Garasi
                </p>
                <p className="text-xs text-slate-500 max-w-sm mx-auto">
                  Klik tombol &ldquo;Tambah Kendaraan&rdquo; di atas untuk menyimpan plat nomor mobil atau motormu.
                </p>
              </div>
            </div>
          ) : (
            <div className="grid grid-cols-1 md:grid-cols-2 gap-3.5">
              {vehicles.map((v) => {
                return (
                  <div
                    key={v.id_kendaraan}
                    className="p-4 rounded-2xl border border-slate-200 bg-white flex items-center justify-between gap-3 hover:border-slate-300 transition"
                  >
                    <div className="flex items-center gap-3.5 min-w-0">
                      <div className="w-12 h-12 rounded-2xl bg-[#F5F6F8] border border-slate-200/70 flex items-center justify-center shrink-0">
                        <VehicleIcon jenis={v.jenis_kendaraan} size="lg" />
                      </div>
                      <div className="min-w-0 space-y-1">
                        <PlateBadge platNomor={v.plat_nomor} />
                        <div className="flex items-center gap-2 text-xs text-slate-500">
                          <StatusBadge
                            label={v.jenis_kendaraan}
                            tone="slate"
                            uppercase
                          />
                          <span className="truncate">{v.warna}</span>
                        </div>
                      </div>
                    </div>

                    <div className="flex items-center gap-1 shrink-0">
                      <button
                        type="button"
                        onClick={() => openEdit(v)}
                        title="Edit kendaraan"
                        className="p-2 rounded-xl text-slate-500 hover:text-[#00AA13] hover:bg-[#E6F7E8] transition cursor-pointer"
                      >
                        <PencilSimple size={18} weight="duotone" />
                      </button>
                      <button
                        type="button"
                        disabled={deletingId === v.id_kendaraan}
                        onClick={() => handleDelete(v)}
                        title="Hapus kendaraan"
                        className="p-2 rounded-xl text-slate-400 hover:text-red-600 hover:bg-red-50 transition cursor-pointer disabled:opacity-50"
                      >
                        <Trash size={18} weight="duotone" />
                      </button>
                    </div>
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
