'use client';

import React, { useCallback, useEffect, useState } from 'react';
import { PencilSimple, Plus, Tag, Trash, X } from '@phosphor-icons/react';
import {
  AlertBanner,
  EmptyState,
  InfoTooltip,
  LoadingDots,
  SectionCard,
  SkeletonBlock,
  VehicleIcon,
} from '@/components/ui';
import { apiFetch } from '@/lib/api';
import type { JenisKendaraan, Tarif } from '@/types/api';

const JENIS_LIST: JenisKendaraan[] = ['motor', 'mobil', 'lainnya'];

export function TarifTab() {
  const [tarifs, setTarifs] = useState<Tarif[]>([]);
  const [loading, setLoading] = useState(false);
  const [error, setError] = useState<string | null>(null);

  const [showForm, setShowForm] = useState(false);
  const [editing, setEditing] = useState<Tarif | null>(null);
  const [jenis, setJenis] = useState<JenisKendaraan>('motor');
  const [harga, setHarga] = useState('');
  const [submitting, setSubmitting] = useState(false);

  const loadTarifs = useCallback(async () => {
    try {
      const list = await apiFetch<Tarif[]>('/tarif');
      setTarifs(list);
      setError(null);
    } catch (err) {
      setError(err instanceof Error ? err.message : 'Gagal memuat tarif');
    } finally {
      setLoading(false);
    }
  }, []);

  useEffect(() => {
    const timer = window.setTimeout(() => {
      void loadTarifs();
    }, 0);
    return () => window.clearTimeout(timer);
  }, [loadTarifs]);

  const openCreate = () => {
    setEditing(null);
    setJenis('motor');
    setHarga('');
    setError(null);
    setShowForm(true);
  };

  const openEdit = (t: Tarif) => {
    setEditing(t);
    setJenis(t.jenis_kendaraan);
    setHarga(String(t.tarif_per_jam));
    setError(null);
    setShowForm(true);
  };

  const handleSubmit = async (e: React.FormEvent) => {
    e.preventDefault();
    setError(null);
    setSubmitting(true);
    try {
      const payload = {
        jenis_kendaraan: jenis,
        tarif_per_jam: Number(harga),
      };
      if (editing) {
        await apiFetch(`/tarif/${editing.id_tarif}`, {
          method: 'PATCH',
          body: payload,
        });
      } else {
        await apiFetch('/tarif', {
          method: 'POST',
          body: payload,
        });
      }
      setShowForm(false);
      await loadTarifs();
    } catch (err) {
      setError(err instanceof Error ? err.message : 'Gagal menyimpan tarif');
    } finally {
      setSubmitting(false);
    }
  };

  const handleDelete = async (id: string) => {
    setError(null);
    try {
      await apiFetch(`/tarif/${id}`, { method: 'DELETE' });
      await loadTarifs();
    } catch (err) {
      setError(err instanceof Error ? err.message : 'Gagal menghapus tarif');
    }
  };

  return (
    <SectionCard
      title="Master Tarif Parkir"
      subtitle="Perubahan tarif otomatis memperbarui cache perhitungan biaya gerbang"
      icon={<Tag size={22} weight="duotone" />}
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
              <span>Tambah Tarif</span>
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
          className="p-5 rounded-2xl bg-[#F5F6F8] border border-slate-200 space-y-4 max-w-lg"
        >
          <div className="flex items-center justify-between">
            <h3 className="text-sm font-bold text-[#101828]">
              {editing
                ? `Edit Tarif (${editing.jenis_kendaraan})`
                : 'Tambah Tarif Baru'}
            </h3>
            <button
              type="button"
              onClick={() => setShowForm(false)}
              className="p-1.5 rounded-xl text-slate-400 hover:text-slate-600 hover:bg-white cursor-pointer"
            >
              <X size={16} weight="bold" />
            </button>
          </div>

          <div className="grid grid-cols-1 sm:grid-cols-2 gap-3.5">
            <div>
              <label className="block text-xs font-bold uppercase tracking-wide text-slate-500 mb-1.5">
                Jenis Kendaraan
              </label>
              <select
                value={jenis}
                onChange={(e) => setJenis(e.target.value as JenisKendaraan)}
                className="w-full px-3.5 py-2.5 rounded-xl border border-slate-200 bg-white text-sm capitalize outline-none focus:border-[#00AA13]"
              >
                {JENIS_LIST.map((j) => (
                  <option key={j} value={j}>
                    {j}
                  </option>
                ))}
              </select>
            </div>
            <div>
              <label className="block text-xs font-bold uppercase tracking-wide text-slate-500 mb-1.5">
                Tarif Per Jam (Rp)
              </label>
              <input
                type="number"
                required
                min={0}
                value={harga}
                onChange={(e) => setHarga(e.target.value)}
                placeholder="5000"
                className="w-full px-3.5 py-2.5 rounded-xl border border-slate-200 bg-white text-sm font-mono outline-none focus:border-[#00AA13]"
              />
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
                'Simpan Tarif'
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
        <div className="grid grid-cols-1 sm:grid-cols-3 gap-4">
          {Array.from({ length: 3 }, (_, idx) => (
            <div
              key={idx}
              className="p-5 rounded-2xl border border-slate-200 bg-white space-y-4"
            >
              <div className="flex items-center gap-3">
                <SkeletonBlock className="w-11 h-11 rounded-2xl shrink-0" />
                <div className="space-y-2 flex-1">
                  <SkeletonBlock className="h-3 w-16 rounded-full" />
                  <SkeletonBlock className="h-5 w-28 rounded-lg" />
                </div>
              </div>
              <SkeletonBlock className="h-8 w-full rounded-xl" />
            </div>
          ))}
        </div>
      ) : tarifs.length === 0 ? (
        <EmptyState
          icon={<Tag size={26} weight="duotone" />}
          title="Belum ada tarif terdaftar"
          description="Tambahkan tarif per jam untuk motor, mobil, dan kendaraan lainnya."
        />
      ) : (
        <div className="grid grid-cols-1 sm:grid-cols-3 gap-4">
          {tarifs.map((t) => {
            const isLainnya = t.jenis_kendaraan === 'lainnya';
            return (
              <div
                key={t.id_tarif}
                className="relative p-5 rounded-2xl border border-slate-200 bg-white flex flex-col justify-between gap-4"
              >
                <div className="flex items-start justify-between gap-3">
                  <div className="flex items-center gap-3">
                    <div className="w-11 h-11 rounded-2xl bg-[#F5F6F8] border border-slate-200/70 flex items-center justify-center shrink-0">
                      <VehicleIcon jenis={t.jenis_kendaraan} size="md" />
                    </div>
                    <div>
                      <p className="text-[11px] font-bold uppercase tracking-wide text-slate-400">
                        Kategori
                      </p>
                      <div className="flex items-center gap-1.5">
                        <p className="font-bold text-[#101828] capitalize">
                          {t.jenis_kendaraan}
                        </p>
                        {isLainnya && (
                          <InfoTooltip
                            title="Kategori Lainnya"
                            description="Kendaraan operasional seperti Bus, Truk, Kontainer, dan kendaraan besar sejenisnya."
                            align="left"
                            ariaLabel="Informasi kategori Lainnya"
                          />
                        )}
                      </div>
                    </div>
                  </div>
                  <div className="flex items-center gap-1">
                    <button
                      type="button"
                      onClick={() => openEdit(t)}
                      title="Edit tarif"
                      className="p-2 rounded-xl text-slate-500 hover:text-[#00AA13] hover:bg-[#E6F7E8] cursor-pointer transition"
                    >
                      <PencilSimple size={17} weight="duotone" />
                    </button>
                    <button
                      type="button"
                      onClick={() => handleDelete(t.id_tarif)}
                      title="Hapus tarif"
                      className="p-2 rounded-xl text-slate-400 hover:text-red-600 hover:bg-red-50 cursor-pointer transition"
                    >
                      <Trash size={17} weight="duotone" />
                    </button>
                  </div>
                </div>

                <div>
                  <p className="text-2xl font-extrabold text-[#00AA13] tabular-nums">
                    Rp {t.tarif_per_jam.toLocaleString('id-ID')}
                    <span className="text-xs font-medium text-slate-500">
                      {' '}
                      / jam
                    </span>
                  </p>
                </div>
              </div>
            );
          })}
        </div>
      )}
    </SectionCard>
  );
}
