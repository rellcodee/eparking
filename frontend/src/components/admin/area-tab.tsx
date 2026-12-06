'use client';

import React, { useCallback, useEffect, useState } from 'react';
import {
  Car,
  MapPin,
  Motorcycle,
  PencilSimple,
  Plus,
  Trash,
  Truck,
  X,
} from '@phosphor-icons/react';
import {
  AlertBanner,
  AreaGridSkeleton,
  EmptyState,
  LoadingDots,
  SectionCard,
  StatusBadge,
} from '@/components/ui';
import { apiFetch } from '@/lib/api';
import {
  formatAllowedTypesLabel,
  normalizeAllowedTypes,
} from '@/lib/area-rules';
import type { AreaParkir, JenisKendaraan } from '@/types/api';

const VEHICLE_OPTIONS: Array<{
  value: JenisKendaraan;
  label: string;
  icon: React.ComponentType<{ size?: number; weight?: 'duotone' | 'fill' }>;
}> = [
  { value: 'mobil', label: 'Mobil', icon: Car },
  { value: 'motor', label: 'Motor', icon: Motorcycle },
  { value: 'lainnya', label: 'Lainnya (Bus/Truk)', icon: Truck },
];

export function AreaTab() {
  const [areas, setAreas] = useState<AreaParkir[]>([]);
  const [loading, setLoading] = useState(false);
  const [error, setError] = useState<string | null>(null);

  const [showForm, setShowForm] = useState(false);
  const [editing, setEditing] = useState<AreaParkir | null>(null);
  const [namaArea, setNamaArea] = useState('');
  const [kapasitas, setKapasitas] = useState('');
  const [jenisDiizinkan, setJenisDiizinkan] = useState<JenisKendaraan[]>([
    'mobil',
    'motor',
    'lainnya',
  ]);
  const [submitting, setSubmitting] = useState(false);

  const loadAreas = useCallback(async () => {
    try {
      const list = await apiFetch<AreaParkir[]>('/area-parkir');
      setAreas(list);
      setError(null);
    } catch (err) {
      setError(
        err instanceof Error ? err.message : 'Gagal memuat area parkir',
      );
    } finally {
      setLoading(false);
    }
  }, []);

  useEffect(() => {
    const timer = window.setTimeout(() => {
      void loadAreas();
    }, 0);
    return () => window.clearTimeout(timer);
  }, [loadAreas]);

  const openCreate = () => {
    setEditing(null);
    setNamaArea('');
    setKapasitas('');
    setJenisDiizinkan(['mobil', 'motor', 'lainnya']);
    setError(null);
    setShowForm(true);
  };

  const openEdit = (a: AreaParkir) => {
    setEditing(a);
    setNamaArea(a.nama_area);
    setKapasitas(String(a.kapasitas));
    setJenisDiizinkan(normalizeAllowedTypes(a));
    setError(null);
    setShowForm(true);
  };

  const toggleVehicleType = (type: JenisKendaraan) => {
    setJenisDiizinkan((prev) => {
      if (prev.includes(type)) {
        if (prev.length <= 1) return prev; // Minimal 1 jenis kendaraan wajib aktif
        return prev.filter((item) => item !== type);
      }
      return [...prev, type];
    });
  };

  const handleSubmit = async (e: React.FormEvent) => {
    e.preventDefault();
    setError(null);
    setSubmitting(true);
    try {
      const payload = {
        nama_area: namaArea,
        kapasitas: Number(kapasitas),
        jenis_diizinkan: jenisDiizinkan,
      };
      if (editing) {
        await apiFetch(`/area-parkir/${editing.id_area}`, {
          method: 'PATCH',
          body: payload,
        });
      } else {
        await apiFetch('/area-parkir', {
          method: 'POST',
          body: payload,
        });
      }
      setShowForm(false);
      await loadAreas();
    } catch (err) {
      setError(
        err instanceof Error ? err.message : 'Gagal menyimpan area parkir',
      );
    } finally {
      setSubmitting(false);
    }
  };

  const handleDelete = async (id: string) => {
    setError(null);
    try {
      await apiFetch(`/area-parkir/${id}`, { method: 'DELETE' });
      await loadAreas();
    } catch (err) {
      setError(
        err instanceof Error ? err.message : 'Gagal menghapus area parkir',
      );
    }
  };

  return (
    <SectionCard
      title="Master Area & Blok Parkir"
      subtitle="Atur kapasitas serta jenis kendaraan yang diizinkan di tiap blok"
      icon={<MapPin size={22} weight="duotone" />}
      action={
        <button
          type="button"
          onClick={() => (showForm ? setShowForm(false) : openCreate())}
          className={`inline-flex items-center gap-1.5 px-4 py-2.5 rounded-full text-xs sm:text-sm font-bold transition cursor-pointer ${
            showForm
              ? 'bg-slate-100 text-slate-700 hover:bg-slate-200'
              : 'bg-[#00AA13] hover:bg-[#00880D] text-white'
          }`}
        >
          {showForm ? (
            <>
              <X size={16} weight="bold" />
              <span>Tutup</span>
            </>
          ) : (
            <>
              <Plus size={16} weight="bold" />
              <span>Tambah Area</span>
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

      {showForm && (
        <form
          onSubmit={handleSubmit}
          className="p-5 rounded-2xl bg-[#F5F6F8] border border-slate-200 space-y-4 max-w-2xl"
        >
          <div className="flex items-center justify-between">
            <h3 className="text-sm font-bold text-[#101828]">
              {editing ? `Edit Area: ${editing.nama_area}` : 'Tambah Area Baru'}
            </h3>
            <button
              type="button"
              onClick={() => setShowForm(false)}
              className="p-1.5 rounded-xl text-slate-400 hover:text-slate-600 hover:bg-white cursor-pointer"
            >
              <X size={16} weight="bold" />
            </button>
          </div>

          <div className="grid grid-cols-1 sm:grid-cols-3 gap-3.5">
            <div className="sm:col-span-2">
              <label className="block text-xs font-bold uppercase tracking-wide text-slate-500 mb-1.5">
                Nama Area / Blok
              </label>
              <input
                type="text"
                required
                value={namaArea}
                onChange={(e) => setNamaArea(e.target.value)}
                placeholder="Blok A - Khusus Mobil"
                className="w-full px-3.5 py-2.5 rounded-xl border border-slate-200 bg-white text-sm outline-none focus:border-[#00AA13]"
              />
            </div>
            <div>
              <label className="block text-xs font-bold uppercase tracking-wide text-slate-500 mb-1.5">
                Kapasitas Slot
              </label>
              <input
                type="number"
                required
                min={1}
                value={kapasitas}
                onChange={(e) => setKapasitas(e.target.value)}
                placeholder="25"
                className="w-full px-3.5 py-2.5 rounded-xl border border-slate-200 bg-white text-sm font-mono outline-none focus:border-[#00AA13]"
              />
            </div>
          </div>

          <div>
            <label className="block text-xs font-bold uppercase tracking-wide text-slate-500 mb-1.5">
              Jenis Kendaraan Diizinkan (Minimal 1)
            </label>
            <div className="grid grid-cols-1 sm:grid-cols-3 gap-2.5">
              {VEHICLE_OPTIONS.map((opt) => {
                const Icon = opt.icon;
                const active = jenisDiizinkan.includes(opt.value);
                return (
                  <button
                    key={opt.value}
                    type="button"
                    onClick={() => toggleVehicleType(opt.value)}
                    className={`flex items-center justify-center gap-2 py-2.5 px-3 rounded-xl text-xs font-bold border transition cursor-pointer ${
                      active
                        ? 'bg-[#00AA13] text-white border-[#00AA13]'
                        : 'bg-white text-slate-600 border-slate-200 hover:border-slate-300'
                    }`}
                  >
                    <Icon size={18} weight={active ? 'fill' : 'duotone'} />
                    <span>{opt.label}</span>
                  </button>
                );
              })}
            </div>
          </div>

          <div className="flex flex-wrap gap-2">
            <button
              type="submit"
              disabled={submitting}
              className="px-6 py-2.5 rounded-full bg-[#00AA13] hover:bg-[#00880D] disabled:bg-emerald-300 text-white text-xs sm:text-sm font-bold cursor-pointer inline-flex items-center gap-2 transition"
            >
              {submitting ? (
                <>
                  <span>Menyimpan</span>
                  <LoadingDots tone="white" />
                </>
              ) : (
                'Simpan Area'
              )}
            </button>
            <button
              type="button"
              onClick={() => setShowForm(false)}
              className="px-5 py-2.5 rounded-full bg-white border border-slate-200 text-slate-600 text-xs sm:text-sm font-bold cursor-pointer"
            >
              Batal
            </button>
          </div>
        </form>
      )}

      {loading ? (
        <AreaGridSkeleton count={4} />
      ) : areas.length === 0 ? (
        <EmptyState
          icon={<MapPin size={26} weight="duotone" />}
          title="Belum ada area parkir"
          description="Tambahkan blok parkir pertama agar pengendara bisa memilih area tujuan."
        />
      ) : (
        <div className="grid grid-cols-1 md:grid-cols-2 gap-4">
          {areas.map((a) => {
            const ratio =
              a.kapasitas > 0
                ? Math.min(100, Math.round((a.terisi / a.kapasitas) * 100))
                : 0;
            const isFull = a.tersedia <= 0;
            return (
              <div
                key={a.id_area}
                className="p-5 rounded-2xl border border-slate-200 bg-white space-y-3.5"
              >
                <div className="flex items-start justify-between gap-3">
                  <div className="min-w-0 space-y-1.5">
                    <h3 className="font-bold text-[#101828] truncate">
                      {a.nama_area}
                    </h3>
                    <div className="flex flex-wrap items-center gap-1.5">
                      <StatusBadge
                        label={isFull ? 'Penuh' : `${a.tersedia} kosong`}
                        tone={isFull ? 'red' : ratio >= 70 ? 'amber' : 'green'}
                      />
                      <StatusBadge
                        label={formatAllowedTypesLabel(a)}
                        tone="blue"
                      />
                    </div>
                    <p className="text-xs text-slate-500 tabular-nums">
                      Terisi {a.terisi} / {a.kapasitas} slot ({ratio}%)
                    </p>
                  </div>
                  <div className="flex items-center gap-1 shrink-0">
                    <button
                      type="button"
                      onClick={() => openEdit(a)}
                      title="Edit area"
                      className="p-2 rounded-xl text-slate-500 hover:text-[#00AA13] hover:bg-[#E6F7E8] cursor-pointer transition"
                    >
                      <PencilSimple size={17} weight="duotone" />
                    </button>
                    <button
                      type="button"
                      onClick={() => handleDelete(a.id_area)}
                      title="Hapus area"
                      className="p-2 rounded-xl text-slate-400 hover:text-red-600 hover:bg-red-50 cursor-pointer transition"
                    >
                      <Trash size={17} weight="duotone" />
                    </button>
                  </div>
                </div>

                <div className="w-full h-2 rounded-full bg-slate-100 overflow-hidden">
                  <div
                    className={`h-full rounded-full transition-all ${
                      ratio >= 90
                        ? 'bg-red-500'
                        : ratio >= 70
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
  );
}
